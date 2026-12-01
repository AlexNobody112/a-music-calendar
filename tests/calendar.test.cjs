const assert = require('node:assert/strict');
const { test } = require('node:test');
require('ts-node').register({
  transpileOnly: true,
  compilerOptions: { module: 'CommonJS', jsx: 'react-jsx' },
});
require.extensions['.scss'] = (module) => {
  module.exports = new Proxy({}, { get: (_, key) => (key === '__esModule' ? false : key) });
};
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { Routes, Route } = require('react-router-dom');
const { StaticRouter } = require('react-router-dom/server');
const { days, calendarYear } = require('../src/calendar/days.ts');
const { playlist } = require('../src/calendar/playlist.ts');
const { isDayAvailable } = require('../src/calendar/availability.ts');
global.__IS_DEV__ = false;
const { legacyTrackDays } = require('../src/calendar/legacyTracks.ts');
const { readOpenedDays } = require('../src/calendar/useOpenedDays.ts');
const DayPage = require('../src/DayPage.tsx').default;
const MediaContent = require('../src/MediaContent.tsx').default;

function storage(values) {
  global.localStorage = { getItem: (key) => values[key] ?? null };
}
function dayMarkup(id, preview = false, now = new Date(calendarYear, 11, 24)) {
  return renderToStaticMarkup(React.createElement(StaticRouter, {
    location: `/day/${id}`,
  }, React.createElement(Routes, null, React.createElement(Route, {
    path: '/day/:dayId',
    element: React.createElement(DayPage, { now, preview, markOpened: () => {} }),
  }))));
}

test('calendar has 24 unique days with valid YouTube IDs', () => {
  assert.deepEqual(days.map((day) => day.number), Array.from({ length: 24 }, (_, i) => i + 1));
  assert.equal(new Set(days.map((day) => day.id)).size, 24);
  days.forEach((day) => {
    assert.equal(day.media.type, 'youtube');
    if (day.media.videoId !== null) assert.match(day.media.videoId, /^[A-Za-z0-9_-]{11}$/);
    assert.ok(day.illustrationAlt);
  });
});

test('each day unlocks at local midnight and remains open after the calendar ends', () => {
  global.__IS_DEV__ = false;
  days.forEach((day) => {
    const midnight = new Date(calendarYear, 11, day.number);
    assert.equal(isDayAvailable(day, new Date(midnight.getTime() - 1)), false);
    assert.equal(isDayAvailable(day, midnight), true);
    assert.equal(isDayAvailable(day, new Date(calendarYear + 1, 0, 1)), true);
    assert.equal(isDayAvailable(day, new Date(calendarYear - 1, 11, 31)), false);
  });
});

test('direct future URLs hide media and descriptions, while released days stay accessible', () => {
  global.__IS_DEV__ = false;
  const now = new Date(calendarYear, 11, 10, 12);
  days.forEach((day) => {
    const markup = dayMarkup(day.id, false, now);
    if (day.number <= 10) {
      assert.match(markup, new RegExp(`www\\.youtube\\.com/embed/${day.media.videoId}`));
      assert.match(markup, /dayDescription/);
    } else {
      assert.match(markup, new RegExp(`Откроется ${day.number} декабря`));
      assert.doesNotMatch(markup, /<iframe|youtube\.com|dayDescription/);
    }
  });
  assert.doesNotMatch(dayMarkup('10', false, now), /href="\/day\/11/);
  assert.match(dayMarkup('9', false, now), /href="\/day\/10/);
  assert.match(dayMarkup('999', false, now), /Такого окошка нет/);
  assert.doesNotMatch(dayMarkup('999', false, now), /<iframe/);
});

test('preview bypasses dates only in development, including direct day URLs', () => {
  const now = new Date(calendarYear, 10, 30);
  try {
    global.__IS_DEV__ = true;
    assert.equal(isDayAvailable(days[23], now, true), true);
    assert.match(dayMarkup('24', true, now), /<iframe/);
    assert.doesNotMatch(dayMarkup('24', false, now), /<iframe/);
    global.__IS_DEV__ = false;
    assert.equal(isDayAvailable(days[23], now, true), false);
    assert.doesNotMatch(dayMarkup('24', true, now), /<iframe|dayDescription/);
  } finally {
    global.__IS_DEV__ = false;
  }
});

test('preview renders descriptions and the final day has no next link', () => {
  assert.match(dayMarkup('1', true), /dayDescription/);
  assert.match(dayMarkup('6', true), /dayDescription/);
  assert.match(dayMarkup('9', true), /dayDescription/);
  assert.match(dayMarkup('24', true), /<iframe/);
  assert.doesNotMatch(dayMarkup('24', true), /Следующий день/);
});

test('YouTube media embeds selected videos without autoplay and retains the external links', () => {
  days.forEach((day) => {
    const markup = renderToStaticMarkup(React.createElement(MediaContent, { media: day.media }));
    if (!day.media.videoId) {
      assert.equal(markup, '');
      return;
    }
    assert.match(markup, new RegExp(`https://www.youtube.com/embed/${day.media.videoId}`));
    assert.match(markup, new RegExp(`https://www.youtube.com/watch\\?v=${day.media.videoId}`));
    assert.match(markup, /<iframe[^>]+title="YouTube:/);
    assert.match(markup, /Открыть на YouTube/);
    assert.match(markup, /rel="noopener noreferrer"/);
    assert.doesNotMatch(markup, /autoplay|spotify/i);
  });
});

test('storage handles malformed data and migrates legacy entries by track rather than position', () => {
  const key = `music-advent:${calendarYear}:opened`;
  storage({ [key]: JSON.stringify(['1', 42, '999', '3', '1']) });
  assert.deepEqual(readOpenedDays(), ['1', '3']);
  storage({ [key]: '{broken', spotifyLinks: '{broken' });
  assert.deepEqual(readOpenedDays(), []);
  storage({ spotifyLinks: JSON.stringify([
    null,
    { linkTo: `https://open.spotify.com/track/${Object.keys(legacyTrackDays).find((trackId) => legacyTrackDays[trackId] === '8')}?test=1`, hasBeenAdded: true },
    { linkTo: `https://open.spotify.com/track/${Object.keys(legacyTrackDays).find((trackId) => legacyTrackDays[trackId] === '1')}`, hasBeenAdded: false },
  ]) });
  assert.deepEqual(readOpenedDays(), ['8']);
  global.localStorage = { getItem: () => { throw new Error('Storage blocked'); } };
  assert.deepEqual(readOpenedDays(), []);
});

test('grid keeps all tiles but links only to released days and ignores production preview', () => {
  global.__IS_DEV__ = false;
  const CalendarGrid = require('../src/CalendarGrid.tsx').default;
  const dates = [
    [new Date(calendarYear, 10, 30), 0],
    [new Date(calendarYear, 11, 1), 1],
    [new Date(calendarYear, 11, 10), 10],
    [new Date(calendarYear, 11, 24), 24],
  ];
  dates.forEach(([now, available]) => {
    const markup = renderToStaticMarkup(React.createElement(StaticRouter, {
      location: '/',
    }, React.createElement(CalendarGrid, { now, preview: true })));
    assert.equal((markup.match(/href="\/day\//g) || []).length, available);
    assert.equal((markup.match(/aria-disabled="true"/g) || []).length, 24 - available);
    assert.equal((markup.match(/class="gridGroup"/g) || []).length, 2);
    assert.equal((markup.match(/tileLarge/g) || []).length, 8);
  });
});

test('every legacy Spotify track migrates to the original day after switching providers', () => {
  Object.entries(legacyTrackDays).forEach(([trackId, dayId]) => {
    storage({ spotifyLinks: JSON.stringify([
      { linkTo: `https://open.spotify.com/track/${trackId}`, hasBeenAdded: true },
      { linkTo: 'https://open.spotify.com/track/unknown', hasBeenAdded: true },
    ]) });
    assert.deepEqual(readOpenedDays(), [dayId]);
  });
  storage({ [`music-advent:${calendarYear}:opened`]: '[]', spotifyLinks: JSON.stringify([
    { linkTo: `https://open.spotify.com/track/${Object.keys(legacyTrackDays)[0]}`, hasBeenAdded: true },
  ]) });
  assert.deepEqual(readOpenedDays(), []);
});


test('curated playlist preserves unique tracks and user-assigned day numbers', () => {
  assert.equal(playlist.length, 24);
  assert.equal(new Set(playlist.map((track) => track.spotifyId)).size, 24);
  assert.equal(playlist.filter((track) => track.videoId).length, 24);
  assert.equal(playlist[0].spotifyId, '5L8MguqRl4LA16ZfKql73K');
  assert.equal(playlist[0].videoId, 'fv__NPpW2v4');
  assert.equal(new Set(playlist.filter((track) => track.videoId).map((track) => track.videoId)).size, 24);
  assert.equal(playlist[5].spotifyId, '616cVydBdvTudiKpoWs0WY');
  assert.equal(playlist[5].videoId, 'YHw3MscfflY');
  assert.equal(playlist[8].spotifyId, '6uGQKWdjmKvgH1QdDCcM8N');
  assert.equal(playlist[8].videoId, 'JZpxaiNV_sM');
  days.forEach((day, i) => {
    assert.equal(day.title, playlist[i].title);
    assert.equal(day.media.videoId, playlist[i].videoId);
    assert.equal(day.media.label, `${playlist[i].artist} — ${playlist[i].title}`);
  });
});
