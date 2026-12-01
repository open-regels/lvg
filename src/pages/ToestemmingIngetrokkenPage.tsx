// 10d. Toestemming ingetrokken (spec, section 10; wireframe 1c): the confirmation, when and with
// which reference, and, when the company already fetched data, what the citizen can do under the
// AVG. Only for a withdrawn consent: any other status returns to the consent (10b).
import { LuxParagraph } from '@lux-design-system/components-react';
import { redirect, useLoaderData } from 'react-router';

import type { Toestemming } from '../api/schemas';
import { haalToestemming } from '../api/wonen';
import { ContentCard } from '../components/ContentCard';
import { DataList } from '../components/DataList';
import { Koppeling } from '../components/Koppeling';
import { Melding } from '../components/Melding';
import { PageTitle } from '../components/PageTitle';
import { AvgKader } from '../features/beheer/AvgKader';
import { formatDatumTijd } from '../lib/format';
import {
  BEHEER,
  BEHEER_PAD,
  KRUIMELPAD_LABEL,
  kruimelsBeheer,
  toestemmingPad,
} from './paginaKader';

const TITEL = 'Toestemming ingetrokken';

export async function ingetrokkenLoader(
  kenmerk: string,
  haal: (kenmerk: string) => Promise<Toestemming> = haalToestemming
): Promise<Toestemming | Response> {
  const toestemming = await haal(kenmerk);
  return toestemming.status === 'ingetrokken' ? toestemming : redirect(toestemmingPad(kenmerk));
}

export function ToestemmingIngetrokkenPage() {
  const t = useLoaderData<Toestemming>();

  return (
    <>
      <PageTitle
        titel={TITEL}
        kruimelpad={{ label: KRUIMELPAD_LABEL, items: kruimelsBeheer(t, 'Ingetrokken') }}
        terug={{ tekst: BEHEER.tekst, naar: BEHEER_PAD }}
      />
      <ContentCard>
        <Melding type="ok">
          <LuxParagraph>
            {`${t.gedeeldMet} kan geen nieuwe gegevens meer ophalen. Probeert het bedrijf het toch, dan wordt dat geweigerd.`}
          </LuxParagraph>
        </Melding>
        <DataList
          items={[
            {
              label: 'Ingetrokken op',
              waarde: t.ingetrokkenOp && formatDatumTijd(t.ingetrokkenOp),
            },
            { label: 'Kenmerk', waarde: t.kenmerk },
          ]}
        />
        {t.opgehaaldeGegevens && <AvgKader gegevens={t.opgehaaldeGegevens} />}
        <LuxParagraph>
          <Koppeling doel={{ naar: BEHEER_PAD }} pijl>
            Naar Beheer gegevens
          </Koppeling>
        </LuxParagraph>
      </ContentCard>
    </>
  );
}
