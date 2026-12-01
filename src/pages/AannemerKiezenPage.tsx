// 8a. Kies een aannemer (spec, section 8): the citizen picks the company that makes the quote.
// The choice goes to the consent step as `?aannemer=[id]`, an opaque id, through a GET form;
// without a choice the page says so and moves focus to the group. No ratings, no preselection.
import {
  LuxButton,
  LuxFormFieldRadioGroup,
  LuxParagraph,
} from '@lux-design-system/components-react';
import { type FormEvent, useRef, useState } from 'react';
import { Form, useLoaderData } from 'react-router';

import type { AannemersOverzicht } from '../api/schemas';
import { ContentCard } from '../components/ContentCard';
import { KnopLink } from '../components/KnopLink';
import { PageTitle } from '../components/PageTitle';
import styles from './Formulier.module.scss';
import { dakisolatiePad, KRUIMELPAD_LABEL, kruimelsDakisolatie } from './paginaKader';

const TITEL = 'Kies een aannemer';

export function AannemerKiezenPage() {
  const { woning, aannemers } = useLoaderData<AannemersOverzicht>();
  const [keuze, setKeuze] = useState('');
  const [fout, setFout] = useState(false);
  const groep = useRef<HTMLFieldSetElement>(null);
  const dakisolatie = dakisolatiePad(woning.id);

  const controleer = (event: FormEvent<HTMLFormElement>) => {
    if (keuze) return;
    event.preventDefault();
    setFout(true);
    groep.current?.querySelector('input')?.focus();
  };

  return (
    <>
      <PageTitle
        titel={TITEL}
        kruimelpad={{
          label: KRUIMELPAD_LABEL,
          items: kruimelsDakisolatie(woning, 'Aannemer kiezen'),
        }}
        terug={{ tekst: 'Dakisolatie', naar: dakisolatie }}
      />
      <ContentCard>
        <LuxParagraph>
          Kies het bedrijf dat u een offerte wilt laten maken. In de volgende stap ziet u welke
          gegevens u deelt.
        </LuxParagraph>
        <Form method="get" action={`${dakisolatie}/toestemming`} onSubmit={controleer} noValidate>
          <LuxFormFieldRadioGroup
            ref={groep}
            name="aannemer"
            label="Aannemer"
            options={aannemers.map((aannemer) => ({
              value: aannemer.id,
              label: aannemer.naam,
              description: aannemer.specialisme,
            }))}
            value={keuze}
            onChange={(waarde) => {
              setKeuze(waarde);
              setFout(false);
            }}
            invalid={fout}
            errorMessage={fout ? 'Kies een aannemer.' : undefined}
          />
          <div className={styles.knoppen}>
            <LuxButton type="submit" appearance="primary-action-button">
              Volgende
            </LuxButton>
            <KnopLink naar={dakisolatie} soort="secundair">
              Annuleren
            </KnopLink>
          </div>
        </Form>
      </ContentCard>
    </>
  );
}
