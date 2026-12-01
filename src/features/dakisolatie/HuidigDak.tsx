// "Uw dak nu": the roof data the calculation uses, with its sources and a way to report an
// error. Takes the API's values and the resolved target of "Klopt dit niet?".
import { LuxParagraph } from '@lux-design-system/components-react';

import type { Dakisolatie } from '../../api/schemas';
import { DataList } from '../../components/DataList';
import { InfoToggle } from '../../components/InfoToggle';
import { type Doel, Koppeling } from '../../components/Koppeling';
import { formatGetal } from '../../lib/format';
import { Sectie } from '../woning/Sectie';
import styles from './HuidigDak.module.scss';

type Props = {
  dak: Dakisolatie['huidigDak'];
  klopDitNiet?: { tekst: string; doel: Doel };
};

const R_WAARDE_UITLEG =
  'De R-waarde laat zien hoe goed uw dak warmte vasthoudt. Hoe hoger, hoe beter.';

export function HuidigDak({ dak, klopDitNiet }: Props) {
  const { isolatie } = dak;
  return (
    <Sectie kop="Uw dak nu" niveau={3}>
      <LuxParagraph>
        Dit zijn de gegevens over uw dak die wij voor de berekening gebruiken.
      </LuxParagraph>
      <DataList
        infoNaWaarde
        items={[
          {
            label: 'Huidige isolatie',
            waarde: `${isolatie.soort}, ${formatGetal(isolatie.dikteMm)} mm`,
          },
          {
            label: 'Huidige R-waarde',
            waarde: `${formatGetal(isolatie.rWaarde)} m²·K/W`,
            info: <InfoToggle label="Uitleg over de R-waarde" tekst={R_WAARDE_UITLEG} />,
          },
          { label: 'Dakoppervlakte', waarde: `${formatGetal(dak.dakoppervlakteM2)} m²` },
          { label: 'Daktype', waarde: dak.daktype },
        ]}
      />
      <p className={styles.bron}>{`Bron: ${dak.bronnen.join(', ')}`}</p>
      {klopDitNiet && (
        <LuxParagraph>
          <Koppeling doel={klopDitNiet.doel}>{klopDitNiet.tekst}</Koppeling>
        </LuxParagraph>
      )}
    </Sectie>
  );
}
