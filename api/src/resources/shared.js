// Building blocks shared by the resources: the property reference, placeholders for copy
// and links that G&B has not delivered yet, and the scenario and sandbox session of a
// request.
import { ProblemError } from '../core/http.js';
import { resolveScenario } from '../core/scenario.js';
import { resolveSessie } from '../core/session.js';
import * as registers from '../sources/registers.js';

/** Where a link points while its real target is not known yet. */
export const PLACEHOLDER_HREF = '#nog-niet-beschikbaar';

/**
 * Settings for a request: what the host passes as `request.env` (the Vite dev server), or
 * the process environment (Azure Functions app settings).
 */
export const envOf = (request) => request.env ?? process.env;

export const scenarioOf = (request) => resolveScenario(request.headers, envOf(request));

/** The sandbox of a browser tab (Task 30a): consents are kept per session and scenario. */
export const sessieOf = (request) => resolveSessie(request.headers);

// Dates and times in the Netherlands live in core/tijd.js; re-exported for the resources.
export { momentOp, nu, plusDagen, vandaag } from '../core/tijd.js';

/**
 * The property and its building data, for the roof insulation flow. A property without
 * building data has no advice, so its Dakisolatie, contractor and consent pages are 404.
 */
export async function woningMetDak(scenario, woningId) {
  const [bag, gebouwgegevens] = await Promise.all([
    registers.getWoning(scenario, woningId),
    registers.getDak(scenario, woningId),
  ]);
  if (!gebouwgegevens) {
    throw new ProblemError(
      404,
      'Geen advies voor deze woning',
      'Voor deze woning zijn geen gegevens over het dak bekend.',
      'Ga terug naar het energielabel van uw woning.'
    );
  }
  return { bag, gebouwgegevens };
}

export const woningHref = (id, ...segments) => ['/api/v1/woningen', id, ...segments].join('/');

export const adresKort = (bag) => `${bag.straat} ${bag.huisnummer}`;

export const adresMetPlaats = (bag) => `${adresKort(bag)}, ${bag.woonplaats}`;

/** How the list of koopwoningen shows: none, straight to the only one, or a list. */
export const weergaveVoor = (aantal) => (aantal === 0 ? 'leeg' : aantal === 1 ? 'direct' : 'lijst');

/**
 * The property a page is about, with how the citizen's list behaves (`overzicht`), so the
 * page leaves out a step back to a list that would only lead here again.
 */
export async function woningVerwijzing(scenario, bag) {
  const aantal = (await registers.listWoningen(scenario)).length;
  return {
    id: bag.id,
    adresKort: adresKort(bag),
    adres: `${adresKort(bag)}, ${bag.postcode} ${bag.woonplaats}`,
    overzicht: weergaveVoor(aantal) === 'direct' ? 'direct' : 'lijst',
  };
}

export const placeholderLink = (tekst, extern = false) => ({
  tekst,
  href: PLACEHOLDER_HREF,
  extern,
});

export const externeLink = (tekst, href) => ({ tekst, href, extern: true });

/** The FAQ card, with a page's questions from src/mock/veelgesteldeVragen.js. */
export const veelgesteldeVragen = (vragen) => ({
  vragen,
  meer: placeholderLink('Bekijk alle veelgestelde vragen'),
});
