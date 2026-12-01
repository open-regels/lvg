// How long the company may fetch the data: one option per duration the API offers, each with
// the date it ends. The API says which one is the default and computes the dates.
import { LuxFormFieldRadioGroup } from '@lux-design-system/components-react';

import type { Termijn } from '../../api/schemas';
import { formatDatum } from '../../lib/format';
import styles from './Termijnen.module.scss';

type Props = { termijnen: Termijn[]; gekozen: string; onKies: (dagen: string) => void };

export function Termijnen({ termijnen, gekozen, onKies }: Props) {
  return (
    <div className={styles.termijnen}>
      <LuxFormFieldRadioGroup
        name="termijnDagen"
        label="Termijn"
        options={termijnen.map((termijn) => ({
          value: String(termijn.dagen),
          label: `${termijn.dagen} dagen`,
          description: `verloopt op ${formatDatum(termijn.verlooptOp)}`,
        }))}
        value={gekozen}
        onChange={onKies}
      />
    </div>
  );
}
