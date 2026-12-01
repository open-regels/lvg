// "Wat kunt u nu doen?": the way on to a contractor when the API offers it, otherwise a
// sentence that it cannot be requested now, and the ISDE information. Targets come resolved.
import { LuxParagraph } from '@lux-design-system/components-react';

import { ContentCard } from '../../components/ContentCard';
import { KnopLink } from '../../components/KnopLink';
import { type Doel, Koppeling } from '../../components/Koppeling';

type Props = {
  /** The contractor choice, only when the API offers `deel-met-aannemer`. */
  offerte?: string;
  subsidie?: { tekst: string; doel: Doel };
};

export function VolgendeStap({ offerte, subsidie }: Props) {
  return (
    <ContentCard titel="Wat kunt u nu doen?">
      {offerte ? (
        <>
          <LuxParagraph>
            Wilt u een offerte? Kies een aannemer. U bepaalt zelf welke gegevens u met de aannemer
            deelt.
          </LuxParagraph>
          <LuxParagraph>
            <KnopLink naar={offerte}>Offerte aanvragen bij een aannemer</KnopLink>
          </LuxParagraph>
        </>
      ) : (
        <LuxParagraph>U kunt nu geen offerte aanvragen via deze pagina.</LuxParagraph>
      )}
      {subsidie && (
        <LuxParagraph>
          <Koppeling doel={subsidie.doel}>{subsidie.tekst}</Koppeling>
        </LuxParagraph>
      )}
    </ContentCard>
  );
}
