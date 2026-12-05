// The feedback form exists on acceptance (and locally) only. On any other environment, and
// when LVG_OMGEVING is unset, the API answers with the router's own 404, so the stable
// release cannot be told apart from a route that is not there.
import { ProblemError } from '../core/http.js';
import { envOf } from './shared.js';

const OMGEVINGEN = ['acc', 'lokaal'];

/** The environment name (`acc` or `lokaal`), or a 404 when feedback is off. */
export function feedbackOmgeving(request) {
  const omgeving = envOf(request).LVG_OMGEVING;
  if (!OMGEVINGEN.includes(omgeving)) {
    throw new ProblemError(
      404,
      'Niet gevonden',
      'Deze pagina bestaat niet (meer).',
      'Ga naar de pagina Wonen in MijnOverheid.'
    );
  }
  return omgeving;
}
