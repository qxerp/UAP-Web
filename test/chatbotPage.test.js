const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../src/api/chatbotPage.js'), 'utf8');
const modulePromise = import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const page = () => ({ chatbotId: 'bot', version: 1, name: '助手', icon: '', welcomeMessage: '欢迎', description: '', presetQuestions: ['帮助'] });

test('page adapter forwards only app and chatbot identities through platform API', async () => {
  const { default: api } = await modulePromise;
  const oldApi = global.$;
  const calls = [];
  global.$ = { api: (...args) => { calls.push(args); return Promise.resolve(page()); } };
  try {
    const args = { appId: 'app', chatbotId: 'bot', accountId: 999, projectId: 999 };
    const options = { silent: true };
    const out = await api.getPage(args, options);
    assert.equal(out.chatbotId, 'bot');
    assert.deepEqual(calls, [['Chatbot', 'GetPage', { appId: 'app', chatbotId: 'bot' }, options]]);
    assert.equal(args.accountId, 999);
  } finally { global.$ = oldApi; }
});

test('page projection excludes management bodies and owns copied question arrays', async () => {
  const { normalizeChatbotPage } = await modulePromise;
  const input = { ...page(), prompt: 'private', remark: 'private', projectId: 7 };
  const out = normalizeChatbotPage(input, 'bot');
  assert.equal(out.prompt, undefined);
  assert.equal(out.remark, undefined);
  assert.equal(out.projectId, undefined);
  out.presetQuestions.push('new');
  assert.deepEqual(input.presetQuestions, ['帮助']);
});

test('mismatched or malformed page responses are refused', async () => {
  const { normalizeChatbotPage } = await modulePromise;
  for (const input of [null, { ...page(), chatbotId: 'foreign' }, { ...page(), version: 0 }, { ...page(), version: '1' }, { ...page(), name: '' }, { ...page(), presetQuestions: [''] }, { ...page(), presetQuestions: ['1', '2', '3', '4', '5'] }, { ...page(), presetQuestions: null }]) {
    assert.throws(() => normalizeChatbotPage(input, 'bot'));
  }
});
