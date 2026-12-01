const assert = require('node:assert/strict');
const { test } = require('node:test');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
require('ts-node').register({
  transpileOnly: true,
  compilerOptions: { module: 'CommonJS' },
});
const webpackConfig = require('../webpack.config.ts').default;

const preparationScript = path.resolve(__dirname, '../config/scripts/prepareGithubPages.mjs');

test('asset URLs and the router use the same Pages prefix, including a root-domain site', () => {
  const previous = process.env.PAGES_BASE_PATH;
  try {
    for (const [base, expected] of [
      ['', '/'],
      ['/', '/'],
      ['/a-music-calendar', '/a-music-calendar/'],
      ['/a-music-calendar/', '/a-music-calendar/'],
    ]) {
      process.env.PAGES_BASE_PATH = base;
      const config = webpackConfig({ mode: 'production' });
      assert.equal(config.output.publicPath, expected);
      const defines = config.plugins.find((plugin) => plugin.definitions);
      assert.equal(JSON.parse(defines.definitions.APP_BASE_PATH), expected);
      assert.equal(defines.definitions.__IS_DEV__, 'false');
    }
  } finally {
    if (previous === undefined) delete process.env.PAGES_BASE_PATH;
    else process.env.PAGES_BASE_PATH = previous;
  }
});

test('Pages packaging supplies every direct day URL and preserves prefixed asset references', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'music-calendar-pages-'));
  try {
    const build = path.join(directory, 'build');
    fs.mkdirSync(build);
    const html = '<html><script src="/a-music-calendar/main.test.js"></script></html>';
    fs.writeFileSync(path.join(build, 'index.html'), html);
    execFileSync(process.execPath, [preparationScript], { cwd: directory });
    assert.equal(fs.readFileSync(path.join(build, '404.html'), 'utf8'), html);
    for (let day = 1; day <= 24; day += 1) {
      assert.equal(fs.readFileSync(path.join(build, 'day', String(day), 'index.html'), 'utf8'), html);
    }
    assert.equal(fs.readdirSync(path.join(build, 'day')).length, 24);
    execFileSync(process.execPath, [preparationScript], { cwd: directory });
    assert.equal(fs.readFileSync(path.join(build, 'day', '1', 'index.html'), 'utf8'), html);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
