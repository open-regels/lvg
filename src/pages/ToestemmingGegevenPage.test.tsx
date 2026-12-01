// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../api/client';
import { expectNoAxeViolations } from '../test/axe';
import { contractExample } from '../test/contractExamples';
import { renderPagina, verbodenFetch } from '../test/render';
import { Hoofdinhoud } from './Hoofdinhoud';
import { RouteFout } from './RouteFout';
import { ToestemmingGegevenPage } from './ToestemmingGegevenPage';

const WONING = '/nl/wonen/koopwoningen/w-7f3a';
const DAK = `${WONING}/energielabel/dakisolatie`;
const PATROON = '/nl/wonen/koopwoningen/:woningId/energielabel/dakisolatie/toestemming/:kenmerk';

const toon = () =>
  renderPagina({
    patroon: PATROON,
    pad: `${DAK}/toestemming/TS-2026-1119-0001`,
    data: contractExample('getToestemming', 200),
    element: <ToestemmingGegevenPage />,
  });

beforeEach(() => {
  vi.stubGlobal('fetch', verbodenFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ToestemmingGegevenPage', () => {
  it('has a title, a breadcrumb through Dakisolatie and a back link to it', async () => {
    toon();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Toestemming gegeven' })
    ).toBeInTheDocument();
    const kruimelpad = screen.getByRole('navigation', { name: 'Kruimelpad' });
    expect(kruimelpad).toHaveTextContent(/Dakisolatie.*Toestemming gegeven$/);
    const terug = screen
      .getAllByRole('link', { name: 'Dakisolatie' })
      .filter((link) => !kruimelpad.contains(link));
    expect(terug[0]).toHaveAttribute('href', DAK);
  });

  it('confirms what was shared with whom, until when, with its reference', async () => {
    toon();

    // Wireframe 2c: a lead sentence under a check mark, no alert box, no second heading.
    const zin = await screen.findByText(
      'IsolatieGroep Rotterdam kan uw gegevens nu ophalen om een offerte te maken.'
    );
    expect(zin).toHaveClass('utrecht-paragraph--lead');
    expect(document.querySelector('.utrecht-alert')).toBeNull();
    expect(screen.getAllByRole('heading', { name: 'Toestemming gegeven' })).toHaveLength(1);

    const lijst = document.querySelector<HTMLElement>('main dl')!;
    expect(lijst.parentElement!.className).toMatch(/samenvatting/);
    expect(lijst).toHaveTextContent('Gedeeld metIsolatieGroep Rotterdam');
    expect(lijst).toHaveTextContent('VoorOfferte voor dakisolatie maken');
    expect(lijst).toHaveTextContent('Geldig tot3 december 2026 (14 dagen)');
    expect(lijst).toHaveTextContent('KenmerkTS-2026-1119-0001');
    expect(
      within(lijst)
        .getAllByRole('listitem')
        .map((li) => li.textContent)
    ).toEqual(['Woning en dak', 'Huidige isolatie', 'Energiegegevens']);
  });

  it('tells how to withdraw, and leads back to the property', async () => {
    toon();

    expect(
      await screen.findByText(/U kunt deze toestemming altijd intrekken via/)
    ).toHaveTextContent('U kunt deze toestemming altijd intrekken via Beheer gegevens.');
    expect(screen.getByRole('link', { name: 'Beheer gegevens' })).toHaveAttribute(
      'href',
      '/nl/wonen/nog-niet-beschikbaar'
    );
    const terug = screen.getByRole('link', { name: 'Terug naar uw woning' });
    expect(terug).toHaveAttribute('href', WONING);
    expect(terug).toHaveClass('utrecht-button--primary-action');
  });

  it('says a consent it does not know is not found, with the way back to Dakisolatie', async () => {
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
                    throw new ApiError({
                      status: 404,
                      title: 'Niet gevonden',
                      burgerActie: 'Ga naar Dakisolatie.',
                    });
                  },
                  element: <ToestemmingGegevenPage />,
                },
              ],
            },
          ],
        },
      ],
      { initialEntries: [`${DAK}/toestemming/TS-onbekend`] }
    );
    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Deze toestemming is niet gevonden' })
    ).toBeInTheDocument();
    expect(screen.getByText('Deze toestemming bestaat niet (meer).')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Naar Dakisolatie/ })).toHaveAttribute('href', DAK);
    await expectNoAxeViolations(document.body);
  });

  it('has no axe violations', async () => {
    toon();
    await screen.findByRole('heading', { level: 1 });

    await expectNoAxeViolations(document.body);
  });
});
