// Dakisolatie (spec, section 7): the current roof, the advice Operaton calculated through the
// API, the way on to a contractor, the contact and the FAQ. The advice comes first; sharing
// data with a contractor is the follow-up. After a refusal on the consent page, a short
// message says nothing was shared; it travels as navigation state, not in the URL.
import { LuxParagraph } from '@lux-design-system/components-react';
import { useLoaderData, useLocation } from 'react-router';

import { bestemmingVoorLink, routeVoorActie } from '../api/acties';
import type { Dakisolatie } from '../api/schemas';
import { ContentCard } from '../components/ContentCard';
import { Melding } from '../components/Melding';
import { PageTitle } from '../components/PageTitle';
import { Advies } from '../features/dakisolatie/Advies';
import { HuidigDak } from '../features/dakisolatie/HuidigDak';
import { VolgendeStap } from '../features/dakisolatie/VolgendeStap';
import { KRUIMELPAD_LABEL, kruimelsWoning, woningPad } from './paginaKader';
import { Contactkaart, Vragenkaart } from './paginaOnderdelen';

const TITEL = 'Dakisolatie';

const isGeweigerd = (state: unknown) =>
  typeof state === 'object' && state !== null && 'geweigerd' in state && state.geweigerd === true;

export function DakisolatiePage() {
  const data = useLoaderData<Dakisolatie>();
  const state: unknown = useLocation().state;
  const { woning, huidigDak } = data;
  const energielabel = { tekst: 'Energielabel', naar: `${woningPad(woning.id)}/energielabel` };

  const actie = (type: string) => data.acties.find((a) => a.type === type);
  const offerte = actie('deel-met-aannemer');
  const offerteDoel = offerte && routeVoorActie(offerte, { woningId: woning.id });
  const subsidie = actie('meer-over-subsidie');
  const subsidieDoel = subsidie && routeVoorActie(subsidie, { woningId: woning.id });

  return (
    <>
      <PageTitle
        titel={TITEL}
        kruimelpad={{
          label: KRUIMELPAD_LABEL,
          items: kruimelsWoning(woning, TITEL, [energielabel]),
        }}
        terug={energielabel}
      />
      {isGeweigerd(state) && (
        <Melding type="info">
          <LuxParagraph>U heeft geen gegevens gedeeld.</LuxParagraph>
        </Melding>
      )}
      <ContentCard titel={woning.adres}>
        <HuidigDak
          dak={huidigDak}
          klopDitNiet={
            huidigDak.klopDitNiet && {
              tekst: huidigDak.klopDitNiet.tekst,
              doel: bestemmingVoorLink(huidigDak.klopDitNiet),
            }
          }
        />
      </ContentCard>
      <ContentCard titel="Ons advies">
        <Advies advies={data.advies} />
      </ContentCard>
      <VolgendeStap
        offerte={offerteDoel && 'naar' in offerteDoel ? offerteDoel.naar : undefined}
        subsidie={
          subsidie && subsidieDoel
            ? { tekst: subsidie.tekst ?? 'Meer over subsidie', doel: subsidieDoel }
            : undefined
        }
      />
      <Contactkaart contact={data.contact} />
      <Vragenkaart vragen={data.veelgesteldeVragen} />
    </>
  );
}
