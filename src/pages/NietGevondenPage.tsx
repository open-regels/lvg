// "Pagina niet gevonden" for an unknown path, "Deze woning is niet gevonden" when the API does
// not know the property (or it is not the citizen's), or "Deze toestemming is niet gevonden"
// for a consent reference the API does not know (spec, 8c; open question 13).
import { LuxParagraph } from '@lux-design-system/components-react';

import { ContentCard } from '../components/ContentCard';
import { Koppeling } from '../components/Koppeling';
import { PageTitle } from '../components/PageTitle';
import {
  BEHEER_PAD,
  dakisolatiePad,
  HOME,
  KOOPWONINGEN_PAD,
  KRUIMELPAD_LABEL,
  WONEN,
  WONEN_PAD,
} from './paginaKader';

const SOORTEN = {
  pagina: {
    titel: 'Pagina niet gevonden',
    tekst: 'Deze pagina bestaat niet (meer).',
    link: { tekst: 'Naar Wonen', naar: WONEN_PAD },
    terug: { tekst: 'Home', naar: HOME.naar ?? WONEN_PAD },
  },
  woning: {
    titel: 'Deze woning is niet gevonden',
    tekst: 'Deze woning bestaat niet, of staat niet op uw naam.',
    link: { tekst: 'Naar Koopwoningen', naar: KOOPWONINGEN_PAD },
    terug: { tekst: 'Koopwoningen', naar: KOOPWONINGEN_PAD },
  },
} as const;

// A consent under Dakisolatie has its property; one under Beheer gegevens has none.
type Props = { soort?: keyof typeof SOORTEN } | { soort: 'toestemming'; woningId?: string };

/**
 * A consent's not-found page leads back where the citizen came from: the Dakisolatie page of its
 * property, or Beheer gegevens.
 */
const toestemming = (woningId?: string) => {
  const terug = woningId
    ? { tekst: 'Dakisolatie', naar: dakisolatiePad(woningId) }
    : { tekst: 'Beheer gegevens', naar: BEHEER_PAD };
  return {
    titel: 'Deze toestemming is niet gevonden',
    tekst: 'Deze toestemming bestaat niet (meer).',
    link: { tekst: `Naar ${terug.tekst}`, naar: terug.naar },
    terug,
  };
};

export function NietGevondenPage(props: Props) {
  const soort = props.soort ?? 'pagina';
  const pagina =
    props.soort === 'toestemming'
      ? toestemming(props.woningId)
      : SOORTEN[soort as keyof typeof SOORTEN];
  const kruimels =
    soort === 'woning'
      ? [HOME, WONEN, { tekst: 'Koopwoningen', naar: KOOPWONINGEN_PAD }, { tekst: pagina.titel }]
      : soort === 'toestemming'
        ? [HOME, WONEN, { tekst: pagina.titel }]
        : [HOME, { tekst: pagina.titel }];
  return (
    <>
      <PageTitle
        titel={pagina.titel}
        kruimelpad={{ label: KRUIMELPAD_LABEL, items: kruimels }}
        terug={pagina.terug}
      />
      <ContentCard>
        <LuxParagraph>{pagina.tekst}</LuxParagraph>
        <LuxParagraph>
          <Koppeling doel={{ naar: pagina.link.naar }} pijl>
            {pagina.link.tekst}
          </Koppeling>
        </LuxParagraph>
      </ContentCard>
    </>
  );
}
