// "Opnieuw beginnen" in the band (Task 30a): starts a new sandbox session for this tab, so the
// consents given and withdrawn here are gone and the history is back as delivered, and goes to
// Wonen. The session id is written here, in the click handler, never while rendering.
import { useNavigate } from 'react-router';

import { nieuweSessie } from '../api/client';
import styles from './StandInFrame.module.scss';

export function OpnieuwBeginnen() {
  const navigate = useNavigate();

  const begin = () => {
    nieuweSessie();
    void navigate('/nl/wonen');
  };

  return (
    <button type="button" className={styles.opnieuw} onClick={begin}>
      Opnieuw beginnen
    </button>
  );
}
