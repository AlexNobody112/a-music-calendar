import { useEffect, useRef } from 'react';
import {
  BrowserRouter, Link, Route, Routes, useLocation,
} from 'react-router-dom';
import CalendarGrid from './CalendarGrid';
import DayPage from './DayPage';
import { calendarYear, days } from './calendar/days';
import useOpenedDays from './calendar/useOpenedDays';
import { useCalendarClock } from './calendar/availability';
import styles from './App.module.scss';

function CalendarApp() {
  const location = useLocation();
  const main = useRef<HTMLElement>(null);
  const { markOpened } = useOpenedDays();
  const now = useCalendarClock();
  const preview = __IS_DEV__ && new URLSearchParams(location.search).get('preview') === '1';
  const suffix = preview ? '?preview=1' : '';
  const title = `Музыкальный календарь ${calendarYear}`;

  useEffect(() => {
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const day = days.find((item) => location.pathname.replace(/\/$/, '') === `/day/${item.id}`);
    document.title = day ? `${day.number} декабря — ${title}` : title;
  }, [location.pathname, title]);

  return (
    <div className={styles.app}>
      <main ref={main} tabIndex={-1} className={styles.main}>
        <Routes>
          <Route
            path="/"
            element={(
              <>
                <section className={styles.hero} aria-labelledby="hero-title">
                  <h1 id="hero-title">{title}</h1>
                </section>
                <CalendarGrid now={now} preview={preview} />
              </>
            )}
          />
          <Route
            path="/day/:dayId"
            element={<DayPage now={now} preview={preview} markOpened={markOpened} />}
          />
          <Route
            path="*"
            element={(
              <section className={styles.empty}>
                <h1>Такой страницы нет</h1>
                <Link className={styles.textLink} to={`/${suffix}`}>К календарю</Link>
              </section>
            )}
          />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return <BrowserRouter basename={APP_BASE_PATH}><CalendarApp /></BrowserRouter>;
}
