// How long the company may fetch the data (wireframe 2b): the chosen duration as one line, and a
// link-style button "Aanpassen" that opens the choices. The group is named by the step's heading
// (`kopId`), so no legend is shown. Closed, it stays in the form (`hidden`), so the duration is
// always sent. The API says which duration is the default and computes the end dates.
//
// The options are LUX's `LuxFormFieldRadioOption` in LUX's radio-group markup, not
// `LuxFormFieldRadioGroup`: that component always renders its own legend and names the group by
// it, where the spec names the group by the step's heading (plan Task 28).
import { LuxFormFieldRadioOption } from '@lux-design-system/components-react';
import { useId } from 'react';

import type { Termijn } from '../../api/schemas';
import { formatDatum } from '../../lib/format';
import styles from './TermijnKeuze.module.scss';

type Props = {
  termijnen: Termijn[];
  gekozen: string;
  onKies: (dagen: string) => void;
  open: boolean;
  onOpen: (open: boolean) => void;
  /** The id of the step heading that names the group. */
  kopId: string;
};

export function TermijnKeuze({ termijnen, gekozen, onKies, open, onOpen, kopId }: Props) {
  const paneel = useId();
  const huidig = termijnen.find((termijn) => String(termijn.dagen) === gekozen);

  return (
    <div className={styles.termijn}>
      <p className={styles.regel}>
        {huidig && (
          // One flex item, so the line's parts stay together; Aanpassen is the second item.
          <span>
            <strong>{`${huidig.dagen} dagen`}</strong>
            {huidig.standaard && ' (standaard)'}
            {` · verloopt op ${formatDatum(huidig.verlooptOp)}`}
          </span>
        )}
        <button
          type="button"
          className={styles.aanpassen}
          aria-expanded={open}
          aria-controls={paneel}
          onClick={() => onOpen(!open)}
        >
          Aanpassen
        </button>
      </p>
      <div id={paneel} hidden={!open}>
        <fieldset
          role="radiogroup"
          aria-labelledby={kopId}
          className={`lux-radio-group lux-radio-group__fieldset ${styles.groep}`}
        >
          <div className="lux-radio-group__options">
            {termijnen.map((termijn) => (
              <LuxFormFieldRadioOption
                key={termijn.dagen}
                name="termijnDagen"
                value={String(termijn.dagen)}
                label={`${termijn.dagen} dagen`}
                description={`verloopt op ${formatDatum(termijn.verlooptOp)}`}
                checked={gekozen === String(termijn.dagen)}
                onChange={() => onKies(String(termijn.dagen))}
              />
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
