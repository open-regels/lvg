// "Ons advies": the option the API recommends, all options compared, and how they were
// calculated. Or, when Operaton could not calculate, what the citizen can do. The API decides
// which option is recommended (`aanbevolen`); this only shows it.
import { LuxAccordionProvider, LuxParagraph } from '@lux-design-system/components-react';

import type { Advies as AdviesData } from '../../api/schemas';
import { DataList } from '../../components/DataList';
import { Melding } from '../../components/Melding';
import { formatDatum, formatRWaarde } from '../../lib/format';
import styles from './Advies.module.scss';
import { OptieVergelijking, optieWaarden } from './OptieVergelijking';

const GEEN_AANBEVELING =
  'Geen van de mogelijkheden komt in aanmerking voor subsidie. Hieronder ziet u wat elke keuze kost en oplevert.';

export function Advies({ advies }: { advies: AdviesData }) {
  if (advies.status === 'niet-beschikbaar') {
    return (
      <Melding type="error">
        <LuxParagraph>
          <strong>{advies.melding.title}</strong>
        </LuxParagraph>
        <LuxParagraph>{advies.melding.burgerActie}</LuxParagraph>
      </Melding>
    );
  }

  const aanbevolen = advies.opties.find((optie) => optie.aanbevolen);
  return (
    <>
      {aanbevolen ? (
        <Melding type="ok">
          <h3 className={styles.kop}>
            {`Wij adviseren isolatie tot R ${formatRWaarde(aanbevolen.doelRWaarde)}.`}
          </h3>
          {aanbevolen.toelichting && <LuxParagraph>{aanbevolen.toelichting}</LuxParagraph>}
          <div className={styles.waarden}>
            <DataList items={optieWaarden(aanbevolen)} />
          </div>
        </Melding>
      ) : (
        <LuxParagraph>{GEEN_AANBEVELING}</LuxParagraph>
      )}
      <h3 className={styles.kop}>Alle mogelijkheden</h3>
      <OptieVergelijking opties={advies.opties} />
      <div className={styles.berekening}>
        <LuxAccordionProvider
          headingLevel={3}
          sections={[
            {
              label: 'Hoe hebben we dit berekend?',
              body: (
                <>
                  <LuxParagraph>{`Berekend op ${formatDatum(advies.berekendOp)}`}</LuxParagraph>
                  <DataList items={advies.uitgangspunten} />
                  {advies.toelichting && <LuxParagraph>{advies.toelichting}</LuxParagraph>}
                </>
              ),
            },
          ]}
        />
      </div>
    </>
  );
}
