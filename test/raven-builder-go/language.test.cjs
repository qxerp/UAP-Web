const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('./load-module.cjs');

test('Raven sends selected UI language rather than chat text language', async () => {
  global.window = { __api_server__: { main: '/wwwapi/' }, localStorage: { getItem: () => '' }, md: { global: { Account: { accountId: '1' }, Config: { DefaultLang: 'zh-Hans' } } } };
  global.document = { cookie: 'i18n_langtag=en-US' };
  let sent;
  global.fetch = async (url, options) => { sent = options; return { json: async () => ({ code: 1 }) }; };
  const api = loadModule('src/api/mingo.js').default;
  await api.builderRequest({ path: 'Sessions', method: 'POST', body: { sessionId: 'language-test' } });
  assert.equal(sent.headers['Accept-Language'], 'en-US');
  global.document.cookie = '';
  window.md.global.Config.DefaultLang = 'ja';
  await api.builderRequest({ path: 'Sessions', method: 'POST', body: {} });
  assert.equal(sent.headers['Accept-Language'], 'ja');
});
