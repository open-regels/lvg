// "Al opgehaalde gegevens verwijderen?": after the company fetched data, what the citizen can do
// under the AVG, and whom to ask (spec, 10d; FR-24, FR-25). A light yellow box without a warning
// icon: it is information, not a warning. The text and the contact are the API's.
import { LuxParagraph } from '@lux-design-system/components-react';
import { useId } from 'react';

import type { OpgehaaldeGegevens } from '../../api/schemas';
import { DataList } from '../../components/DataList';
import { Koppeling } from '../../components/Koppeling';
import styles from './AvgKader.module.scss';

export function AvgKader({ gegevens }: { gegevens: OpgehaaldeGegevens }) {
  const kop = useId();
  const { contact } = gegevens;
  return (
    <section aria-labelledby={kop} className={styles.kader}>
      <h2 id={kop} className={styles.kop}>
        Al opgehaalde gegevens verwijderen?
      </h2>
      <LuxParagraph>{gegevens.uitleg}</LuxParagraph>
      <div className={styles.contact}>
        <DataList
          items={[
            { label: 'Contact', waarde: contact.naam },
            {
              label: 'E-mail',
              waarde: (
                <Koppeling doel={{ href: `mailto:${contact.email}` }}>{contact.email}</Koppeling>
              ),
            },
          ]}
        />
      </div>
    </section>
  );
}
