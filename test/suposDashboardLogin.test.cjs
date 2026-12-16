const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const esbuild = require('esbuild');

const code = esbuild.transformSync(fs.readFileSync(path.join(__dirname, '../src/util/supos.js'), 'utf8'), { format: 'cjs' }).code;
const projectId = '12345678901234567';
async function run({ protocol = 'https:', host = '172.30.0.247:8080', pathname = '/x-nocode/dashboard', meta = { Config: { SuposDashboardProjectId: projectId } }, ok = true } = {}) {
  const calls = [], saved = [], mod = { exports: {} };
  vm.runInNewContext(code, {
    module: mod, location: { protocol, pathname, origin: protocol + "//" + host },
    require: () => ({ getPssId: () => 'old-session', setPssId: token => saved.push(token) }),
    fetch: async (url, opts) => {
      calls.push({ url, opts });
      return { ok, json: async () => ({ code: 1, data: { accountResult: 1, sessionId: 'verified-session' } }) };
    },
  });
  const success = await mod.exports.loginSuposDashboard(meta);
  return { success, calls, saved };
}

test('anonymous HTTPS dashboard uses its prefix and exact configured project', async () => {
  const { success, calls, saved } = await run();
  assert.equal(success, true);
  assert.equal(calls.length, 1);
  const { url, opts } = calls[0];
  assert.equal(url, '/x-nocode/wwwapi/Login/SuposCookieLogin');
  assert.equal(opts.credentials, 'same-origin');
  assert.equal(opts.redirect, 'error');
  assert.equal(opts.headers.Authorization, 'old-session');
  assert.deepEqual(JSON.parse(opts.body), { projectId });
  assert.deepEqual(saved, ['verified-session']);
});

test('HTTP, existing sessions, unrelated pages and missing project skip exchange', async () => {
  for (const args of [{ protocol: 'http:' }, { pathname: '/x-nocode/login' }, { meta: { Config: {} } },
    { meta: { Config: { SuposDashboardProjectId: projectId }, Account: { accountId: '1' } } }]) {
    assert.deepEqual(await run(args), { success: false, calls: [], saved: [] });
  }
});

test('rejected exchange leaves normal login available', async () => {
  const { success, saved } = await run({ ok: false });
  assert.equal(success, false);
  assert.deepEqual(saved, []);
});

test('HTTP dashboard exchanges only on the exact configured origin', async () => {
  const meta = { Config: { SuposDashboardProjectId: projectId, SuposDashboardHttpOrigin: 'http://172.30.0.247:8080' } };
  const accepted = await run({ protocol: 'http:', meta });
  assert.equal(accepted.success, true);
  assert.equal(accepted.calls[0].url, '/x-nocode/wwwapi/Login/SuposCookieLogin');
  for (const host of ['172.30.0.247:8081', '172.30.0.248:8080']) {
    assert.equal((await run({ protocol: 'http:', host, meta })).calls.length, 0);
  }
});
