// The status of a consent as a tag. The text is the API's; the colour per status only supports
// it (spec, section 10), so nothing depends on colour alone. Each pair meets 4.5:1.
import styles from './StatusLabel.module.scss';

type Props = {
  status: 'actief' | 'opgehaald' | 'verlopen' | 'ingetrokken';
  tekst: string;
};

export function StatusLabel({ status, tekst }: Props) {
  return <span className={`${styles.label} ${styles[status]}`}>{tekst}</span>;
}
