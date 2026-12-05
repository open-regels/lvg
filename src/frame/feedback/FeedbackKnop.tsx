// The `Feedback` button in the test band and its modal (acc only). Loaded only through
// src/frame/feedbackSchakelaar.ts, so a build without VITE_FEEDBACK=aan carries none of it.
// A native <dialog> opened with showModal() gives the focus trap, Esc and the backdrop. The
// form is mounted only while the modal is open: closing it, also during a send, throws away
// what was typed and any late answer, so the next opening starts empty.
import { useEffect, useId, useRef, useState } from 'react';

import styles from '../StandInFrame.module.scss';
import feedbackStyles from './Feedback.module.scss';
import { FeedbackFormulier } from './FeedbackFormulier';

type Props = { scenario: string };

export default function FeedbackKnop({ scenario }: Props) {
  const [open, setOpen] = useState(false);
  const knop = useRef<HTMLButtonElement>(null);
  const dialoog = useRef<HTMLDialogElement>(null);
  const kop = useRef<HTMLHeadingElement>(null);
  const kopId = useId();

  useEffect(() => {
    const modal = dialoog.current;
    if (!open || !modal) return;
    if (!modal.open) modal.showModal();
    kop.current?.focus();
  }, [open]);

  const sluit = () => dialoog.current?.close();

  // Fires for Annuleren, Sluiten and Esc alike.
  const bijSluiten = () => {
    setOpen(false);
    knop.current?.focus();
  };

  return (
    <>
      <button ref={knop} type="button" className={styles.opnieuw} onClick={() => setOpen(true)}>
        Feedback
      </button>
      <dialog
        ref={dialoog}
        aria-labelledby={kopId}
        className={feedbackStyles.dialoog}
        onClose={bijSluiten}
      >
        {open && (
          <FeedbackFormulier
            scenario={scenario}
            onSluiten={sluit}
            kop={
              <h2 ref={kop} id={kopId} tabIndex={-1} className={feedbackStyles.kop}>
                Feedback geven
              </h2>
            }
          />
        )}
      </dialog>
    </>
  );
}
