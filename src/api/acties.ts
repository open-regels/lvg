// Presentation only: which page an action type opens. Whether an action is offered at all is
// the API's decision (its `acties`); this table decides nothing about that.
import type { Actie, Link } from './schemas';

/** The page for links whose target G&B has not delivered yet. */
export const NIET_BESCHIKBAAR_PAD = '/nl/wonen/nog-niet-beschikbaar';
const PLACEHOLDER_HREF = '#nog-niet-beschikbaar';

const KOOPWONINGEN = '/nl/wonen/koopwoningen';

export type Bestemming = { naar: string } | { extern: string };
export type ActieContext = { woningId?: string; kenmerk?: string };

// Routes per action type; those that need a property get its id from the page's context.
const ROUTES: Record<string, (woning: string) => string> = {
  'terug-naar-woning': (woning) => woning,
  'bekijk-kadaster': (woning) => `${woning}/kadaster`,
  'bekijk-woz': (woning) => `${woning}/woz`,
  'bekijk-energielabel': (woning) => `${woning}/energielabel`,
  'bekijk-dakisolatie': (woning) => `${woning}/energielabel/dakisolatie`,
  'deel-met-aannemer': (woning) => `${woning}/energielabel/dakisolatie/aannemer`,
};

// Actions that lead to a page outside any property (API 1.6.0).
const ALGEMEEN: Record<string, string> = {
  'beheer-gegevens': '/nl/wonen/beheer-gegevens',
};

export function routeVoorActie(actie: Actie, context: ActieContext = {}): Bestemming | null {
  if (actie.href.startsWith('https://')) return { extern: actie.href };
  if (actie.href === PLACEHOLDER_HREF) return { naar: NIET_BESCHIKBAAR_PAD };
  if (actie.type === 'bekijk-koopwoningen') return { naar: KOOPWONINGEN };
  const algemeen = ALGEMEEN[actie.type];
  if (algemeen) return { naar: algemeen };
  // Withdrawing goes through a confirmation page first (spec, 10c).
  if (actie.type === 'trek-in') {
    return context.kenmerk
      ? { naar: `${ALGEMEEN['beheer-gegevens']}/${encodeURIComponent(context.kenmerk)}/intrekken` }
      : null;
  }

  const route = ROUTES[actie.type];
  if (!route || !context.woningId) return null;
  return { naar: route(`${KOOPWONINGEN}/${encodeURIComponent(context.woningId)}`) };
}

/**
 * Where a link from the API leads: an external site, the "Nog niet beschikbaar" page for a
 * placeholder, or the address as it is (a download, an image).
 */
export function bestemmingVoorLink(link: Link): Bestemming | { href: string } {
  if (link.href.startsWith('https://')) return { extern: link.href };
  if (link.href === PLACEHOLDER_HREF) return { naar: NIET_BESCHIKBAAR_PAD };
  return { href: link.href };
}
