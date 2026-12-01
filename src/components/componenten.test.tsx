// @vitest-environment jsdom
// The shared UI components: each renders from its props alone (fetch fails the test), takes
// all its text as props, and has no axe violations.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectNoAxeViolations } from '../test/axe';
import { renderMetRouter, verbodenFetch } from '../test/render';
import { Breadcrumb } from './Breadcrumb';
import { ContactCard } from './ContactCard';
import { ContentCard } from './ContentCard';
import { DataList } from './DataList';
import { EnergielabelSchaal } from './EnergielabelSchaal';
import { ErrorState } from './ErrorState';
import { FaqCard } from './FaqCard';
import { InfoToggle } from './InfoToggle';
import { Koppeling } from './Koppeling';
import { LabelTegel } from './LabelTegel';
import { KnopLink } from './KnopLink';
import { LoadState } from './LoadState';
import { Melding } from './Melding';
import { GegevensChips } from './GegevensChips';
import { PageTitle } from './PageTitle';
import { StatusLabel } from './StatusLabel';
import { Tabel } from './Tabel';

beforeEach(() => {
  vi.stubGlobal('fetch', verbodenFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('ContentCard', () => {
  it('renders its title as a heading and its content', async () => {
    const { container } = render(
      <ContentCard titel="Gegevens">
        <p>Inhoud</p>
      </ContentCard>
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Gegevens' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Gegevens' })).toHaveTextContent('Inhoud');
    await expectNoAxeViolations(container);
  });
});

describe('DataList', () => {
  it('can place an info button right after the value instead of at the end of the row', () => {
    const { container } = render(
      <DataList
        infoNaWaarde
        items={[{ label: 'R-waarde', waarde: '2,8', info: <button type="button">i</button> }]}
      />
    );

    const waarde = container.querySelector('dd')!;
    expect(waarde.className).toMatch(/naWaarde/);
    expect(waarde.querySelector('button')).not.toBeNull();
  });

  it('has a compact variant with label and value on one line', () => {
    const { container } = render(
      <DataList compact items={[{ label: 'Kosten', waarde: '€ 277' }]} />
    );

    expect(container.querySelector('dl')!.className).toMatch(/compact/);
  });

  it('leaves out a row whose value the API did not send', () => {
    const { container } = render(
      <DataList
        items={[
          { label: 'Koopsom', waarde: undefined },
          { label: 'Bebouwing', waarde: 'Woonhuis' },
        ]}
      />
    );

    expect([...container.querySelectorAll('dt')].map((dt) => dt.textContent)).toEqual([
      'Bebouwing',
    ]);
  });

  it('renders labels and values as a description list', async () => {
    const { container } = render(
      <DataList
        items={[
          { label: 'Bouwjaar', waarde: '1990' },
          { label: 'Oppervlakte', waarde: '120 m²' },
        ]}
      />
    );

    const termen = container.querySelectorAll('dt');
    expect([...termen].map((dt) => dt.textContent)).toEqual(['Bouwjaar', 'Oppervlakte']);
    expect(container.querySelector('dd')).toHaveTextContent('1990');
    await expectNoAxeViolations(container);
  });
});

describe('Breadcrumb', () => {
  it('links every step but the current page', async () => {
    const { container } = renderMetRouter(
      <Breadcrumb
        label="Kruimelpad"
        items={[{ tekst: 'Wonen', naar: '/nl/wonen' }, { tekst: 'Koopwoningen' }]}
      />
    );

    const nav = screen.getByRole('navigation', { name: 'Kruimelpad' });
    expect(within(nav).getByRole('link', { name: 'Wonen' })).toHaveAttribute('href', '/nl/wonen');
    expect(within(nav).getByText('Koopwoningen')).toHaveAttribute('aria-current', 'page');
    await expectNoAxeViolations(container);
  });
});

describe('PageTitle', () => {
  const props = {
    titel: 'Koopwoningen',
    kruimelpad: {
      label: 'Kruimelpad',
      items: [{ tekst: 'Wonen', naar: '/nl/wonen' }, { tekst: 'Koopwoningen' }],
    },
    terug: { tekst: 'Wonen', naar: '/nl/wonen' },
  };

  it('renders the H1, the breadcrumb and the back link', async () => {
    const { container } = renderMetRouter(<PageTitle {...props} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Koopwoningen' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Kruimelpad' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Wonen/ })).toHaveLength(2);
    await expectNoAxeViolations(container);
  });

  it('sets the document title and moves focus to the H1', () => {
    renderMetRouter(<PageTitle {...props} />);

    // No VITE_SITE_URL in tests: a local build, so the title is marked.
    expect(document.title).toBe('LOCAL · Koopwoningen - MijnOverheid');
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it.each([
    ['https://acc.lvg.open-regels.nl', 'ACC · Koopwoningen - MijnOverheid'],
    ['https://lvg.open-regels.nl', 'Koopwoningen - MijnOverheid'],
  ])('keeps the environment marker in the title on %s', (site, titel) => {
    vi.stubEnv('VITE_SITE_URL', site);
    renderMetRouter(<PageTitle {...props} />);

    expect(document.title).toBe(titel);
  });
});

describe('InfoToggle', () => {
  it('shows its explanation when opened', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <InfoToggle label="Uitleg over de WOZ-waarde" tekst="De waarde op de peildatum." />
    );
    const knop = screen.getByRole('button', { name: 'Uitleg over de WOZ-waarde' });

    expect(knop).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('De waarde op de peildatum.')).not.toBeVisible();

    await user.click(knop);

    expect(knop).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('De waarde op de peildatum.')).toBeVisible();
    await expectNoAxeViolations(container);
  });
});

describe('EnergielabelSchaal', () => {
  it('shows seven blocks, hidden from screen readers, and names the label in text', async () => {
    const { container } = render(
      <EnergielabelSchaal tekst="Energielabel" label={{ klasse: 'C', naam: 'C' }} />
    );

    const schaal = container.querySelector('[aria-hidden="true"]');
    expect(schaal?.children).toHaveLength(7);
    expect(screen.getByText('Energielabel C')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('uses the label name, such as A++', () => {
    render(<EnergielabelSchaal tekst="Energielabel" label={{ klasse: 'A', naam: 'A++' }} />);

    expect(screen.getByText('Energielabel A++')).toBeInTheDocument();
  });
});

describe('LabelTegel', () => {
  it('shows the letter on its colour and names the label in text', async () => {
    const { container } = render(
      <LabelTegel tekst="Energielabel" label={{ klasse: 'C', naam: 'C' }} />
    );

    expect(screen.getByText('Energielabel C')).toBeInTheDocument();
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent('C');
    await expectNoAxeViolations(container);
  });
});

describe('Koppeling', () => {
  it('opens an external target as an external link', () => {
    renderMetRouter(<Koppeling doel={{ extern: 'https://www.rvo.nl/' }}>RVO</Koppeling>);

    expect(screen.getByRole('link', { name: /RVO/ })).toHaveAttribute(
      'href',
      'https://www.rvo.nl/'
    );
  });

  it('puts the chevron of a "Bekijk … ›" link after the text, in bold', () => {
    renderMetRouter(
      <Koppeling doel={{ naar: '/nl/wonen' }} pijl>
        Bekijk koopwoningen
      </Koppeling>
    );

    // LuxLink keeps the icon first in the DOM and moves it after the text with this class.
    const link = screen.getByRole('link', { name: 'Bekijk koopwoningen' });
    expect(link.querySelector('svg')).toHaveClass('lux-link-icon--end');
    expect(link.className).toMatch(/pijl/);
  });

  it('links a route through the router', () => {
    renderMetRouter(<Koppeling doel={{ naar: '/nl/wonen' }}>Wonen</Koppeling>);

    expect(screen.getByRole('link', { name: 'Wonen' })).toHaveAttribute('href', '/nl/wonen');
  });
});

describe('ContactCard', () => {
  it('shows the organisation, its website and its e-mail address', async () => {
    const { container } = renderMetRouter(
      <ContactCard
        titel="Contactinformatie"
        organisatie="Kadaster"
        website={{ tekst: 'kadaster.nl', doel: { extern: 'https://www.kadaster.nl/' } }}
        email="info@kadaster.nl"
      />
    );

    expect(screen.getByRole('heading', { name: 'Contactinformatie' })).toBeInTheDocument();
    expect(screen.getByText('Kadaster')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^kadaster\.nl/ })).toHaveAttribute(
      'href',
      'https://www.kadaster.nl/'
    );
    expect(screen.getByRole('link', { name: 'info@kadaster.nl' })).toHaveAttribute(
      'href',
      'mailto:info@kadaster.nl'
    );
    await expectNoAxeViolations(container);
  });
});

describe('FaqCard', () => {
  it('shows new questions when the data changes, also a different number', () => {
    const vraag = (n: number) => ({ vraag: `Vraag ${n}`, antwoord: `Antwoord ${n}` });
    const { rerender } = renderMetRouter(
      <FaqCard titel="Veelgestelde vragen" vragen={[vraag(1), vraag(2)]} />
    );
    expect(screen.getAllByRole('button')).toHaveLength(2);

    rerender(
      <RouterProvider
        router={createMemoryRouter([
          {
            path: '*',
            element: (
              <FaqCard titel="Veelgestelde vragen" vragen={[vraag(3), vraag(4), vraag(5)]} />
            ),
          },
        ])}
      />
    );

    expect(screen.getAllByRole('button').map((knop) => knop.textContent)).toEqual([
      'Vraag 3',
      'Vraag 4',
      'Vraag 5',
    ]);
  });

  it('shows the questions collapsed and a link to all questions', async () => {
    const { container } = renderMetRouter(
      <FaqCard
        titel="Veelgestelde vragen"
        vragen={[
          { vraag: 'Wat is de WOZ-waarde?', antwoord: 'De waarde van uw woning.' },
          { vraag: 'Kan ik bezwaar maken?', antwoord: 'Ja, binnen zes weken.' },
        ]}
        meer={{ tekst: 'Bekijk alle veelgestelde vragen', doel: { naar: '/nl/wonen' } }}
      />
    );

    const vraag = screen.getByRole('button', { name: 'Wat is de WOZ-waarde?' });
    expect(vraag).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.getByRole('link', { name: /Bekijk alle veelgestelde vragen/ })
    ).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});

describe('Tabel', () => {
  it('renders a table with a caption and row headers', async () => {
    const { container } = render(
      <Tabel
        caption="Alle opties"
        kolommen={['Doel', 'Kosten']}
        rijen={[
          { sleutel: 'r3', kop: 'R 3', cellen: ['€ 277'] },
          { sleutel: 'r6', kop: 'R 6', cellen: ['€ 4.435'] },
        ]}
      />
    );

    const tabel = screen.getByRole('table', { name: 'Alle opties' });
    expect(within(tabel).getByRole('rowheader', { name: 'R 6' })).toBeInTheDocument();
    expect(
      within(tabel)
        .getAllByRole('columnheader')
        .map((th) => th.textContent)
    ).toEqual(['Doel', 'Kosten']);
    await expectNoAxeViolations(container);
  });

  it('can hide its caption visually, and keep amounts on one line, right-aligned', async () => {
    const { container } = render(
      <Tabel
        caption="Alle opties"
        verborgenBijschrift
        getallen
        kolommen={['Doel', 'Kosten na subsidie']}
        rijen={[{ sleutel: 'r3', kop: 'R 3', cellen: ['€ 277'] }]}
      />
    );

    const tabel = screen.getByRole('table', { name: 'Alle opties' });
    expect(tabel.querySelector('caption')?.className).toMatch(/verborgen/);
    expect(within(tabel).getByRole('cell').className).toMatch(/getal/);
    const [eerste, tweede] = within(tabel).getAllByRole('columnheader');
    expect(eerste?.className).not.toMatch(/getal/);
    expect(tweede?.className).toMatch(/getal/);
    await expectNoAxeViolations(container);
  });
});

describe('LoadState', () => {
  it('says the data is loading and marks itself busy', async () => {
    const { container } = render(<LoadState tekst="Gegevens laden…" />);

    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Gegevens laden…')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });
});

describe('ErrorState', () => {
  it("shows the API's title and next step, and offers a retry", async () => {
    const user = userEvent.setup();
    const opnieuw = vi.fn();
    const { container } = render(
      <ErrorState
        titel="Er ging iets mis"
        burgerActie="Probeer het later opnieuw."
        opnieuwTekst="Probeer opnieuw"
        onOpnieuw={opnieuw}
      />
    );

    expect(screen.getByText('Er ging iets mis')).toBeInTheDocument();
    expect(screen.getByText('Probeer het later opnieuw.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Probeer opnieuw' }));
    expect(opnieuw).toHaveBeenCalledOnce();
    await expectNoAxeViolations(container);
  });
});

describe('Melding', () => {
  it.each([
    ['info', 'utrecht-alert--info', null],
    ['ok', 'utrecht-alert--ok', null],
    ['error', 'utrecht-alert--error', 'alert'],
  ] as const)(
    'shows a %s box with LUX classes, announced only for an error',
    async (type, klasse, rol) => {
      const { container } = render(
        <Melding type={type}>
          <p>Tekst</p>
        </Melding>
      );

      const doos = container.firstElementChild!;
      expect(doos).toHaveClass('utrecht-alert', klasse);
      expect(doos.querySelector('svg')).not.toBeNull();
      expect(screen.queryByRole('alert')).toBe(rol ? screen.getByRole(rol) : null);
      await expectNoAxeViolations(container);
    }
  );

  it('marks an ok box with a check icon, not the info icon', () => {
    const { container } = render(<Melding type="ok">Goed</Melding>);
    const { container: info } = render(<Melding type="info">Let op</Melding>);

    expect(container.querySelector('svg')?.innerHTML).not.toBe(
      info.querySelector('svg')?.innerHTML
    );
  });
});

describe('KnopLink', () => {
  it('is a link to a route that looks like a LUX button', async () => {
    const { container } = renderMetRouter(
      <>
        <KnopLink naar="/nl/wonen/volgende">Offerte aanvragen</KnopLink>
        <KnopLink naar="/nl/wonen/terug" soort="secundair">
          Terug
        </KnopLink>
      </>
    );

    const primair = await screen.findByRole('link', { name: 'Offerte aanvragen' });
    expect(primair).toHaveAttribute('href', '/nl/wonen/volgende');
    expect(primair).toHaveClass('utrecht-button', 'utrecht-button--primary-action');
    expect(screen.getByRole('link', { name: 'Terug' })).toHaveClass(
      'utrecht-button--secondary-action'
    );
    await expectNoAxeViolations(container);
  });
});

describe('StatusLabel', () => {
  it.each(['actief', 'opgehaald', 'verlopen', 'ingetrokken'] as const)(
    "shows the API's text for %s, with a colour per status",
    async (status) => {
      const { container } = render(<StatusLabel status={status} tekst={`Tekst ${status}`} />);

      const label = screen.getByText(`Tekst ${status}`);
      expect(label.className).toMatch(new RegExp(status));
      await expectNoAxeViolations(container);
    }
  );
});

describe('GegevensChips', () => {
  it('lists the items as chips', async () => {
    const { container } = render(<GegevensChips items={['Woning en dak', 'Huidige isolatie']} />);

    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Woning en dak',
      'Huidige isolatie',
    ]);
    await expectNoAxeViolations(container);
  });
});
