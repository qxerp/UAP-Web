const assert = require('node:assert/strict');
const test = require('node:test');
const { loadModule } = require('./load-module.cjs');

test('Selected dashboard organization takes precedence over stale worksheet and login scopes', () => {
  const { selectedBuilderProject } = loadModule('src/components/Mingo/modules/RavenBuilderGo/organizationScope.js');
  assert.equal(selectedBuilderProject({ projectId: '7' }, '1793539897909000'), '1793539897909000');
  assert.equal(selectedBuilderProject({ projectId: '22' }, ''), '22');
  assert.equal(selectedBuilderProject({ worksheetInfo: { projectId: '33' } }, ''), '33');
  assert.equal(selectedBuilderProject({}, ''), '');
  assert.equal(selectedBuilderProject({ projectId: '7' }, 'external'), 'external');
});

test('Builder freezes selected organization for requests and event reconnects', async () => {
  global.window = { localStorage: { getItem: () => '7' }, md: { global: { Account: { accountId: '42' } } } };
  global.document = { cookie: '' };
  const sent = [];
  const { createBuilderApi } = loadModule('src/components/Mingo/modules/RavenBuilderGo/api.js');
  const api = createBuilderApi({ projectId: '22', request: async options => {
    sent.push(options);
    return { code: 1, msg: 'ok', data: { sessionId: 's1' } };
  }, stream: options => { sent.push(options); return () => {}; } });
  await api.createSession({ sessionId: 's1' });
  await api.getSession('s1');
  const unsubscribe = api.subscribeEvents({ sessionId: 's1' });
  unsubscribe();
  assert.equal(sent.length, 3);
  for (const options of sent) assert.equal(options.projectId, '22');
});

test('Raw Builder HTTP sends explicit selected organization rather than login default', async () => {
  global.window = { localStorage: { getItem: key => key === 'currentProjectId' ? '22' : '' }, md: { global: { Account: { accountId: '42', projectId: '7' } } } };
  global.document = { cookie: '' };
  let sent;
  global.fetch = async (url, options) => { sent = options; return { json: async () => ({ code: 1 }) }; };
  const api = loadModule('src/api/mingo.js').default;
  await api.builderRequest({ path: 'Sessions', projectId: '33' });
  assert.equal(sent.headers['X-Project-Id'], '33');
});
