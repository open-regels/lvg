// 8c. Toestemming gegeven (spec, section 8; wireframe 2c): what was shared with whom, until
// when, and its reference; how to withdraw (Beheer gegevens) and the way back to the property.
import { LuxParagraph } from '@lux-design-system/components-react';
import { useLoaderData } from 'react-router';

import { routeVoorActie } from '../api/acties';
import type { Toestemming } from '../api/schemas';
import { ContentCard } from '../components/ContentCard';
import { DataList } from '../components/DataList';
import { Koppeling } from '../components/Koppeling';
import { Melding } from '../components/Melding';
import { PageTitle } from '../components/PageTitle';
import { formatDatum } from '../lib/format';
import { dakisolatiePad, KRUIMELPAD_LABEL, kruimelsDakisolatie } from './paginaKader';
import styles from './ToestemmingGegevenPage.module.scss';

const TITEL = 'Toestemming gegeven';

export function ToestemmingGegevenPage() {
  const data = useLoaderData<Toestemming>();
  const { woning } = data;
  const doel = (type: string) => {
    const actie = data.acties.find((kandidaat) => kandidaat.type === type);
    return actie ? routeVoorActie(actie, { woningId: woning.id }) : null;
  };
  const beheer = doel('beheer-gegevens');
  const terug = doel('terug-naar-woning');

  return (
    <>
      <PageTitle
        titel={TITEL}
        kruimelpad={{ label: KRUIMELPAD_LABEL, items: kruimelsDakisolatie(woning, TITEL) }}
        terug={{ tekst: 'Dakisolatie', naar: dakisolatiePad(woning.id) }}
      />
      <ContentCard>
        <Melding type="ok">
          <LuxParagraph>{`${data.gedeeldMet} kan uw gegevens nu ophalen om een offerte te maken.`}</LuxParagraph>
        </Melding>
        <DataList
          items={[
            { label: 'Gedeeld met', waarde: data.gedeeldMet },
            { label: 'Voor', waarde: data.doel },
            {
              label: 'Gedeelde gegevens',
              waarde: (
                <ul className={styles.sets}>
                  {data.gegevenssets.map((set) => (
                    <li key={set}>{set}</li>
                  ))}
                </ul>
              ),
            },
            {
              label: 'Geldig tot',
              waarde: `${formatDatum(data.geldigTot)} (${data.termijnDagen} dagen)`,
            },
            { label: 'Kenmerk', waarde: data.kenmerk },
          ]}
        />
        {beheer && (
          <LuxParagraph>
            U kunt deze toestemming intrekken via{' '}
            <Koppeling doel={beheer}>Beheer gegevens</Koppeling>.
          </LuxParagraph>
        )}
        {terug && (
          <LuxParagraph>
            <Koppeling doel={terug} pijl>
              Terug naar uw woning
            </Koppeling>
          </LuxParagraph>
        )}
      </ContentCard>
    </>
  );
}
