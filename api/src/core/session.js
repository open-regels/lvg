// Which sandbox a request belongs to (Task 30a). The front end sends a random UUID per browser
// tab as X-LVG-Sessie; the API keeps given and withdrawn consents per session and scenario, so
// visitors of one instance do not see each other's changes. The id says nothing about the
// citizen, so the header is honoured in every environment. Without a valid UUID a request
// falls back to one shared sandbox (contract tests, curl).
import { getHeader } from './http.js';

export const GEDEELD = 'gedeeld';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function resolveSessie(headers) {
  const waarde = getHeader(headers, 'X-LVG-Sessie')?.toLowerCase();
  return waarde && UUID.test(waarde) ? waarde : GEDEELD;
}
