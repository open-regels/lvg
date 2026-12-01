// 10c. Toestemming intrekken (spec, section 10): a confirmation page, not a dialog. The API decides
// whether withdrawing is possible: without its action `trek-in` the loader returns to the consent.
// On 201 the action goes on to the confirmation (10d); a 409 (already withdrawn or expired) shows
// the API's advice and leaves only the way back.
import { LuxButton, LuxParagraph } from '@lux-design-system/components-react';
import { useEffect, useRef } from 'react';
import { Form, redirect, useActionData, useLoaderData } from 'react-router';

import { ApiError } from '../api/client';
import type { Toestemming } from '../api/schemas';
import { haalToestemming, trekToestemmingIn } from '../api/wonen';
import { ContentCard } from '../components/ContentCard';
import { DataList } from '../components/DataList';
import { KnopLink } from '../components/KnopLink';
import { Melding } from '../components/Melding';
import { PageTitle } from '../components/PageTitle';
import formulier from './Formulier.module.scss';
import { KRUIMELPAD_LABEL, kruimelsBeheer, toestemmingPad } from './paginaKader';
import styles from './ToestemmingIntrekkenPage.module.scss';

const TITEL = 'Toestemming intrekken';

export async function intrekkenLoader(
  kenmerk: string,
  haal: (kenmerk: string) => Promise<Toestemming> = haalToestemming
): Promise<Toestemming | Response> {
  const toestemming = await haal(kenmerk);
  const magIntrekken = toestemming.acties.some((actie) => actie.type === 'trek-in');
  return magIntrekken ? toestemming : redirect(toestemmingPad(kenmerk));
}

export async function intrekkenAction(
  kenmerk: string,
  trekIn: (kenmerk: string) => Promise<Toestemming> = trekToestemmingIn
): Promise<Response | { burgerActie: string }> {
  try {
    await trekIn(kenmerk);
    return redirect(`${toestemmingPad(kenmerk)}/ingetrokken`);
  } catch (fout) {
    if (fout instanceof ApiError && fout.status === 409) return { burgerActie: fout.burgerActie };
    throw fout;
  }
}

export function ToestemmingIntrekkenPage() {
  const t = useLoaderData<Toestemming>();
  const fout = useActionData<{ burgerActie: string }>();
  const foutRef = useRef<HTMLDivElement>(null);
  const terug = toestemmingPad(t.kenmerk);

  useEffect(() => {
    if (fout) foutRef.current?.focus();
  }, [fout]);

  return (
    <>
      <PageTitle
        titel={TITEL}
        kruimelpad={{ label: KRUIMELPAD_LABEL, items: kruimelsBeheer(t, 'Intrekken') }}
        terug={{ tekst: t.gedeeldMet, naar: terug }}
      />
      <ContentCard>
        {fout && (
          <div ref={foutRef} tabIndex={-1} className={styles.fout}>
            <Melding type="error">
              <LuxParagraph>{fout.burgerActie}</LuxParagraph>
            </Melding>
          </div>
        )}
        <p className="utrecht-paragraph utrecht-paragraph--lead">
          {`Weet u zeker dat u uw toestemming voor ${t.gedeeldMet} wilt intrekken?`}
        </p>
        <DataList
          items={[
            { label: 'Bedrijf', waarde: t.gedeeldMet },
            { label: 'Doel', waarde: t.doel },
            { label: 'Woning', waarde: t.woning.adres },
          ]}
        />
        <h2 className={styles.kop}>Wat gebeurt er dan?</h2>
        <ul className={styles.gevolgen}>
          <li>{`${t.gedeeldMet} kan vanaf nu geen gegevens meer ophalen.`}</li>
          <li>
            Gegevens die het bedrijf al heeft, blijven bij het bedrijf. U kunt het bedrijf vragen ze
            te verwijderen.
          </li>
          <li>
            U kunt de toestemming niet terugzetten. Wilt u later toch gegevens delen? Dan geeft u
            opnieuw toestemming.
          </li>
        </ul>
        <Form method="post" className={`${formulier.knoppen} ${styles.knoppen}`}>
          {!fout && (
            <LuxButton type="submit" appearance="primary-action-button">
              Ja, trek mijn toestemming in
            </LuxButton>
          )}
          <KnopLink naar={terug} soort="secundair">
            {fout ? 'Terug' : 'Annuleren'}
          </KnopLink>
        </Form>
      </ContentCard>
    </>
  );
}
