const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const entry of ['authWorkwx/index.js', 'sso/workweixin/index.js']) {
  test(`WeCom callback persists session on public top-level window: ${entry}`, () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/pages', entry), 'utf8');
    const calls = [...source.matchAll(/setPssId\(([^;]+)\);/g)];
    assert.ok(calls.length > 0);
    const helper = fs.readFileSync(path.join(__dirname, '../src/util/pssId.js'), 'utf8')
      .replace(/^import .*;\n/gm, '').replace(/export const /g, 'const ');
    for (const call of calls) {
      const cookies = [];
      const window = {
        navigator: { userAgent: 'Mozilla/5.0 wxwork' },
        setCookie: (...args) => cookies.push(args),
      };
      window.top = window.self = window;
      const context = { window, md: { global: { Config: { IsLocal: false, HttpOnly: false } } },
        location: { href: 'https://nocode.example.com/auth/workwx' }, sessionId: 'synthetic-session' };
      vm.runInNewContext(helper + '\n' + call[0], context);
      assert.equal(cookies[0]?.[0], 'x_pss_id');
      assert.equal(cookies[0]?.[1], 'synthetic-session');
    }
  });
}
