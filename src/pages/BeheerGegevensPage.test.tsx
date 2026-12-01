// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../api/client';
import type { ToestemmingenOverzicht } from '../api/schemas';
import { expectNoAxeViolations } from '../test/axe';
import { contractExample } from '../test/contractExamples';
import { verbodenFetch } from '../test/render';
import { BeheerGegevensPage } from './BeheerGegevensPage';
import { Hoofdinhoud } from './Hoofdinhoud';

const BEHEER = '/nl/wonen/beheer-gegevens';
const overzicht = () =>
  structuredClone(contractExample('listToestemmingen', 200)) as ToestemmingenOverzicht;

function toon(
  data: ToestemmingenOverzicht = overzicht(),
  haalCsv: () => Promise<Blob> = () => Promise.resolve(new Blob(['csv'], { type: 'text/csv' }))
) {
  const router = createMemoryRouter(
    [
      {
        element: <Hoofdinhoud />,
        children: [
          { path: BEHEER, loader: () => data, element: <BeheerGegevensPage haalCsv={haalCsv} /> },
          { path: '*', element: <p>Andere pagina</p> },
        ],
      },
    ],
    { initialEntries: [BEHEER] }
  );
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => {
  vi.stubGlobal('fetch', verbodenFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('BeheerGegevensPage', () => {
  it('has a title, a breadcrumb through Wonen and a back link to it', async () => {
    toon();

    const kop = await screen.findByRole('heading', { level: 1, name: 'Beheer gegevens' });
    await vi.waitFor(() => expect(kop).toHaveFocus());
    const kruimelpad = screen.getByRole('navigation', { name: 'Kruimelpad' });
    expect(within(kruimelpad).getByRole('link', { name: 'Wonen' })).toHaveAttribute(
      'href',
      '/nl/wonen'
    );
    expect(kruimelpad).toHaveTextContent(/Wonen.*Beheer gegevens$/);
  });

  it('lists every consent in the API order as a link, with its status and date', async () => {
    toon();

    const kaart = (
      await screen.findByRole('heading', { level: 2, name: 'Toestemmingen aan bedrijven' })
    ).closest('section')!;
    expect(kaart).toHaveTextContent(
      'Hier ziet u aan welke bedrijven u toestemming hebt gegeven om gegevens over uw woning op te halen. De nieuwste staat bovenaan.'
    );
    const links = within(kaart).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      `${BEHEER}/TS-2026-1117-9004`,
      `${BEHEER}/TS-2026-1114-9003`,
      `${BEHEER}/TS-2026-1025-9001`,
      `${BEHEER}/TS-2026-1010-9002`,
    ]);
    expect(links[0]).toHaveAccessibleName(/EcoTherm Isolatie/);
    expect(links[0]).toHaveTextContent(
      'Offerte voor dakisolatie maken · Voorbeeldlaan 73 B · 2 gegevenssets'
    );
    expect(links[0]).toHaveTextContent('Actief · nog niet opgehaald');
    expect(links[0]).toHaveTextContent('Geldig tot 1 december 2026');
    expect(links[2]).toHaveTextContent('Regenboogweg 9');
    expect(links[2]).toHaveTextContent('Ingetrokken op 30 oktober 2026');
    expect(links[3]).toHaveTextContent('Verlopen op 9 november 2026');
  });

  it('says one data set in the singular', async () => {
    const data = overzicht();
    data.toestemmingen[0]!.aantalGegevenssets = 1;
    toon(data);

    expect(await screen.findByText(/· 1 gegevensset$/)).toBeInTheDocument();
  });

  it('offers the CSV download only when the API does', async () => {
    toon({ toestemmingen: overzicht().toestemmingen, acties: [] });
    await screen.findByRole('heading', { level: 1 });

    expect(
      screen.queryByRole('button', { name: /Download overzicht \(CSV\)/ })
    ).not.toBeInTheDocument();
  });

  it('says so when there are no consents, without a download', async () => {
    toon({ toestemmingen: [], acties: [] });

    expect(
      await screen.findByText('U heeft nog geen toestemming gegeven aan een bedrijf.')
    ).toBeInTheDocument();
    const kaart = screen
      .getByRole('heading', { level: 2, name: 'Toestemmingen aan bedrijven' })
      .closest('section')!;
    expect(within(kaart).queryByRole('list')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('downloads the overview as toestemmingen.csv and keeps nothing', async () => {
    const user = userEvent.setup();
    const blob = new Blob(['csv'], { type: 'text/csv' });
    const haalCsv = vi.fn(() => Promise.resolve(blob));
    const maak = vi.fn(() => 'blob:lvg/1');
    const ruim = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: maak, revokeObjectURL: ruim }));
    const klik = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      expect(this.download).toBe('toestemmingen.csv');
      expect(this.href).toBe('blob:lvg/1');
    });
    toon(overzicht(), haalCsv);

    await user.click(await screen.findByRole('button', { name: /Download overzicht \(CSV\)/ }));

    await vi.waitFor(() => expect(ruim).toHaveBeenCalledWith('blob:lvg/1'));
    expect(maak).toHaveBeenCalledWith(blob);
    expect(klik).toHaveBeenCalledOnce();
    expect(document.querySelector('a[download]')).toBeNull();
  });

  it('says what to do when the download fails, with focus on the message', async () => {
    const user = userEvent.setup();
    toon(overzicht(), () =>
      Promise.reject(
        new ApiError({ status: 503, title: 'Niet beschikbaar', burgerActie: 'Probeer het later.' })
      )
    );

    await user.click(await screen.findByRole('button', { name: /Download overzicht \(CSV\)/ }));

    const melding = await screen.findByRole('alert');
    expect(melding).toHaveTextContent('Probeer het later.');
    await vi.waitFor(() => expect(melding.closest('[tabindex]')).toHaveFocus());
  });

  it('has no axe violations', async () => {
    toon();
    await screen.findByRole('heading', { level: 1 });

    await expectNoAxeViolations(document.body);
  });
});
