// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Dakisolatie } from '../api/schemas';
import { expectNoAxeViolations } from '../test/axe';
import { contractExamples } from '../test/contractExamples';
import { renderPagina, verbodenFetch } from '../test/render';
import { DakisolatiePage } from './DakisolatiePage';

const PAD = '/nl/wonen/koopwoningen/w-7f3a/energielabel/dakisolatie';
const voorbeeld = (naam: 'berekend' | 'niet-beschikbaar') =>
  structuredClone(contractExamples('getDakisolatie', 200)[naam]) as Dakisolatie;

/** The calculated example with no option recommended, as when no target reaches subsidy. */
const zonderAanbeveling = () => {
  const data = voorbeeld('berekend');
  if (data.advies.status !== 'berekend') throw new Error('expected a calculated advice');
  data.advies.opties = data.advies.opties.map((optie) => {
    const zonder = { ...optie, aanbevolen: false };
    delete zonder.toelichting;
    return zonder;
  });
  return data;
};

const toon = (data: unknown = voorbeeld('berekend'), state?: unknown) =>
  renderPagina({
    patroon: '/nl/wonen/koopwoningen/:woningId/energielabel/dakisolatie',
    pad: PAD,
    data,
    state,
    element: <DakisolatiePage />,
  });

const kaart = (titel: string) =>
  screen.getByRole('heading', { level: 2, name: titel }).closest('section')!;

beforeEach(() => {
  vi.stubGlobal('fetch', verbodenFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DakisolatiePage', () => {
  it('has a title, a breadcrumb through Energielabel and a back link to it', async () => {
    toon();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Dakisolatie' })
    ).toBeInTheDocument();
    const kruimelpad = screen.getByRole('navigation', { name: 'Kruimelpad' });
    expect(within(kruimelpad).getByRole('link', { name: 'Energielabel' })).toHaveAttribute(
      'href',
      '/nl/wonen/koopwoningen/w-7f3a/energielabel'
    );
    expect(within(kruimelpad).getByRole('link', { name: 'Voorbeeldlaan 73 B' })).toHaveAttribute(
      'href',
      '/nl/wonen/koopwoningen/w-7f3a'
    );
    expect(kruimelpad).toHaveTextContent(/Energielabel.*Dakisolatie$/);
    const terug = screen
      .getAllByRole('link', { name: 'Energielabel' })
      .filter((link) => !kruimelpad.contains(link));
    expect(terug).toHaveLength(1);
    expect(terug[0]).toHaveAttribute('href', '/nl/wonen/koopwoningen/w-7f3a/energielabel');
  });

  it('shows the roof the calculation uses, with its sources', async () => {
    toon();

    const dak = (await screen.findByRole('heading', { level: 3, name: 'Uw dak nu' })).closest(
      'section'
    )!;
    expect(dak).toHaveTextContent(
      'Dit zijn de gegevens over uw dak die wij voor de berekening gebruiken.'
    );
    const lijst = dak.querySelector('dl')!;
    expect(lijst).toHaveTextContent('Huidige isolatieGlaswol, 100 mm');
    expect(lijst).toHaveTextContent('Huidige R-waarde2,8 m²·K/W');
    expect(lijst).toHaveTextContent('Dakoppervlakte120 m²');
    expect(lijst).toHaveTextContent('DaktypeZadeldak');
    expect(within(dak).getByRole('button', { name: /R-waarde/ })).toBeInTheDocument();
    expect(dak).toHaveTextContent('Bron: Kadaster, BAG, LVG');
    expect(within(dak).getByRole('link', { name: 'Klopt dit niet?' })).toHaveAttribute(
      'href',
      '/nl/wonen/nog-niet-beschikbaar'
    );
  });

  it('highlights the recommended option with its six values', async () => {
    toon();

    const kop = await screen.findByRole('heading', {
      level: 3,
      name: 'Wij adviseren isolatie tot R 8,0.',
    });
    const doos = kop.closest('.utrecht-alert')!;
    expect(doos).toHaveClass('utrecht-alert--ok');
    expect(doos).toHaveTextContent('Dit is de goedkoopste keuze waarmee u subsidie kunt krijgen.');
    const lijst = doos.querySelector('dl')!;
    expect(lijst).toHaveTextContent('Extra isolatie182 mm');
    expect(lijst).toHaveTextContent('Kosten€ 7.207');
    expect(lijst).toHaveTextContent('Subsidie€ 1.950');
    expect(lijst).toHaveTextContent('Kosten na subsidie€ 5.257');
    expect(lijst).toHaveTextContent('Besparing per jaar€ 308');
    expect(lijst).toHaveTextContent('Terugverdientijd17,1 jaar');
    expect(lijst).not.toHaveTextContent('Kosten per m²');
  });

  it('compares all options in a table and in a list for small screens', async () => {
    toon();

    const tabel = await screen.findByRole('table', {
      name: 'Vergelijking van isolatie-opties voor uw dak',
    });
    expect(
      within(tabel)
        .getAllByRole('rowheader')
        .map((cel) => cel.textContent)
    ).toEqual(['R 3,0', 'R 4,0', 'R 6,0', 'R 8,0 (aanbevolen)']);
    expect(
      within(tabel)
        .getAllByRole('columnheader')
        .map((cel) => cel.textContent)
    ).toEqual([
      'Isoleren tot',
      'Extra isolatie',
      'Kosten',
      'Subsidie',
      'Kosten na subsidie',
      'Besparing per jaar',
      'Terugverdientijd',
    ]);
    const r30 = within(tabel).getByRole('rowheader', { name: 'R 3,0' }).closest('tr')!;
    expect(r30).toHaveTextContent('R 3,07 mm€ 277€ 0€ 277€ 328,7 jaar');

    expect(screen.getAllByRole('heading', { level: 4 }).map((kop) => kop.textContent)).toEqual([
      'R 3,0',
      'R 4,0',
      'R 6,0',
      'R 8,0 (aanbevolen)',
    ]);
  });

  it('places the R-waarde explanation right after its value', async () => {
    toon();

    const knop = await screen.findByRole('button', { name: /R-waarde/ });
    const waarde = knop.closest('dd')!;
    expect(waarde).toHaveTextContent('2,8 m²·K/W');
    expect(waarde.className).toMatch(/naWaarde/);
  });

  it('names the table on screen with its heading, and keeps the amounts on one line', async () => {
    toon();

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Alle mogelijkheden' })
    ).toBeInTheDocument();
    const tabel = screen.getByRole('table', {
      name: 'Vergelijking van isolatie-opties voor uw dak',
    });
    expect(tabel.querySelector('caption')!.className).toMatch(/verborgen/);
    for (const cel of within(tabel).getAllByRole('cell')) expect(cel.className).toMatch(/getal/);
  });

  it('marks the recommended option in the small-screen list with a tag and in its heading', async () => {
    toon();

    const kop = await screen.findByRole('heading', { level: 4, name: 'R 8,0 (aanbevolen)' });
    const kaart = kop.closest('li')!;
    expect(kaart.className).toMatch(/aanbevolen/);
    expect(within(kaart).getByText('Aanbevolen')).toBeInTheDocument();
    expect(kaart.querySelector('dl')!.className).toMatch(/compact/);
    const andere = screen.getByRole('heading', { level: 4, name: 'R 3,0' }).closest('li')!;
    expect(andere.className).not.toMatch(/aanbevolen/);
    expect(within(andere).queryByText('Aanbevolen')).not.toBeInTheDocument();
  });

  it('explains how the advice was calculated, in a closed accordion', async () => {
    const user = userEvent.setup();
    toon();

    const knop = await screen.findByRole('button', { name: 'Hoe hebben we dit berekend?' });
    expect(knop).toHaveAttribute('aria-expanded', 'false');
    await user.click(knop);

    const uitleg = document.getElementById(knop.getAttribute('aria-controls')!)!;
    expect(uitleg).toHaveTextContent('Berekend op 19 november 2026');
    expect(uitleg).toHaveTextContent('Subsidie ISDE€ 16,25 per m²');
    expect(uitleg).toHaveTextContent('Gasprijs€ 1,40 per m³');
    expect(uitleg.querySelectorAll('dt')).toHaveLength(8);
    expect(uitleg).toHaveTextContent(
      'Dit is een indicatie. De echte kosten hoort u van een aannemer.'
    );
  });

  it('says so when no option qualifies for subsidy, and still compares them', async () => {
    toon(zonderAanbeveling());

    expect(
      await screen.findByText(
        'Geen van de mogelijkheden komt in aanmerking voor subsidie. Hieronder ziet u wat elke keuze kost en oplevert.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Wij adviseren/ })).not.toBeInTheDocument();
    expect(document.querySelector('.utrecht-alert--ok')).toBeNull();
    const tabel = screen.getByRole('table');
    expect(within(tabel).getByRole('rowheader', { name: 'R 8,0' })).toBeInTheDocument();
  });

  it('shows "Geen besparing" for an option without a payback time', async () => {
    const data = zonderAanbeveling();
    if (data.advies.status !== 'berekend') throw new Error('expected a calculated advice');
    data.advies.opties[0] = { ...data.advies.opties[0]!, terugverdientijdJaar: null };
    toon(data);

    const tabel = await screen.findByRole('table');
    expect(within(tabel).getByRole('rowheader', { name: 'R 3,0' }).closest('tr')).toHaveTextContent(
      /Geen besparing$/
    );
  });

  it('explains what to do when the advice is unavailable, and offers no quote', async () => {
    toon(voorbeeld('niet-beschikbaar'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Wij kunnen het advies nu niet berekenen. Probeer het later opnieuw.'
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Hoe hebben we dit berekend?' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Offerte aanvragen bij een aannemer' })
    ).not.toBeInTheDocument();
    expect(kaart('Wat kunt u nu doen?')).toHaveTextContent(
      'U kunt nu geen offerte aanvragen via deze pagina.'
    );
  });

  it('offers a quote from a contractor and the ISDE information', async () => {
    toon();

    const knop = await screen.findByRole('link', { name: 'Offerte aanvragen bij een aannemer' });
    expect(knop).toHaveAttribute(
      'href',
      '/nl/wonen/koopwoningen/w-7f3a/energielabel/dakisolatie/aannemer'
    );
    expect(knop).toHaveClass('utrecht-button--primary-action');
    const volgende = kaart('Wat kunt u nu doen?');
    expect(volgende).toHaveTextContent(
      'Wilt u een offerte? Kies een aannemer. U bepaalt zelf welke gegevens u met de aannemer deelt.'
    );
    expect(
      within(volgende).getByRole('link', { name: /Meer over subsidie voor isolatie \(ISDE\)/ })
    ).toHaveAttribute('href', 'https://www.rvo.nl/subsidies-financiering/isde');
  });

  it('confirms above the roof that nothing was shared after the citizen refused', async () => {
    toon(voorbeeld('berekend'), { geweigerd: true });

    const bericht = await screen.findByText('U heeft geen gegevens gedeeld.');
    const dak = screen.getByRole('heading', { level: 3, name: 'Uw dak nu' });
    expect(bericht.compareDocumentPosition(dak) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bericht.closest('.utrecht-alert')).toHaveClass('utrecht-alert--info');
  });

  it('shows no refusal message without that navigation state', async () => {
    toon();
    await screen.findByRole('heading', { level: 1 });

    expect(screen.queryByText('U heeft geen gegevens gedeeld.')).not.toBeInTheDocument();
  });

  it('ends with the contact and the frequently asked questions', async () => {
    toon();

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Contactinformatie' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Veelgestelde vragen' })
    ).toBeInTheDocument();
  });

  it.each([
    ['calculated', () => voorbeeld('berekend')],
    ['without a recommendation', zonderAanbeveling],
    ['unavailable', () => voorbeeld('niet-beschikbaar')],
  ])('has no axe violations when %s', async (_, data) => {
    toon(data(), { geweigerd: true });
    await screen.findByRole('heading', { level: 1 });

    await expectNoAxeViolations(document.body);
  });
});
