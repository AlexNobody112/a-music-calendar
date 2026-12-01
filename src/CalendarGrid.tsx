import { Link } from 'react-router-dom';
import Illustration from './calendar/Illustration';
import { days } from './calendar/days';
import { isDayAvailable } from './calendar/availability';
import styles from './App.module.scss';

export default function CalendarGrid({ now, preview }: {
  now: Date;
  preview: boolean;
}) {
  return (
    <section aria-labelledby="hero-title" className={styles.calendar}>
      <div className={styles.grid}>
        {[days.slice(0, 12), days.slice(12)].map((group, index) => (
          <div key={group[0].id} className={styles.gridGroup} aria-label={`Группа ${index + 1}`}>
            {group.map((day, tileIndex) => {
              const available = isDayAvailable(day, now, preview);
              const content = (
                <>
                  <div className={styles.tileArt}><Illustration day={day} decorative /></div>
                  <div className={styles.tileBottom}>
                    <span className={styles.dayNumber}>{String(day.number).padStart(2, '0')}</span>
                  </div>
                </>
              );
              const large = [0, 5, 6, 11].includes(tileIndex);
              const sizeClass = large ? styles.tileLarge : '';
              const className = `${styles.tile} ${styles[day.palette]} ${sizeClass}`;
              return available ? (
                <Link
                  key={day.id}
                  className={className}
                  to={`/day/${day.id}${preview ? '?preview=1' : ''}`}
                  aria-label={`${day.number} декабря — ${day.title}`}
                >
                  {content}
                </Link>
              ) : (
                <div
                  key={day.id}
                  className={`${className} ${styles.tileLocked}`}
                  aria-label={`${day.number} декабря — пока закрыто`}
                  aria-disabled="true"
                >
                  {content}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
