// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../api/client';
import type { AannemersOverzicht, Toestemming, ToestemmingAanvraag } from '../api/schemas';
import { expectNoAxeViolations } from '../test/axe';
import { contractExample } from '../test/contractExamples';
import { verbodenFetch } from '../test/render';
import { Hoofdinhoud } from './Hoofdinhoud';
import { ToestemmingPage, toestemmingAction, toestemmingLoader } from './ToestemmingPage';

const DAK = '/nl/wonen/koopwoningen/w-7f3a/energielabel/dakisolatie';
const overzicht = () =>
  structuredClone(contractExample('listAannemers', 200)) as AannemersOverzicht;
const toestemming = () => structuredClone(contractExample('createToestemming', 201)) as Toestemming;
const url = (zoek = '') => new URL(`http://localhost${DAK}/toestemming${zoek}`);

type Geef = (woningId: string, aanvraag: ToestemmingAanvraag) => Promise<Toestemming>;

/** The consent page on its route, with its real loader and action and a stubbed API. */
function toon(geef: Geef = vi.fn(() => Promise.resolve(toestemming()))) {
  const router = createMemoryRouter(
    [
      {
        element: <Hoofdinhoud />,
        children: [
          {
            path: '/nl/wonen/koopwoningen/:woningId/energielabel/dakisolatie/toestemming',
            loader: ({ request }) =>
              toestemmingLoader('w-7f3a', new URL(request.url), () => Promise.resolve(overzicht())),
            action: async ({ request }) =>
              toestemmingAction('w-7f3a', await request.formData(), geef),
            element: <ToestemmingPage />,
          },
          { path: '*', element: <p>Andere pagina</p> },
        ],
      },
    ],
    { initialEntries: [`${DAK}/toestemming?aannemer=a-91d2`] }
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

describe('toestemmingLoader', () => {
  const haal = () => Promise.resolve(overzicht());

  it('finds the chosen contractor in the API list', async () => {
    const data = await toestemmingLoader('w-7f3a', url('?aannemer=a-91d2'), haal);

    expect(data).toMatchObject({ aannemer: { id: 'a-91d2', naam: 'IsolatieGroep Rotterdam' } });
  });

  it.each([
    ['without a contractor', ''],
    ['with an unknown contractor', '?aannemer=a-onbekend'],
  ])('sends the citizen back to the choice %s', async (_, zoek) => {
    const antwoord = await toestemmingLoader('w-7f3a', url(zoek), haal);

    expect(antwoord).toBeInstanceOf(Response);
    expect((antwoord as Response).headers.get('Location')).toBe(`${DAK}/aannemer`);
  });
});

describe('ToestemmingPage', () => {
  it('has a title, a breadcrumb through Dakisolatie and a back link to the choice', async () => {
    toon();

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Toestemming voor het delen van uw gegevens',
      })
    ).toBeInTheDocument();
    const kruimelpad = screen.getByRole('navigation', { name: 'Kruimelpad' });
    expect(within(kruimelpad).getByRole('link', { name: 'Dakisolatie' })).toHaveAttribute(
      'href',
      DAK
    );
    expect(kruimelpad).toHaveTextContent(/Dakisolatie.*Toestemming$/);
    expect(screen.getByRole('link', { name: 'Aannemer kiezen' })).toHaveAttribute(
      'href',
      `${DAK}/aannemer`
    );
  });

  it('says who asks and why', async () => {
    toon();

    const samenvatting = (await screen.findByText('Aanvrager')).closest('dl')!;
    expect(samenvatting).toHaveTextContent(
      'AanvragerIsolatieGroep Rotterdam — het bedrijf ontvangt de gegevens'
    );
    expect(samenvatting).toHaveTextContent('DoelOfferte voor dakisolatie maken');
  });

  it('lists the data sets, fixed when required and a checkbox when optional', async () => {
    toon();

    expect(
      await screen.findByRole('heading', { name: '1. Welke gegevens worden gedeeld?' })
    ).toBeInTheDocument();
    expect(screen.getAllByText('Verplicht — staat vast')).toHaveLength(2);
    const woningEnDak = screen.getByRole('heading', { name: 'Woning en dak' }).closest('section')!;
    expect(woningEnDak).toHaveTextContent('bron: LVG (Kadaster, BAG)');
    expect(within(woningEnDak).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(
      within(woningEnDak)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    ).toEqual(['adres', 'bouwjaar', 'dakoppervlakte', 'daktype']);
    expect(screen.getByRole('checkbox', { name: 'Delen Energiegegevens' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Delen Advies dakisolatie' })).not.toBeChecked();
  });

  it('shows the default duration on one line, with the choices behind Aanpassen', async () => {
    toon();

    const stap = (
      await screen.findByRole('heading', {
        name: '2. Hoe lang mag het bedrijf de gegevens ophalen?',
      })
    ).closest('section')!;
    expect(stap).toHaveTextContent('14 dagen (standaard) · verloopt op 3 december 2026');
    const aanpassen = within(stap).getByRole('button', { name: 'Aanpassen' });
    expect(aanpassen).toHaveAttribute('aria-expanded', 'false');
    expect(within(stap).queryByText('Termijn')).not.toBeInTheDocument();

    // Closed, the group stays in the form (hidden), so the duration is always sent.
    const groep = within(stap).getByRole('radiogroup', { hidden: true });
    expect(groep.closest('[hidden]')).not.toBeNull();
    expect(aanpassen).toHaveAttribute('aria-controls', groep.closest('[hidden]')!.id);
    expect(
      within(groep)
        .getAllByRole('radio', { hidden: true })
        .map((r) => r.getAttribute('value'))
    ).toEqual(['7', '14', '30']);
    expect(within(groep).getByRole('radio', { name: '14 dagen', hidden: true })).toBeChecked();
  });

  it('opens the choices, named by the step heading, and shows the one chosen', async () => {
    const user = userEvent.setup();
    toon();

    await user.click(await screen.findByRole('button', { name: 'Aanpassen' }));

    expect(screen.getByRole('button', { name: 'Aanpassen' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    const groep = screen.getByRole('radiogroup', {
      name: '2. Hoe lang mag het bedrijf de gegevens ophalen?',
    });
    expect(groep).toHaveTextContent('verloopt op 19 december 2026');
    await user.click(within(groep).getByRole('radio', { name: '30 dagen' }));

    const stap = groep.closest('section')!;
    expect(stap).toHaveTextContent('30 dagen · verloopt op 19 december 2026');
    expect(stap).not.toHaveTextContent('(standaard)');
  });

  it('keeps the choices open after a refused request', async () => {
    const user = userEvent.setup();
    toon(
      vi.fn(() =>
        Promise.reject(
          new ApiError({
            status: 400,
            title: 'Ongeldige aanvraag',
            burgerActie: 'Probeer het opnieuw.',
          })
        )
      )
    );

    await user.click(await screen.findByRole('checkbox', { name: /Ik heb gelezen/ }));
    await user.click(screen.getByRole('button', { name: 'Toestemming geven' }));
    await screen.findByRole('alert');

    // The page opens the choices in an effect after the alert renders, so wait for the group.
    const groep = await screen.findByRole('radiogroup', {
      name: '2. Hoe lang mag het bedrijf de gegevens ophalen?',
    });
    expect(within(groep).getByRole('radio', { name: '14 dagen' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Aanpassen' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  });

  it('shows the summary, with the legal text in a closed accordion', async () => {
    const user = userEvent.setup();
    toon();

    expect(
      await screen.findByText(
        'U deelt eenmalig gegevens over uw woning en dak, zodat IsolatieGroep Rotterdam een offerte kan maken. U kunt deze toestemming later intrekken.'
      )
    ).toBeInTheDocument();
    const knop = screen.getByRole('button', { name: 'Lees de volledige juridische tekst' });
    expect(knop).toHaveAttribute('aria-expanded', 'false');
    await user.click(knop);
    const tekst = document.getElementById(knop.getAttribute('aria-controls')!)!;
    expect(tekst.querySelectorAll('p').length).toBeGreaterThan(3);
    expect(tekst).toHaveTextContent('Voorbeeldtekst.');
  });

  it('lets the citizen consent only after ticking that they have read it', async () => {
    const user = userEvent.setup();
    toon();

    const geven = await screen.findByRole('button', { name: 'Toestemming geven' });
    expect(geven).toBeDisabled();
    expect(geven).toHaveAccessibleDescription('Vink eerst aan dat u alles hebt gelezen.');

    await user.click(
      screen.getByRole('checkbox', {
        name: 'Ik heb gelezen welke gegevens worden gedeeld, met wie en waarvoor.',
      })
    );

    expect(geven).toBeEnabled();
    expect(screen.queryByText('Vink eerst aan dat u alles hebt gelezen.')).not.toBeInTheDocument();
    expect(
      screen.getByText('Meedoen is vrijwillig. U kunt ook zelf contact opnemen met een aannemer.')
    ).toBeInTheDocument();
  });

  it('posts the choices and goes on to the confirmation', async () => {
    const user = userEvent.setup();
    const geef = vi.fn(() => Promise.resolve(toestemming()));
    const router = toon(geef);

    await user.click(await screen.findByRole('checkbox', { name: /Ik heb gelezen/ }));
    await user.click(screen.getByRole('button', { name: 'Toestemming geven' }));

    await vi.waitFor(() =>
      expect(router.state.location.pathname).toBe(`${DAK}/toestemming/TS-2026-1119-0001`)
    );
    expect(geef).toHaveBeenCalledWith('w-7f3a', {
      aannemerId: 'a-91d2',
      gegevenssets: ['woning-en-dak', 'huidige-isolatie', 'energiegegevens'],
      termijnDagen: 14,
    });
  });

  it('keeps the choices and says what to do when the API refuses the request', async () => {
    const user = userEvent.setup();
    const geef = vi.fn(() =>
      Promise.reject(
        new ApiError({
          status: 400,
          title: 'Ongeldige aanvraag',
          burgerActie: 'Kies een termijn uit de lijst en probeer het opnieuw.',
        })
      )
    );
    const router = toon(geef);

    await user.click(await screen.findByRole('checkbox', { name: 'Delen Energiegegevens' }));
    await user.click(screen.getByRole('button', { name: 'Aanpassen' }));
    await user.click(screen.getByRole('radio', { name: '30 dagen' }));
    await user.click(screen.getByRole('checkbox', { name: /Ik heb gelezen/ }));
    await user.click(screen.getByRole('button', { name: 'Toestemming geven' }));

    const melding = await screen.findByRole('alert');
    expect(melding).toHaveTextContent('Kies een termijn uit de lijst en probeer het opnieuw.');
    await vi.waitFor(() => expect(melding.closest('[tabindex]')).toHaveFocus());
    expect(geef).toHaveBeenCalledWith('w-7f3a', {
      aannemerId: 'a-91d2',
      gegevenssets: ['woning-en-dak', 'huidige-isolatie'],
      termijnDagen: 30,
    });
    expect(screen.getByRole('checkbox', { name: 'Delen Energiegegevens' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: '30 dagen' })).toBeChecked();
    expect(router.state.location.pathname).toBe(`${DAK}/toestemming`);
  });

  it('refuses without sending anything, back to Dakisolatie with a message', async () => {
    const user = userEvent.setup();
    const geef = vi.fn(() => Promise.resolve(toestemming()));
    const router = toon(geef);

    await user.click(await screen.findByRole('button', { name: 'Weigeren' }));

    await vi.waitFor(() => expect(router.state.location.pathname).toBe(DAK));
    expect(router.state.location.state).toEqual({ geweigerd: true });
    expect(geef).not.toHaveBeenCalled();
  });

  it('has no axe violations', async () => {
    toon();
    await screen.findByRole('heading', { level: 1 });

    await expectNoAxeViolations(document.body);
  });
});
