// 10b. Toestemming voor [gedeeldMet] (spec, section 10; wireframe 1b): what the consent covers,
// its status, the shared data, the log, and withdrawing it when the API offers that. A withdrawn
// consent whose data was already fetched shows what the citizen can still do under the AVG.
import { LuxParagraph } from '@lux-design-system/components-react';
import { useId } from 'react';
import { useLoaderData } from 'react-router';

import { routeVoorActie } from '../api/acties';
import type { Toestemming } from '../api/schemas';
import { ContentCard } from '../components/ContentCard';
import { DataList } from '../components/DataList';
import { GegevensChips } from '../components/GegevensChips';
import { KnopLink } from '../components/KnopLink';
import { Koppeling } from '../components/Koppeling';
import { PageTitle } from '../components/PageTitle';
import { StatusLabel } from '../components/StatusLabel';
import { AvgKader } from '../features/beheer/AvgKader';
import { Logboek } from '../features/beheer/Logboek';
import { formatDatum, formatDatumTijd } from '../lib/format';
import { BEHEER, BEHEER_PAD, KRUIMELPAD_LABEL, kruimelsBeheer } from './paginaKader';
import styles from './ToestemmingDetailPage.module.scss';

function Onderdeel({
  kop,
  uitleg,
  children,
}: {
  kop: string;
  uitleg: string;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={styles.onderdeel}>
      <h3 id={id} className={styles.kop}>
        {kop}
      </h3>
      <p className={styles.uitleg}>{uitleg}</p>
      {children}
    </section>
  );
}

export function ToestemmingDetailPage() {
  const t = useLoaderData<Toestemming>();
  const trekIn = t.acties.find((actie) => actie.type === 'trek-in');
  const intrekken = trekIn && routeVoorActie(trekIn, { kenmerk: t.kenmerk });

  return (
    <>
      <PageTitle
        titel={t.gedeeldMet}
        kruimelpad={{ label: KRUIMELPAD_LABEL, items: kruimelsBeheer(t) }}
        terug={{ tekst: BEHEER.tekst, naar: BEHEER_PAD }}
      />
      <ContentCard
        titel="Over deze toestemming"
        bijTitel={<StatusLabel status={t.status} tekst={t.statusTekst} />}
      >
        <DataList
          items={[
            { label: 'Woning', waarde: t.woning.adres },
            { label: 'Doel', waarde: t.doel },
            { label: 'Gegeven op', waarde: formatDatumTijd(t.gegevenOp) },
            { label: t.datum.label, waarde: formatDatum(t.datum.waarde) },
            { label: 'Kenmerk', waarde: t.kenmerk },
          ]}
        />
        <Onderdeel kop="Gedeelde gegevens" uitleg="U ziet hier niet de gegevens zelf.">
          <GegevensChips items={t.gegevenssets} />
        </Onderdeel>
        <Onderdeel
          kop="Logboek"
          uitleg="Wat er met deze toestemming is gebeurd, de nieuwste bovenaan."
        >
          <Logboek regels={t.logboek} />
        </Onderdeel>
      </ContentCard>
      {intrekken && 'naar' in intrekken ? (
        <ContentCard titel="Toestemming intrekken">
          <LuxParagraph>
            {`Trekt u deze toestemming in? Dan kan ${t.gedeeldMet} geen nieuwe gegevens meer ophalen. Gegevens die het bedrijf al heeft, blijven bij het bedrijf.`}
          </LuxParagraph>
          <div>
            <KnopLink naar={intrekken.naar} soort="secundair">
              {trekIn.tekst ?? 'Trek toestemming in'}
            </KnopLink>
          </div>
        </ContentCard>
      ) : (
        t.status === 'ingetrokken' &&
        t.opgehaaldeGegevens && <AvgKader gegevens={t.opgehaaldeGegevens} />
      )}
      <LuxParagraph className={styles.terug}>
        <Koppeling doel={{ naar: BEHEER_PAD }} pijl opAchtergrond>
          Naar Beheer gegevens
        </Koppeling>
      </LuxParagraph>
    </>
  );
}
