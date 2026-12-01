// 10a. Beheer gegevens (spec, section 10; wireframe 1a): all of the citizen's consents to
// companies, across properties, newest first as the API sends them, and a CSV download of the
// overview when the API offers it. The page derives no status and compares no dates.
import { LuxParagraph } from '@lux-design-system/components-react';
import { useLoaderData } from 'react-router';

import type { ToestemmingenOverzicht } from '../api/schemas';
import { haalToestemmingenCsv } from '../api/wonen';
import { ContentCard } from '../components/ContentCard';
import { PageTitle } from '../components/PageTitle';
import { DownloadKnop } from '../features/beheer/DownloadKnop';
import { ToestemmingenLijst } from '../features/beheer/ToestemmingenLijst';
import styles from './BeheerGegevensPage.module.scss';
import { KRUIMELPAD_LABEL, kruimelsBeheer, toestemmingPad, WONEN_PAD } from './paginaKader';

const TITEL = 'Beheer gegevens';

type Props = { haalCsv?: () => Promise<Blob> };

export function BeheerGegevensPage({ haalCsv = haalToestemmingenCsv }: Props) {
  const { toestemmingen, acties } = useLoaderData<ToestemmingenOverzicht>();
  const download = acties.find((actie) => actie.type === 'download-overzicht');

  return (
    <>
      <PageTitle
        titel={TITEL}
        kruimelpad={{ label: KRUIMELPAD_LABEL, items: kruimelsBeheer() }}
        terug={{ tekst: 'Wonen', naar: WONEN_PAD }}
      />
      <ContentCard titel="Toestemmingen aan bedrijven" className={styles.kaart}>
        <LuxParagraph>
          Hier ziet u aan welke bedrijven u toestemming hebt gegeven om gegevens over uw woning op
          te halen. De nieuwste staat bovenaan.
        </LuxParagraph>
        {toestemmingen.length > 0 ? (
          <ToestemmingenLijst
            toestemmingen={toestemmingen.map((t) => ({ ...t, naar: toestemmingPad(t.kenmerk) }))}
          />
        ) : (
          <LuxParagraph className={styles.leeg}>
            U heeft nog geen toestemming gegeven aan een bedrijf.
          </LuxParagraph>
        )}
        {download && (
          <DownloadKnop
            tekst={download.tekst ?? 'Download overzicht (CSV)'}
            bestandsnaam="toestemmingen.csv"
            haal={haalCsv}
          />
        )}
      </ContentCard>
    </>
  );
}
