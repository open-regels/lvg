// The data sets a consent covers, one compact block each, in the API's order, after wireframe
// 2b: the name and its source on one line, a tag or the checkbox on the right, the elements as
// chips. A required set is fixed (its id is always sent, as a hidden field); an optional one has
// a checkbox "Delen" (spec: a checkbox, not the wireframe's switch) and is shaded when on.
// Which sets are required and which are on by default is the API's decision.
//
// The checkbox is LUX's own input with a LUX label, not LuxFormFieldCheckbox: that component
// puts `name` on its wrapper instead of the input (so the form would not send the set), and
// leaves a label that is not plain text unconnected to the box (plan Task 25).
import { LuxCheckbox } from '@lux-design-system/components-react';

import type { Gegevensset } from '../../api/schemas';
import styles from './Gegevenssets.module.scss';

type Props = {
  sets: Gegevensset[];
  gekozen: ReadonlySet<string>;
  onKies: (id: string, delen: boolean) => void;
};

export function Gegevenssets({ sets, gekozen, onKies }: Props) {
  return (
    <div className={styles.sets}>
      {sets.map((set) => {
        const aan = set.verplicht || gekozen.has(set.id);
        const klasse = set.verplicht ? styles.vastSet : aan ? styles.aan : styles.uit;
        return (
          <section
            key={set.id}
            aria-labelledby={`set-${set.id}`}
            className={`${styles.set} ${klasse}`}
          >
            <div className={styles.kopregel}>
              <h3 id={`set-${set.id}`} className={styles.naam}>
                {set.naam}
              </h3>
              <span className={styles.bron}>{`· bron: ${set.bron}`}</span>
              {set.verplicht ? (
                <>
                  <input type="hidden" name="gegevenssets" value={set.id} />
                  <span className={styles.vast}>Verplicht — staat vast</span>
                </>
              ) : (
                <span className={styles.delen}>
                  <LuxCheckbox
                    id={`delen-${set.id}`}
                    name="gegevenssets"
                    value={set.id}
                    checked={gekozen.has(set.id)}
                    onChange={(event) => onKies(set.id, event.target.checked)}
                  />
                  <label
                    htmlFor={`delen-${set.id}`}
                    className="utrecht-form-label utrecht-form-label--checkbox"
                  >
                    {/* "Delen" on screen; the set's name too for a screen reader, which then
                        hears the checkboxes apart. */}
                    Delen <span className={styles.verborgen}>{set.naam}</span>
                  </label>
                </span>
              )}
            </div>
            <ul className={styles.elementen}>
              {set.elementen.map((element) => (
                <li key={element} className={styles.chip}>
                  {element}
                </li>
              ))}
            </ul>
            {!set.verplicht && (
              <p className={styles.optioneel}>Optioneel — u kiest zelf of u dit deelt.</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
