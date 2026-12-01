// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../api/client';
import type { Toestemming } from '../api/schemas';
import { expectNoAxeViolations } from '../test/axe';
import { contractExample } from '../test/contractExamples';
import { renderPagina, verbodenFetch } from '../test/render';
import { Hoofdinhoud } from './Hoofdinhoud';
import { RouteFout } from './RouteFout';
import { ToestemmingDetailPage } from './ToestemmingDetailPage';

const BEHEER = '/nl/wonen/beheer-gegevens';
const PATROON = '/nl/wonen/beheer-gegevens/:kenmerk';
const opgehaald = () => structuredClone(contractExample('getToestemming', 200)) as Toestemming;
const ingetrokken = () => structuredClone(contractExample('createIntrekking', 201)) as Toestemming;

const toon = (data: Toestemming = opgehaald()) =>
  renderPagina({
    patroon: PATROON,
    pad: `${BEHEER}/${data.kenmerk}`,
    data,
    element: <ToestemmingDetailPage />,
  });

const kaart = (titel: string) =>
  screen.getByRole('heading', { level: 2, name: titel }).closest('section')!;

beforeEach(() => {
  vi.stubGlobal('fetch', verbodenFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ToestemmingDetailPage', () => {
  it('is named after the company, with a breadcrumb through Beheer gegevens', async () => {
    toon();

    const kop = await screen.findByRole('heading', { level: 1, name: 'IsolatieGroep Rotterdam' });
    await vi.waitFor(() => expect(kop).toHaveFocus());
    const kruimelpad = screen.getByRole('navigation', { name: 'Kruimelpad' });
    expect(within(kruimelpad).getByRole('link', { name: 'Beheer gegevens' })).toHaveAttribute(
      'href',
      BEHEER
    );
    expect(kruimelpad).toHaveTextContent(/Beheer gegevens.*IsolatieGroep Rotterdam$/);
  });

  it('describes the consent, with its status beside the card title', async () => {
    toon();

    const over = (
      await screen.findByRole('heading', { level: 2, name: 'Over deze toestemming' })
    ).closest('section')!;
    expect(within(over).getByText('Opgehaald · nog geldig')).toBeInTheDocument();
    const lijst = over.querySelector('dl')!;
    expect(lijst).toHaveTextContent('WoningVoorbeeldlaan 73 B, 3000 SS Rotterdam');
    expect(lijst).toHaveTextContent('DoelOfferte voor dakisolatie maken');
    expect(lijst).toHaveTextContent('Gegeven op14 november 2026, 10:12');
    expect(lijst).toHaveTextContent('Geldig tot28 november 2026');
    expect(lijst).toHaveTextContent('KenmerkTS-2026-1114-9003');
  });

  it('shows the shared data as chips and the log in the API order', async () => {
    toon();

    const sets = (
      await screen.findByRole('heading', { level: 3, name: 'Gedeelde gegevens' })
    ).closest('section')!;
    expect(sets).toHaveTextContent('U ziet hier niet de gegevens zelf.');
    expect(
      within(sets)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    ).toEqual(['Woning en dak', 'Huidige isolatie', 'Energiegegevens']);
    const logboek = screen.getByRole('heading', { level: 3, name: 'Logboek' }).closest('section')!;
    expect(logboek).toHaveTextContent(
      'Wat er met deze toestemming is gebeurd, de nieuwste bovenaan.'
    );
    expect(
      within(logboek)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    ).toEqual([
      '14 november 2026, 10:14 — Gegevens opgehaald door IsolatieGroep Rotterdam',
      '14 november 2026, 10:12 — Toestemming gegeven',
    ]);
  });

  it('offers withdrawing only with the API action trek-in', async () => {
    toon();

    const intrekken = (
      await screen.findByRole('heading', { level: 2, name: 'Toestemming intrekken' })
    ).closest('section')!;
    expect(intrekken).toHaveTextContent(
      'Trekt u deze toestemming in? Dan kan IsolatieGroep Rotterdam geen nieuwe gegevens meer ophalen. Gegevens die het bedrijf al heeft, blijven bij het bedrijf.'
    );
    expect(within(intrekken).getByRole('link', { name: 'Trek toestemming in' })).toHaveAttribute(
      'href',
      `${BEHEER}/TS-2026-1114-9003/intrekken`
    );
    expect(screen.getByRole('link', { name: /Naar Beheer gegevens/ })).toHaveAttribute(
      'href',
      BEHEER
    );
  });

  it('shows the AVG box instead for a withdrawn consent with fetched data', async () => {
    toon(ingetrokken());

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Toestemming intrekken' })
    ).not.toBeInTheDocument();
    const avg = kaart('Al opgehaalde gegevens verwijderen?');
    expect(avg).toHaveTextContent(
      'Op 14 november 2026 heeft IsolatieGroep Rotterdam al gegevens opgehaald.'
    );
    expect(
      within(avg).getByRole('link', { name: 'privacy@isolatiegroep-rotterdam.example' })
    ).toHaveAttribute('href', 'mailto:privacy@isolatiegroep-rotterdam.example');
  });

  it('shows neither for an expired consent', async () => {
    const verlopen = opgehaald();
    verlopen.status = 'verlopen';
    verlopen.acties = verlopen.acties.filter((a) => a.type !== 'trek-in');
    delete verlopen.opgehaaldeGegevens;
    toon(verlopen);

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Over deze toestemming',
    ]);
  });

  it('says a consent it does not know is not found, with the way back to Beheer gegevens', async () => {
    const router = createMemoryRouter(
      [
        {
          element: <Hoofdinhoud />,
          children: [
            {
              errorElement: <RouteFout />,
              children: [
                {
                  path: PATROON,
                  loader: () => {
                    throw new ApiError({ status: 404, title: 'Niet gevonden', burgerActie: '' });
                  },
                  element: <ToestemmingDetailPage />,
                },
              ],
            },
          ],
        },
      ],
      { initialEntries: [`${BEHEER}/TS-onbekend`] }
    );
    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Deze toestemming is niet gevonden' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Naar Beheer gegevens/ })).toHaveAttribute(
      'href',
      BEHEER
    );
  });

  it.each([
    ['fetched', opgehaald],
    ['withdrawn', ingetrokken],
  ])('has no axe violations when %s', async (_, data) => {
    toon(data());
    await screen.findByRole('heading', { level: 1 });

    await expectNoAxeViolations(document.body);
  });
});
