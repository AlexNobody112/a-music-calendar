import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { days } from './calendar/days';
import { isDayAvailable } from './calendar/availability';
import Illustration from './calendar/Illustration';
import MediaContent from './MediaContent';
import styles from './App.module.scss';

export default function DayPage({ now, preview, markOpened }: {
  now: Date;
  preview: boolean;
  markOpened: (id: string) => void;
}) {
  const { dayId } = useParams();
  const day = days.find((item) => item.id === dayId);
  const suffix = preview ? '?preview=1' : '';
  const available = day && isDayAvailable(day, now, preview);

  useEffect(() => {
    if (day && available && !preview) markOpened(day.id);
  }, [day, available, preview, markOpened]);

  if (!day || !available) {
    return (
      <section className={styles.empty}>
        <h1>{day ? `Откроется ${day.number} декабря` : 'Такого окошка нет'}</h1>
        <Link className={styles.textLink} to={`/${suffix}`}>К календарю</Link>
      </section>
    );
  }

  const previous = days[day.number - 2];
  const next = days[day.number];
  return (
    <article className={styles.dayPage}>
      <div className={styles.dayBreadcrumb}>
        <Link className={styles.textLink} to={`/${suffix}`}>К календарю</Link>
        <span>
          {String(day.number).padStart(2, '0')}
          {' '}
          / 24
        </span>
      </div>
      <div className={styles.dayLayout}>
        <div className={`${styles.dayIllustration} ${styles[day.palette]}`}>
          <span className={styles.illustrationDate}>
            {String(day.number).padStart(2, '0')}
            {' '}
            ДЕКАБРЯ
          </span>
          <Illustration day={day} />
        </div>
        <div className={styles.dayContent}>
          <h1>{day.title}</h1>
          {day.description && <p className={styles.dayDescription}>{day.description}</p>}
          <MediaContent media={day.media} />
        </div>
      </div>
      <nav className={styles.dayNavigation} aria-label="Другие дни">
        {previous ? <Link to={`/day/${previous.id}${suffix}`}>Предыдущий день</Link> : <span />}
        {next && isDayAvailable(next, now, preview) ? (
          <Link to={`/day/${next.id}${suffix}`}>Следующий день</Link>
        ) : null}
      </nav>
    </article>
  );
}
