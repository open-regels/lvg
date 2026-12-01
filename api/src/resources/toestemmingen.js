// Consents (DvTP pattern C, mocked): giving one (POST /woningen/{id}/toestemmingen), the overview
// (GET /toestemmingen, as JSON or CSV), one consent (GET /toestemmingen/{kenmerk}) and
// withdrawing it (POST /toestemmingen/{kenmerk}/intrekking). No data leaves the API.
//
// A citizen's consents are the mock history (from the source layer, dated from today) plus the
// consents given in this instance. Both are records of the same shape; the API derives
// everything a page shows from a record and today: the status, its date, the log, what the
// company fetched, and which actions are allowed. New consents and withdrawals live in memory
// only, for today and the previous day, and are gone when the process restarts (open question 13).
import { csv, json, ProblemError } from '../core/http.js';
import {
  AL_INGETROKKEN,
  DATUM_LABELS,
  LOG_TEKSTEN,
  opgehaaldUitleg,
  privacyContact,
  STATUS_TEKSTEN,
} from '../mock/teksten.js';
import * as registers from '../sources/registers.js';
import { DOEL, GEGEVENSSETS, TERMIJNEN } from './aannemers.js';
import {
  momentOp,
  nu,
  plusDagen,
  scenarioOf,
  sessieOf,
  vandaag,
  woningHref,
  woningMetDak,
  woningVerwijzing,
} from './shared.js';

const OVERZICHT_HREF = '/api/v1/toestemmingen';

// Consents given in this instance, by kenmerk: { ruimte, datum, record }. A ruimte is the
// sandbox of one browser tab in one scenario (Task 30a), so visitors never see each other's.
const store = new Map();
const volgnummers = new Map();
// Withdrawals of history consents, by ruimte and kenmerk: { datum, ingetrokkenOp }.
const intrekkingen = new Map();

// At most this many given consents, and as many withdrawals, per instance; the oldest goes.
export const MAX_BEWAARD = 1000;

function begrens(map) {
  for (const sleutel of map.keys()) {
    if (map.size <= MAX_BEWAARD) return;
    map.delete(sleutel);
  }
}

const ruimteVan = (request) => `${sessieOf(request)}|${scenarioOf(request)}`;

// Drops what is older than the previous day, so memory stays small.
function ruimOp() {
  const vandaagDatum = vandaag();
  const bewaren = new Set([vandaagDatum, plusDagen(vandaagDatum, -1)]);
  for (const [kenmerk, entry] of store) if (!bewaren.has(entry.datum)) store.delete(kenmerk);
  for (const datum of volgnummers.keys()) if (!bewaren.has(datum)) volgnummers.delete(datum);
  for (const [sleutel, entry] of intrekkingen) {
    if (!bewaren.has(entry.datum)) intrekkingen.delete(sleutel);
  }
}

export function resetToestemmingenForTests() {
  store.clear();
  volgnummers.clear();
  intrekkingen.clear();
}

const ongeldig = (title, burgerActie) => new ProblemError(400, title, undefined, burgerActie);

const onleesbaar = () => ongeldig('Aanvraag niet leesbaar', 'Ga terug en probeer het opnieuw.');

const nietGevonden = () =>
  new ProblemError(
    404,
    'Toestemming niet gevonden',
    'Deze toestemming bestaat niet (meer).',
    'Ga naar Beheer gegevens.'
  );

const isGewoonObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Only a JSON object is a request: null, an array or a bare value is not.
function leesAanvraag(body) {
  let aanvraag = body;
  if (typeof body === 'string') {
    try {
      aanvraag = JSON.parse(body);
    } catch {
      throw onleesbaar();
    }
  }
  if (!isGewoonObject(aanvraag)) throw onleesbaar();
  return aanvraag;
}

// TS-YYYY-MMDD-NNNN, numbered per day.
function nieuwKenmerk(datum) {
  const nummer = (volgnummers.get(datum) ?? 0) + 1;
  volgnummers.set(datum, nummer);
  const [jaar, maand, dag] = datum.split('-');
  return `TS-${jaar}-${maand}${dag}-${String(nummer).padStart(4, '0')}`;
}

const datumVan = (moment) => moment.slice(0, 10);
const opMoment = (a, b) => Date.parse(b) - Date.parse(a);
const langeDatum = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * The status, in the spec's order: withdrawn, then expired (the end date has passed), then
 * fetched (the log has a fetch), otherwise active.
 */
export function statusVan(record, vandaagDatum) {
  if (record.ingetrokkenOp) return 'ingetrokken';
  if (record.geldigTot < vandaagDatum) return 'verlopen';
  if (record.opgehaald.length > 0) return 'opgehaald';
  return 'actief';
}

function datumBijStatus(record, status) {
  const waarde = status === 'ingetrokken' ? datumVan(record.ingetrokkenOp) : record.geldigTot;
  return { label: DATUM_LABELS[status], waarde };
}

// What happened, newest first (FR-31). An expiry is logged at the end of its last valid day,
// unless the consent was withdrawn before that.
function logboekVan(record, naam, vandaagDatum) {
  const regels = [
    { moment: record.gegevenOp, tekst: LOG_TEKSTEN.gegeven },
    ...record.opgehaald.map((moment) => ({ moment, tekst: LOG_TEKSTEN.opgehaald(naam) })),
  ];
  const verlopen = record.geldigTot < vandaagDatum;
  const eerderIngetrokken =
    record.ingetrokkenOp && datumVan(record.ingetrokkenOp) <= record.geldigTot;
  if (verlopen && !eerderIngetrokken) {
    regels.push({ moment: momentOp(record.geldigTot, '23:59'), tekst: LOG_TEKSTEN.verlopen });
  }
  if (record.ingetrokkenOp) {
    regels.push({ moment: record.ingetrokkenOp, tekst: LOG_TEKSTEN.ingetrokken });
  }
  return regels.sort((a, b) => opMoment(a.moment, b.moment));
}

async function naamVan(aannemerId) {
  const aannemer = await registers.getAannemer(aannemerId);
  return aannemer?.naam ?? aannemerId;
}

async function verwijzing(scenario, woningId) {
  return woningVerwijzing(scenario, await registers.getWoning(scenario, woningId));
}

/** The consent as GET /toestemmingen/{kenmerk} gives it. */
async function toestemmingVan(record, scenario) {
  const vandaagDatum = vandaag();
  const status = statusVan(record, vandaagDatum);
  const naam = await naamVan(record.aannemerId);
  const laatsteOphaling = record.opgehaald.toSorted(opMoment)[0];
  const magIntrekken = status === 'actief' || status === 'opgehaald';
  return {
    kenmerk: record.kenmerk,
    woning: await verwijzing(scenario, record.woningId),
    gedeeldMet: naam,
    doel: DOEL,
    gegevenssets: GEGEVENSSETS.filter((set) => record.gegevenssets.includes(set.id)).map(
      (set) => set.naam
    ),
    geldigTot: record.geldigTot,
    termijnDagen: record.termijnDagen,
    status,
    statusTekst: STATUS_TEKSTEN[status],
    datum: datumBijStatus(record, status),
    gegevenOp: record.gegevenOp,
    ...(record.ingetrokkenOp ? { ingetrokkenOp: record.ingetrokkenOp } : {}),
    logboek: logboekVan(record, naam, vandaagDatum),
    ...(laatsteOphaling
      ? {
          opgehaaldeGegevens: {
            opgehaaldOp: laatsteOphaling,
            uitleg: opgehaaldUitleg(
              naam,
              langeDatum.format(new Date(`${datumVan(laatsteOphaling)}T00:00:00Z`))
            ),
            contact: privacyContact(naam),
          },
        }
      : {}),
    acties: [
      {
        type: 'terug-naar-woning',
        href: woningHref(record.woningId),
        tekst: 'Terug naar uw woning',
      },
      { type: 'beheer-gegevens', href: OVERZICHT_HREF, tekst: 'Beheer gegevens' },
      ...(magIntrekken
        ? [
            {
              type: 'trek-in',
              href: `${OVERZICHT_HREF}/${record.kenmerk}/intrekking`,
              tekst: 'Trek toestemming in',
            },
          ]
        : []),
    ],
  };
}

// The history, with this instance's withdrawals applied, plus the consents given here.
async function recordsVan(scenario, ruimte) {
  const historie = await registers.getToestemmingHistorie(scenario, vandaag());
  const eerder = historie.map((record) => {
    const intrekking = intrekkingen.get(`${ruimte}|${record.kenmerk}`);
    return intrekking ? { ...record, ingetrokkenOp: intrekking.ingetrokkenOp } : record;
  });
  const hier = [...store.values()]
    .filter((entry) => entry.ruimte === ruimte)
    .map((entry) => entry.record);
  return [...eerder, ...hier];
}

async function zoek(scenario, ruimte, kenmerk) {
  const record = (await recordsVan(scenario, ruimte)).find((r) => r.kenmerk === kenmerk);
  // A consent of another simulated citizen, or of another session, is treated as unknown.
  if (!record) throw nietGevonden();
  return record;
}

export async function createToestemming(request) {
  ruimOp();
  const scenario = scenarioOf(request);
  const { woningId } = request.params;
  await woningMetDak(scenario, woningId);
  const aanvraag = leesAanvraag(request.body);

  const aannemers = await registers.getAannemers(scenario, woningId);
  const aannemer = aannemers.find((a) => a.id === aanvraag.aannemerId);
  if (!aannemer) throw ongeldig('Geen aannemer gekozen', 'Kies een aannemer.');

  const gekozen = Array.isArray(aanvraag.gegevenssets) ? aanvraag.gegevenssets : [];
  if (gekozen.some((id) => !GEGEVENSSETS.some((set) => set.id === id))) {
    throw ongeldig('Onbekende gegevens', 'Ga terug en kies opnieuw welke gegevens u deelt.');
  }
  if (GEGEVENSSETS.some((set) => set.verplicht && !gekozen.includes(set.id))) {
    throw ongeldig(
      'Verplichte gegevens ontbreken',
      'De verplichte gegevens worden altijd gedeeld. Ga terug en probeer het opnieuw.'
    );
  }
  if (!TERMIJNEN.includes(aanvraag.termijnDagen)) {
    throw ongeldig(
      'Termijn niet beschikbaar',
      'Kies hoe lang het bedrijf de gegevens mag ophalen.'
    );
  }

  const datum = vandaag();
  const record = {
    kenmerk: nieuwKenmerk(datum),
    woningId,
    aannemerId: aannemer.id,
    gegevenOp: nu(),
    geldigTot: plusDagen(datum, aanvraag.termijnDagen),
    termijnDagen: aanvraag.termijnDagen,
    gegevenssets: GEGEVENSSETS.filter((set) => gekozen.includes(set.id)).map((set) => set.id),
    opgehaald: [],
  };
  store.set(record.kenmerk, { ruimte: ruimteVan(request), datum, record });
  begrens(store);

  return json(201, await toestemmingVan(record, scenario), {
    Location: `${OVERZICHT_HREF}/${record.kenmerk}`,
  });
}

export async function getToestemming(request) {
  ruimOp();
  const scenario = scenarioOf(request);
  const record = await zoek(scenario, ruimteVan(request), request.params.kenmerk);
  return json(200, await toestemmingVan(record, scenario));
}

/** A CSV field, quoted when it holds the separator, a quote or a line break. */
export const csvVeld = (waarde) =>
  /[;"\r\n]/.test(waarde) ? `"${waarde.replaceAll('"', '""')}"` : waarde;

const CSV_KOP = [
  'Kenmerk',
  'Bedrijf',
  'Doel',
  'Woning',
  'Status',
  'Gegeven op',
  'Geldig tot',
  'Ingetrokken op',
];

export async function listToestemmingen(request) {
  ruimOp();
  const scenario = scenarioOf(request);
  const records = (await recordsVan(scenario, ruimteVan(request))).sort((a, b) =>
    opMoment(a.gegevenOp, b.gegevenOp)
  );
  const vandaagDatum = vandaag();

  const lijst = await Promise.all(
    records.map(async (record) => {
      const status = statusVan(record, vandaagDatum);
      return {
        record,
        item: {
          kenmerk: record.kenmerk,
          woning: await verwijzing(scenario, record.woningId),
          gedeeldMet: await naamVan(record.aannemerId),
          doel: DOEL,
          aantalGegevenssets: record.gegevenssets.length,
          status,
          statusTekst: STATUS_TEKSTEN[status],
          datum: datumBijStatus(record, status),
        },
      };
    })
  );

  if (request.vorm === 'text/csv') {
    const regels = lijst.map(({ record, item }) =>
      [
        item.kenmerk,
        item.gedeeldMet,
        item.doel,
        item.woning.adres,
        item.statusTekst,
        datumVan(record.gegevenOp),
        record.geldigTot,
        record.ingetrokkenOp ? datumVan(record.ingetrokkenOp) : '',
      ]
        .map(csvVeld)
        .join(';')
    );
    return csv(
      200,
      [CSV_KOP.join(';'), ...regels].map((regel) => `${regel}\r\n`).join(''),
      'toestemmingen.csv'
    );
  }

  return json(200, {
    toestemmingen: lijst.map(({ item }) => item),
    acties:
      lijst.length > 0
        ? [{ type: 'download-overzicht', href: OVERZICHT_HREF, tekst: 'Download overzicht (CSV)' }]
        : [],
  });
}

export async function createIntrekking(request) {
  ruimOp();
  const scenario = scenarioOf(request);
  const { kenmerk } = request.params;
  const ruimte = ruimteVan(request);
  const record = await zoek(scenario, ruimte, kenmerk);
  const status = statusVan(record, vandaag());
  if (status === 'ingetrokken' || status === 'verlopen') {
    throw new ProblemError(409, 'Toestemming niet in te trekken', undefined, AL_INGETROKKEN);
  }

  const ingetrokkenOp = nu();
  const eigen = store.get(kenmerk);
  if (eigen?.ruimte === ruimte) {
    eigen.record = { ...eigen.record, ingetrokkenOp };
  } else {
    intrekkingen.set(`${ruimte}|${kenmerk}`, { datum: vandaag(), ingetrokkenOp });
    begrens(intrekkingen);
  }

  return json(201, await toestemmingVan({ ...record, ingetrokkenOp }, scenario), {
    Location: `${OVERZICHT_HREF}/${kenmerk}`,
  });
}
