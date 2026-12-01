// 8c. Toestemming gegeven (spec, section 8; wireframe 2c): a check mark and one lead sentence,
// what was shared with whom and until when in a shaded summary, the way back to the property as
// a button, and how to withdraw (Beheer gegevens). The H1 already says "Toestemming gegeven",
// so the card repeats no heading.
import { LuxParagraph } from '@lux-design-system/components-react';
import { useLoaderData } from 'react-router';

import { routeVoorActie } from '../api/acties';
import type { Toestemming } from '../api/schemas';
import { ContentCard } from '../components/ContentCard';
import { DataList } from '../components/DataList';
import { Vinkje } from '../components/icons';
import { KnopLink } from '../components/KnopLink';
import { Koppeling } from '../components/Koppeling';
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
        <div className={styles.bevestiging}>
          <Vinkje className={styles.vinkje} />
          <p className={`utrecht-paragraph utrecht-paragraph--lead ${styles.zin}`}>
            {`${data.gedeeldMet} kan uw gegevens nu ophalen om een offerte te maken.`}
          </p>
        </div>
        <div className={styles.samenvatting}>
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
        </div>
        {terug && 'naar' in terug && (
          <div className={styles.knop}>
            <KnopLink naar={terug.naar}>Terug naar uw woning</KnopLink>
          </div>
        )}
        {beheer && (
          <LuxParagraph className={styles.intrekken}>
            U kunt deze toestemming altijd intrekken via{' '}
            <Koppeling doel={beheer}>Beheer gegevens</Koppeling>.
          </LuxParagraph>
        )}
      </ContentCard>
    </>
  );
}
