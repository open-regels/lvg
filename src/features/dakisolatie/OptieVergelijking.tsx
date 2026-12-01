// All options side by side: a table from 768 px, a list of small cards below it, one compact
// data list each with the recommended card bordered and tagged. Both are
// rendered; CSS hides one with display: none, so a screen reader meets only the other. Every
// figure is the API's; this only formats.
import type { Isolatieoptie } from '../../api/schemas';
import { DataList } from '../../components/DataList';
import { Tabel } from '../../components/Tabel';
import { formatEuro, formatGetal, formatRWaarde } from '../../lib/format';
import styles from './OptieVergelijking.module.scss';

/** "R 8,0", and "(aanbevolen)" after it for the option the API recommends. */
export const optieKop = (optie: Isolatieoptie) =>
  `R ${formatRWaarde(optie.doelRWaarde)}${optie.aanbevolen ? ' (aanbevolen)' : ''}`;

/** The six values of an option, labelled as in the table's columns. */
export const optieWaarden = (optie: Isolatieoptie) => [
  { label: 'Extra isolatie', waarde: `${formatGetal(optie.extraDikteMm)} mm` },
  { label: 'Kosten', waarde: formatEuro(optie.kostenEur) },
  { label: 'Subsidie', waarde: formatEuro(optie.subsidieEur) },
  { label: 'Kosten na subsidie', waarde: formatEuro(optie.nettoKostenEur) },
  { label: 'Besparing per jaar', waarde: formatEuro(optie.besparingPerJaarEur) },
  {
    label: 'Terugverdientijd',
    // No payback time when the option saves nothing (API 1.5.0; owner, 1 December 2026).
    waarde:
      optie.terugverdientijdJaar === null
        ? 'Geen besparing'
        : `${formatGetal(optie.terugverdientijdJaar)} jaar`,
  },
];

// The first column holds the targets; the spec names no header for it (owner to confirm).
const KOLOMMEN = [
  'Isoleren tot',
  'Extra isolatie',
  'Kosten',
  'Subsidie',
  'Kosten na subsidie',
  'Besparing per jaar',
  'Terugverdientijd',
];

export function OptieVergelijking({ opties }: { opties: Isolatieoptie[] }) {
  return (
    <>
      <div className={styles.tabel}>
        <Tabel
          caption="Vergelijking van isolatie-opties voor uw dak"
          // "Alle mogelijkheden" names the table on screen; the caption stays for a screen reader.
          verborgenBijschrift
          getallen
          kolommen={KOLOMMEN}
          rijen={opties.map((optie) => ({
            sleutel: String(optie.doelRWaarde),
            kop: optieKop(optie),
            // The recommended row is bold; its header cell says so in words, not only in weight.
            cellen: optieWaarden(optie).map(({ label, waarde }) =>
              optie.aanbevolen ? <strong key={label}>{waarde}</strong> : waarde
            ),
          }))}
        />
      </div>
      <ul className={styles.lijst}>
        {opties.map((optie) => (
          <li
            key={optie.doelRWaarde}
            className={optie.aanbevolen ? `${styles.optie} ${styles.aanbevolen}` : styles.optie}
          >
            <div className={styles.kopregel}>
              {/* The heading says "(aanbevolen)" to a screen reader; the tag shows it on screen,
                  so the recommendation never rests on the border alone. */}
              <h4 className={styles.kop}>
                {`R ${formatRWaarde(optie.doelRWaarde)}`}
                {optie.aanbevolen && (
                  <>
                    {' '}
                    <span className={styles.verborgen}>(aanbevolen)</span>
                  </>
                )}
              </h4>
              {optie.aanbevolen && (
                <span className={styles.tag} aria-hidden="true">
                  Aanbevolen
                </span>
              )}
            </div>
            <DataList compact items={optieWaarden(optie)} />
          </li>
        ))}
      </ul>
    </>
  );
}
