// The log of a consent (FR-31), in the API's order (newest first): the moment in bold, then
// what happened, with a thin line on the left as in wireframe 1b.
import type { Logregel } from '../../api/schemas';
import { formatDatumTijd } from '../../lib/format';
import styles from './Logboek.module.scss';

export function Logboek({ regels }: { regels: Logregel[] }) {
  return (
    <ol className={styles.logboek}>
      {regels.map((regel) => (
        <li key={`${regel.moment}-${regel.tekst}`}>
          <strong>{formatDatumTijd(regel.moment)}</strong>
          {` — ${regel.tekst}`}
        </li>
      ))}
    </ol>
  );
}
