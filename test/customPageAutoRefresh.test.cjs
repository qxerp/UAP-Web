const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const esbuild = require('esbuild');
const filename = path.resolve(__dirname, '../src/pages/customPage/pageContent/autoRefresh.js');
const loaded = new Module(filename, module);
loaded._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { format: 'cjs' }).code, filename);
const { startPageAutoRefresh } = loaded.exports;
test('30 seconds repeatedly refreshes and cleanup cancels polling', () => {
  let callback, delay, cleared, count = 0;
  const stop = startPageAutoRefresh('30', () => count++, {
    setInterval(fn, ms) { callback = fn; delay = ms; return 7; },
    clearInterval(id) { cleared = id; },
  });
  assert.equal(delay, 30000);
  assert.equal(count, 0);
  callback(); callback();
  assert.equal(count, 2);
  stop();
  assert.equal(cleared, 7);
});
test('disabled and invalid intervals do not poll', () => {
  for (const value of [0, '0', undefined, null, '', -1, 'bad', Infinity]) {
    assert.equal(startPageAutoRefresh(value, () => assert.fail(), {
      setInterval() { assert.fail('disabled polling'); },
    }), undefined);
  }
});
