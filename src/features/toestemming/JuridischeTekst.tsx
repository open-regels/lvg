// "Lees de volledige juridische tekst": a link-style button that opens the full text below it,
// as in wireframe 2b. A button, because it shows content on this page and navigates nowhere.
import { LuxParagraph } from '@lux-design-system/components-react';
import { useId, useState } from 'react';

import styles from './JuridischeTekst.module.scss';

type Props = { label: string; alineas: string[] };

export function JuridischeTekst({ label, alineas }: Props) {
  const [open, setOpen] = useState(false);
  const paneel = useId();
  return (
    <div className={styles.juridisch}>
      <button
        type="button"
        className={styles.knop}
        aria-expanded={open}
        aria-controls={paneel}
        onClick={() => setOpen((huidig) => !huidig)}
      >
        {label}
      </button>
      <div id={paneel} hidden={!open} className={styles.tekst}>
        {alineas.map((alinea) => (
          <LuxParagraph key={alinea}>{alinea}</LuxParagraph>
        ))}
      </div>
    </div>
  );
}
