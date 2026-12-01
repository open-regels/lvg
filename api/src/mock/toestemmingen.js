// The mock consent history (spec, "Mock data and scenarios", Part 4): four consents per
// citizen, dated back from the API's clock (D is today), so their four statuses hold on any
// day. Kenmerken use the numbers 9001 to 9004, so they never collide with the day counter of
// new consents. The source layer (`sources/registers.js`) is the only importer.
import { momentOp, plusDagen } from '../core/tijd.js';

const TWEE_SETS = ['woning-en-dak', 'huidige-isolatie'];
const DRIE_SETS = [...TWEE_SETS, 'energiegegevens'];

// Days are relative to today; the property differs per scenario.
const GESCHIEDENIS = [
  {
    nummer: 9004,
    aannemerId: 'a-4e07', // EcoTherm Isolatie
    woning: { 'een-woning': 'w-7f3a', 'drie-woningen': 'w-7f3a' },
    gegeven: { dag: -2, tijd: '09:12' },
    termijnDagen: 14,
    gegevenssets: TWEE_SETS,
    opgehaald: [],
  },
  {
    nummer: 9003,
    aannemerId: 'a-91d2', // IsolatieGroep Rotterdam
    woning: { 'een-woning': 'w-7f3a', 'drie-woningen': 'w-7f3a' },
    gegeven: { dag: -5, tijd: '10:12' },
    termijnDagen: 14,
    gegevenssets: DRIE_SETS,
    opgehaald: [{ dag: -5, tijd: '10:14' }],
  },
  {
    nummer: 9002,
    aannemerId: 'a-17fa', // WarmteWerken
    woning: { 'een-woning': 'w-7f3a', 'drie-woningen': 'w-2c91' },
    gegeven: { dag: -40, tijd: '15:30' },
    termijnDagen: 30,
    gegevenssets: DRIE_SETS,
    opgehaald: [{ dag: -39, tijd: '09:30' }],
  },
  {
    nummer: 9001,
    aannemerId: 'a-c3b8', // DakTotaal B.V.
    woning: { 'een-woning': 'w-7f3a', 'drie-woningen': 'w-b04e' },
    gegeven: { dag: -25, tijd: '11:05' },
    termijnDagen: 30,
    gegevenssets: TWEE_SETS,
    opgehaald: [],
    ingetrokken: { dag: -20, tijd: '08:40' },
  },
];

/**
 * The history of one simulated citizen on a given day, as consent records: kenmerk, property,
 * contractor, when given, how long, which sets, when fetched and, if so, when withdrawn.
 *
 * @param {string} scenario
 * @param {string} vandaag YYYY-MM-DD
 */
export function historie(scenario, vandaag) {
  return GESCHIEDENIS.filter((item) => item.woning[scenario]).map((item) => {
    const op = ({ dag, tijd }) => momentOp(plusDagen(vandaag, dag), tijd);
    const datum = plusDagen(vandaag, item.gegeven.dag);
    const [jaar, maand, dag] = datum.split('-');
    return {
      kenmerk: `TS-${jaar}-${maand}${dag}-${item.nummer}`,
      woningId: item.woning[scenario],
      aannemerId: item.aannemerId,
      gegevenOp: op(item.gegeven),
      geldigTot: plusDagen(datum, item.termijnDagen),
      termijnDagen: item.termijnDagen,
      gegevenssets: [...item.gegevenssets],
      opgehaald: item.opgehaald.map(op),
      ...(item.ingetrokken ? { ingetrokkenOp: op(item.ingetrokken) } : {}),
    };
  });
}
