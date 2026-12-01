// Label and value pairs: side by side on desktop, the label above the value on mobile. An info
// button sits at the end of its row, or with `infoNaWaarde` directly after the value. The
// `compact` variant keeps label and value on one line at every width (label left, value
// right-aligned), for small cards. A row whose value the API did not send is left out.
import type { ReactNode } from 'react';

import styles from './DataList.module.scss';

export type DataItem = { label: string; waarde: ReactNode; info?: ReactNode };

type Props = { items: DataItem[]; infoNaWaarde?: boolean; compact?: boolean };

export function DataList({ items, infoNaWaarde = false, compact = false }: Props) {
  return (
    <dl className={compact ? `${styles.lijst} ${styles.compact}` : styles.lijst}>
      {items
        .filter((item) => item.waarde !== undefined && item.waarde !== null && item.waarde !== '')
        .map((item, index) => (
          <div key={`${index}-${item.label}`} className={styles.rij}>
            <dt className={styles.label}>{item.label}</dt>
            <dd className={infoNaWaarde ? `${styles.waarde} ${styles.naWaarde}` : styles.waarde}>
              <span>{item.waarde}</span>
              {item.info}
            </dd>
          </div>
        ))}
    </dl>
  );
}
