// The citizen's consents as a list of full-width links, newest first as the API sends them
// (spec, 10a). Each row: the company, a line with purpose, property and number of data sets,
// the status tag and the date that goes with it. From 768 px a row is a grid; below, it stacks.
import { Link } from 'react-router';

import type { ToestemmingInLijst } from '../../api/schemas';
import { ChevronRechts } from '../../components/icons';
import { StatusLabel } from '../../components/StatusLabel';
import { formatDatum } from '../../lib/format';
import styles from './ToestemmingenLijst.module.scss';

type Rij = ToestemmingInLijst & { naar: string };

// The API sends the count; the page only chooses the word.
const sets = (aantal: number) => `${aantal} ${aantal === 1 ? 'gegevensset' : 'gegevenssets'}`;

export function ToestemmingenLijst({ toestemmingen }: { toestemmingen: Rij[] }) {
  return (
    <ul className={styles.lijst}>
      {toestemmingen.map((t) => (
        <li key={t.kenmerk}>
          <Link to={t.naar} className={styles.rij}>
            <span className={styles.wie}>
              <span className={styles.naam}>{t.gedeeldMet}</span>
              <span className={styles.regel}>
                {`${t.doel} · ${t.woning.adresKort} · ${sets(t.aantalGegevenssets)}`}
              </span>
            </span>
            <span className={styles.status}>
              <StatusLabel status={t.status} tekst={t.statusTekst} />
            </span>
            <span className={styles.datum}>
              {`${t.datum.label} ${formatDatum(t.datum.waarde)}`}
            </span>
            <ChevronRechts className={styles.pijl} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
