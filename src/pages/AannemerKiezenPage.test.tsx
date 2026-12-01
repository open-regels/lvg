// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectNoAxeViolations } from '../test/axe';
import { contractExample } from '../test/contractExamples';
import { renderPagina, verbodenFetch } from '../test/render';
import { AannemerKiezenPage } from './AannemerKiezenPage';

const DAK = '/nl/wonen/koopwoningen/w-7f3a/energielabel/dakisolatie';

const toon = () =>
  renderPagina({
    patroon: '/nl/wonen/koopwoningen/:woningId/energielabel/dakisolatie/aannemer',
    pad: `${DAK}/aannemer`,
    data: contractExample('listAannemers', 200),
    element: <AannemerKiezenPage />,
  });

beforeEach(() => {
  vi.stubGlobal('fetch', verbodenFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AannemerKiezenPage', () => {
  it('has a title, a breadcrumb through Dakisolatie and a back link to it', async () => {
    toon();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Kies een aannemer' })
    ).toBeInTheDocument();
    const kruimelpad = screen.getByRole('navigation', { name: 'Kruimelpad' });
    expect(within(kruimelpad).getByRole('link', { name: 'Dakisolatie' })).toHaveAttribute(
      'href',
      DAK
    );
    expect(kruimelpad).toHaveTextContent(/Dakisolatie.*Aannemer kiezen$/);
    const terug = screen
      .getAllByRole('link', { name: 'Dakisolatie' })
      .filter((link) => !kruimelpad.contains(link));
    expect(terug[0]).toHaveAttribute('href', DAK);
  });

  it('offers every contractor with its specialism, none chosen and no ratings', async () => {
    toon();

    const groep = await screen.findByRole('radiogroup', { name: 'Aannemer' });
    const keuzes = within(groep).getAllByRole('radio');
    expect(keuzes).toHaveLength(6);
    for (const keuze of keuzes) expect(keuze).not.toBeChecked();
    expect(within(groep).getByRole('radio', { name: 'IsolatieGroep Rotterdam' })).toHaveAttribute(
      'value',
      'a-91d2'
    );
    expect(groep).toHaveTextContent('Dakisolatie specialist');
    expect(
      screen.getByText(
        'Kies het bedrijf dat u een offerte wilt laten maken. In de volgende stap ziet u welke gegevens u deelt.'
      )
    ).toBeInTheDocument();
  });

  it('asks for a choice before going on, and moves focus to the group', async () => {
    const user = userEvent.setup();
    const router = toon();

    await user.click(await screen.findByRole('button', { name: 'Volgende' }));

    expect(screen.getByText('Kies een aannemer.')).toBeInTheDocument();
    const groep = screen.getByRole('radiogroup', { name: 'Aannemer' });
    expect(groep).toHaveAttribute('aria-invalid', 'true');
    expect(within(groep).getAllByRole('radio')[0]).toHaveFocus();
    expect(router.state.location.pathname).toBe(`${DAK}/aannemer`);
  });

  it('goes to the consent step with the chosen contractor in the address', async () => {
    const user = userEvent.setup();
    const router = toon();

    await user.click(await screen.findByRole('radio', { name: 'IsolatieGroep Rotterdam' }));
    await user.click(screen.getByRole('button', { name: 'Volgende' }));

    await vi.waitFor(() => expect(router.state.location.pathname).toBe(`${DAK}/toestemming`));
    expect(router.state.location.search).toBe('?aannemer=a-91d2');
  });

  it('cancels back to Dakisolatie', async () => {
    toon();

    const annuleren = await screen.findByRole('link', { name: 'Annuleren' });
    expect(annuleren).toHaveAttribute('href', DAK);
    expect(annuleren).toHaveClass('utrecht-button--secondary-action');
  });

  it('has no axe violations, also with the error shown', async () => {
    const user = userEvent.setup();
    toon();
    await user.click(await screen.findByRole('button', { name: 'Volgende' }));

    await expectNoAxeViolations(document.body);
  });
});
