// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SCENARIO_SLEUTEL, SESSIE_SLEUTEL } from '../api/client';
import { expectNoAxeViolations } from '../test/axe';
import { kaderRoute } from './kaderRoute';
import { StandInFrame } from './StandInFrame';

// From Part 4 the band also says that consents are not kept (spec, open question 13).
const BAND =
  'Nagebootst MijnOverheid-kader. Geen onderdeel van de oplevering. Toestemmingen die u hier geeft of intrekt, worden niet bewaard.';

const opgeslagen = new Map<string, string>();
const opslag = {
  getItem: vi.fn((sleutel: string) => opgeslagen.get(sleutel) ?? null),
  setItem: vi.fn((sleutel: string, waarde: string) => void opgeslagen.set(sleutel, waarde)),
};

const inhoudLoader = vi.fn(() => null);

// The feedback modal loads the ALTCHA widget, which needs a worker; the band tests need neither.
vi.mock('./feedback/AltchaWidget', () => ({ AltchaWidget: () => null }));

// Without scenarioKeuze the frame uses its own default.
const toon = (pad = '/nl/wonen', scenarioKeuze?: boolean) => {
  const router = createMemoryRouter(
    [
      kaderRoute(
        [
          {
            path: '*',
            loader: inhoudLoader,
            element: (
              <main>
                <p>Inhoud</p>
              </main>
            ),
          },
        ],
        { scenarioKeuze }
      ),
    ],
    { initialEntries: [pad] }
  );
  render(<RouterProvider router={router} />);
  return router;
};

beforeEach(() => {
  opgeslagen.clear();
  vi.stubGlobal('sessionStorage', opslag);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('StandInFrame', () => {
  it('marks itself as a stand-in and shows the content in it', async () => {
    toon();

    expect(await screen.findByText(BAND)).toBeInTheDocument();
    expect(screen.getByText('Inhoud')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Wonen' })).toHaveAttribute('aria-current', 'page');
    await expectNoAxeViolations(document.body);
  });

  it('shows mock content instead of placeholders', async () => {
    toon();

    expect(await screen.findByText(BAND)).toBeInTheDocument();
    expect(screen.getByText('R. Janssen')).toBeInTheDocument();
    expect(screen.getByText('Over deze site')).toBeInTheDocument();
    expect(screen.getByText('Meldpunt Fouten in Overheidsregistraties')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/{[A-Za-z][^{}]*}/);
  });

  it('shows only the content with ?kader=uit', async () => {
    toon('/nl/wonen?kader=uit');

    expect(await screen.findByText('Inhoud')).toBeInTheDocument();
    expect(screen.queryByText(BAND)).not.toBeInTheDocument();
  });

  it('shows the scenario switch, set to the default of one property', async () => {
    toon();

    expect(await screen.findByRole('combobox', { name: 'Scenario' })).toHaveValue('een-woning');
  });

  it('keeps the chosen scenario and goes to Koopwoningen, where the scenarios differ', async () => {
    const user = userEvent.setup();
    const router = toon('/nl/wonen/koopwoningen/w-7f3a', true);
    const keuze = await screen.findByRole('combobox', { name: 'Scenario' });
    expect(keuze).toHaveValue('een-woning');
    const geladen = inhoudLoader.mock.calls.length;

    await user.selectOptions(keuze, 'drie-woningen');

    expect(opslag.setItem).toHaveBeenCalledWith(SCENARIO_SLEUTEL, 'drie-woningen');
    await vi.waitFor(() => expect(inhoudLoader.mock.calls.length).toBeGreaterThan(geladen));
    expect(router.state.location.pathname).toBe('/nl/wonen/koopwoningen');
    expect(screen.getByRole('combobox', { name: 'Scenario' })).toHaveValue('drie-woningen');
  });

  it('reads no browser storage while rendering', () => {
    const router = createMemoryRouter(
      [
        {
          path: '*',
          element: (
            <StandInFrame scenario="geen-woning" scenarioKeuze>
              Inhoud
            </StandInFrame>
          ),
        },
      ],
      { initialEntries: ['/nl/wonen'] }
    );
    // Creating the router reads React Router's own key; only rendering is measured.
    opslag.getItem.mockClear();

    render(<RouterProvider router={router} />);

    expect(opslag.getItem).not.toHaveBeenCalled();
    expect(screen.getByRole('combobox', { name: 'Scenario' })).toHaveValue('geen-woning');
  });

  it('provides a fallback for the first load, so React Router does not warn', () => {
    expect(kaderRoute([]).hydrateFallbackElement).toBeDefined();
  });

  it('shows "local build" without build variables', async () => {
    vi.stubEnv('VITE_BUILD_SHA', '');
    vi.stubEnv('VITE_BUILD_RUN', '');
    toon();

    expect(await screen.findByText(/local build/)).toBeInTheDocument();
  });

  it('shows the release number in the band, in front of the build', async () => {
    vi.stubGlobal('__APP_VERSION__', '2026.11.0');
    vi.stubEnv('VITE_BUILD_SHA', '570fd98a1c4e2b7d3f8a9016c5d4e2b7a3f81c40');
    vi.stubEnv('VITE_BUILD_RUN', '28');
    toon();

    expect(await screen.findByText('v2026.11.0 · build 570fd98 · #28')).toBeInTheDocument();
  });
});

describe('Opnieuw beginnen (Task 30a)', () => {
  it('sits next to the scenario switch', async () => {
    toon('/nl/wonen', true);

    const band = await screen.findByRole('complementary', { name: 'Testomgeving' });
    expect(within(band).getByRole('button', { name: 'Opnieuw beginnen' })).toBeInTheDocument();
    await expectNoAxeViolations(band);
  });

  it('starts a new sandbox session and goes to Wonen, reloading the content', async () => {
    const user = userEvent.setup();
    opgeslagen.set(SESSIE_SLEUTEL, '3f2b8c1e-5d4a-4b7e-9c2f-0a1b2c3d4e5f');
    const router = toon('/nl/wonen/beheer-gegevens', true);
    const knop = await screen.findByRole('button', { name: 'Opnieuw beginnen' });
    const geladen = inhoudLoader.mock.calls.length;

    await user.click(knop);

    const nieuw = opgeslagen.get(SESSIE_SLEUTEL);
    expect(nieuw).toMatch(/^[0-9a-f-]{36}$/);
    expect(nieuw).not.toBe('3f2b8c1e-5d4a-4b7e-9c2f-0a1b2c3d4e5f');
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/nl/wonen'));
    await vi.waitFor(() => expect(inhoudLoader.mock.calls.length).toBeGreaterThan(geladen));
  });

  it('is hidden with the scenario switch', async () => {
    toon('/nl/wonen', false);

    await screen.findByRole('complementary', { name: 'Testomgeving' });
    expect(screen.queryByRole('button', { name: 'Opnieuw beginnen' })).not.toBeInTheDocument();
  });
});

describe('Feedback in the band (acc only)', () => {
  // The switch is read once, when the module loads, so each case loads the frame afresh.
  const laadFrame = async (vlag: string | undefined) => {
    vi.stubEnv('VITE_FEEDBACK', vlag);
    vi.resetModules();
    return (await import('./StandInFrame')).StandInFrame;
  };

  const toonFrame = (Frame: typeof StandInFrame, scenarioKeuze: boolean) => {
    const router = createMemoryRouter(
      [
        {
          path: '*',
          element: (
            <Frame scenario="een-woning" scenarioKeuze={scenarioKeuze}>
              Inhoud
            </Frame>
          ),
        },
      ],
      { initialEntries: ['/nl/wonen'] }
    );
    render(<RouterProvider router={router} />);
  };

  it('shows a Feedback button right after Opnieuw beginnen when the build has feedback', async () => {
    toonFrame(await laadFrame('aan'), true);

    const band = screen.getByRole('complementary', { name: 'Testomgeving' });
    const feedback = await within(band).findByRole('button', { name: 'Feedback' });
    const opnieuw = within(band).getByRole('button', { name: 'Opnieuw beginnen' });
    expect(opnieuw.nextElementSibling).toBe(feedback);
    await expectNoAxeViolations(band);
  });

  it('shows the Feedback button without the scenario switch too', async () => {
    toonFrame(await laadFrame('aan'), false);

    const band = screen.getByRole('complementary', { name: 'Testomgeving' });
    expect(await within(band).findByRole('button', { name: 'Feedback' })).toBeInTheDocument();
  });

  it.each([undefined, '', 'uit'])('has no Feedback button with VITE_FEEDBACK=%s', async (vlag) => {
    toonFrame(await laadFrame(vlag), true);

    const band = screen.getByRole('complementary', { name: 'Testomgeving' });
    expect(within(band).getByRole('button', { name: 'Opnieuw beginnen' })).toBeInTheDocument();
    // Give a lazy component the chance to appear, if there were one.
    await new Promise((klaar) => setTimeout(klaar, 50));
    expect(within(band).queryByRole('button', { name: 'Feedback' })).not.toBeInTheDocument();
  });
});
