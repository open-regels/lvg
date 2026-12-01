// "Download overzicht (CSV)": fetches the file through the call the page passes in, offers it as
// a download through a temporary blob: link, and revokes the link at once, so nothing is kept.
// A failure shows the API's advice in an error box that takes focus.
import { LuxButton, LuxParagraph } from '@lux-design-system/components-react';
import { useEffect, useRef, useState } from 'react';

import { Download } from '../../components/icons';
import { Melding } from '../../components/Melding';
import styles from './DownloadKnop.module.scss';

type Props = { tekst: string; bestandsnaam: string; haal: () => Promise<Blob> };

const LATER_OPNIEUW = 'Probeer het later opnieuw.';

// The API client's errors carry what the citizen can do; anything else gets the general advice.
const burgerActieVan = (fout: unknown) =>
  typeof fout === 'object' &&
  fout !== null &&
  'burgerActie' in fout &&
  typeof fout.burgerActie === 'string' &&
  fout.burgerActie
    ? fout.burgerActie
    : LATER_OPNIEUW;

export function DownloadKnop({ tekst, bestandsnaam, haal }: Props) {
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const foutRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (fout) foutRef.current?.focus();
  }, [fout]);

  const download = async () => {
    setFout(null);
    setBezig(true);
    try {
      const bestand = await haal();
      const url = URL.createObjectURL(bestand);
      const link = document.createElement('a');
      link.href = url;
      link.download = bestandsnaam;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setFout(burgerActieVan(error));
    } finally {
      setBezig(false);
    }
  };

  return (
    <div className={styles.download}>
      <LuxButton
        type="button"
        appearance="secondary-action-button"
        className={styles.knop}
        disabled={bezig}
        icon={<Download />}
        iconPosition="start"
        onClick={() => void download()}
      >
        {tekst}
      </LuxButton>
      {fout && (
        <div ref={foutRef} tabIndex={-1} className={styles.fout}>
          <Melding type="error">
            <LuxParagraph>{fout}</LuxParagraph>
          </Melding>
        </div>
      )}
    </div>
  );
}
