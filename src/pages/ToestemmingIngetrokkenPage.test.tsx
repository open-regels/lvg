// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Toestemming } from '../api/schemas';
import { expectNoAxeViolations } from '../test/axe';
import { contractExample } from '../test/contractExamples';
import { verbodenFetch } from '../test/render';
import { Hoofdinhoud } from './Hoofdinhoud';
import { ToestemmingIngetrokkenPage, ingetrokkenLoader } from './ToestemmingIngetrokkenPage';

const BEHEER = '/nl/wonen/beheer-gegevens';
const KENMERK = 'TS-2026-1114-9003';
const opgehaald = () => structuredClone(contractExample('getToestemming', 200)) as Toestemming;
const ingetrokken = () => structuredClone(contractExample('createIntrekking', 201)) as Toestemming;

function toon(data: Toestemming = ingetrokken()) {
  const router = createMemoryRouter(
    [
      {
        element: <Hoofdinhoud />,
        children: [
          {
            path: '/nl/wonen/beheer-gegevens/:kenmerk/ingetrokken',
            loader: () => ingetrokkenLoader(KENMERK, () => Promise.resolve(data)),
            element: <ToestemmingIngetrokkenPage />,
          },
          { path: '*', element: <p>Andere pagina</p> },
        ],
      },
    ],
    { initialEntries: [`${BEHEER}/${KENMERK}/ingetrokken`] }
  );
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => {
  vi.stubGlobal('fetch', verbodenFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ingetrokkenLoader', () => {
  it('sends the citizen to the consent unless it is withdrawn', async () => {
    const antwoord = await ingetrokkenLoader(KENMERK, () => Promise.resolve(opgehaald()));

    expect(antwoord).toBeInstanceOf(Response);
    expect((antwoord as Response).headers.get('Location')).toBe(`${BEHEER}/${KENMERK}`);
  });
});

describe('ToestemmingIngetrokkenPage', () => {
  it('confirms the withdrawal, when and with which reference', async () => {
    toon();

    const kop = await screen.findByRole('heading', { level: 1, name: 'Toestemming ingetrokken' });
    await vi.waitFor(() => expect(kop).toHaveFocus());
    const melding = screen
      .getByText(
        'IsolatieGroep Rotterdam kan geen nieuwe gegevens meer ophalen. Probeert het bedrijf het toch, dan wordt dat geweigerd.'
      )
      .closest('.utrecht-alert')!;
    expect(melding).toHaveClass('utrecht-alert--ok');
    const lijst = document.querySelector('main dl')!;
    expect(lijst).toHaveTextContent('Ingetrokken op19 november 2026, 12:00');
    expect(lijst).toHaveTextContent(`Kenmerk${KENMERK}`);
    expect(screen.getByRole('link', { name: /Naar Beheer gegevens/ })).toHaveAttribute(
      'href',
      BEHEER
    );
  });

  it('explains the AVG rights with a mail link when the company already fetched data', async () => {
    toon();

    const avg = (
      await screen.findByRole('heading', { level: 2, name: 'Al opgehaalde gegevens verwijderen?' })
    ).closest('section')!;
    expect(avg).toHaveTextContent('Dat is uw recht volgens de privacywet (AVG).');
    expect(avg).toHaveTextContent('ContactPrivacyfunctionaris');
    expect(
      within(avg).getByRole('link', { name: 'privacy@isolatiegroep-rotterdam.example' })
    ).toHaveAttribute('href', 'mailto:privacy@isolatiegroep-rotterdam.example');
  });

  it('shows no AVG box when nothing was fetched', async () => {
    const zonder = ingetrokken();
    delete zonder.opgehaaldeGegevens;
    toon(zonder);

    await screen.findByRole('heading', { level: 1 });
    expect(
      screen.queryByRole('heading', { name: 'Al opgehaalde gegevens verwijderen?' })
    ).not.toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    toon();
    await screen.findByRole('heading', { level: 1 });

    await expectNoAxeViolations(document.body);
  });
});
