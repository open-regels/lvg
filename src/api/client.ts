// The only place that talks to the network. It adds the language and the development
// scenario, gives up after 15 seconds (unless a call asks for longer), and turns every failure into an ApiError that carries
// what the citizen can do (burgerActie). Every answer is validated before it is returned.
import type { z } from 'zod';

import { Probleem } from './schemas';

export const API_BASIS = '/api/v1';

/** Where the stand-in frame keeps the chosen scenario. Holds a scenario name only. */
export const SCENARIO_SLEUTEL = 'lvg-scenario';
// The same default as the API: one property (plan Task 21).
export const STANDAARD_SCENARIO = 'een-woning';

const TIMEOUT_MS = 15_000;
const LATER_OPNIEUW = 'Probeer het later opnieuw.';
const VERBINDING = 'Controleer uw internetverbinding en probeer het opnieuw.';

export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail?: string;
  readonly burgerActie: string;

  constructor({ status, title, detail, burgerActie }: Omit<Probleem, 'type' | 'instance'>) {
    super(title);
    this.name = 'ApiError';
    this.status = status;
    this.title = title;
    this.detail = detail;
    this.burgerActie = burgerActie;
  }
}

// Read when a request is made, and by the stand-in frame's loader; never while rendering.
export function gekozenScenario(): string {
  try {
    return globalThis.sessionStorage?.getItem(SCENARIO_SLEUTEL) ?? STANDAARD_SCENARIO;
  } catch {
    return STANDAARD_SCENARIO;
  }
}

/**
 * Where the sandbox session of this browser tab is kept (Task 30a): a random UUID, no personal
 * data. The API keeps given and withdrawn consents per session, so visitors do not see each
 * other's. If storage is blocked, the id lives here for the life of the page.
 */
export const SESSIE_SLEUTEL = 'lvg-sessie';
let sessieInGeheugen: string | undefined;

function bewaarSessie(id: string): string {
  sessieInGeheugen = id;
  try {
    globalThis.sessionStorage?.setItem(SESSIE_SLEUTEL, id);
  } catch {
    // Blocked storage: the id in memory is used for this page.
  }
  return id;
}

/** The session of this tab, created on the first request. Never read while rendering. */
export function huidigeSessie(): string {
  try {
    const opgeslagen = globalThis.sessionStorage?.getItem(SESSIE_SLEUTEL);
    if (opgeslagen) return opgeslagen;
  } catch {
    // Blocked storage: fall back to the id in memory.
  }
  return bewaarSessie(sessieInGeheugen ?? crypto.randomUUID());
}

/** "Opnieuw beginnen": a new session, so the history is back as delivered. */
export const nieuweSessie = (): string => bewaarSessie(crypto.randomUUID());

async function leesJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return undefined;
  }
}

// One request to the API: the language and scenario headers, a time limit, and the same errors
// for every form of answer.
async function stuur(
  method: 'GET' | 'POST',
  pad: string,
  accept?: string,
  body?: unknown,
  timeoutMs = TIMEOUT_MS
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${API_BASIS}${pad}`, {
      method,
      headers: {
        'Accept-Language': 'nl',
        'X-LVG-Scenario': gekozenScenario(),
        'X-LVG-Sessie': huidigeSessie(),
        ...(accept ? { Accept: accept } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw controller.signal.aborted
      ? new ApiError({ status: 504, title: 'Geen antwoord', burgerActie: LATER_OPNIEUW })
      : new ApiError({ status: 0, title: 'Geen verbinding', burgerActie: VERBINDING });
  } finally {
    clearTimeout(timer);
  }
}

// A refused request as an ApiError, with the API's own advice when it sent a problem.
async function fout(response: Response): Promise<ApiError> {
  const probleem = Probleem.safeParse(await leesJson(response));
  return new ApiError(
    probleem.success
      ? probleem.data
      : { status: response.status, title: 'Er ging iets mis', burgerActie: LATER_OPNIEUW }
  );
}

async function verzoek<T>(
  method: 'GET' | 'POST',
  pad: string,
  schema: z.ZodType<T>,
  body?: unknown,
  timeoutMs?: number
): Promise<T> {
  const response = await stuur(method, pad, undefined, body, timeoutMs);
  if (!response.ok) throw await fout(response);
  const parsed = schema.safeParse(await leesJson(response));
  if (!parsed.success) {
    throw new ApiError({
      status: response.status,
      title: 'Onverwacht antwoord',
      burgerActie: LATER_OPNIEUW,
    });
  }
  return parsed.data;
}

/** A file the API offers as CSV (the consent overview), as a Blob to save. */
export async function apiGetCsv(pad: string): Promise<Blob> {
  const response = await stuur('GET', pad, 'text/csv');
  if (!response.ok) throw await fout(response);
  return response.blob();
}

export const apiGet = <T>(pad: string, schema: z.ZodType<T>): Promise<T> =>
  verzoek('GET', pad, schema);

/** A POST; `timeoutMs` overrides the usual 15 seconds for a request the API needs longer for. */
export const apiPost = <T>(
  pad: string,
  body: unknown,
  schema: z.ZodType<T>,
  timeoutMs?: number
): Promise<T> => verzoek('POST', pad, schema, body, timeoutMs);
