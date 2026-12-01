// A short list as chips: the elements of a data set (8b) or the shared sets of a consent (10b).
import styles from './GegevensChips.module.scss';

export function GegevensChips({ items }: { items: string[] }) {
  return (
    <ul className={styles.chips}>
      {items.map((item) => (
        <li key={item} className={styles.chip}>
          {item}
        </li>
      ))}
    </ul>
  );
}
