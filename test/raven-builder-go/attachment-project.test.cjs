const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./load-module.cjs');

test('Raven upload and preview use the same explicit selected organization header', async () => {
  const { createAttachmentRequests } = loadModule('src/components/Mingo/modules/HelpBot/attachmentRequests.js');
  const seen = [];
  const requests = createAttachmentRequests('6137808420880416', {
    upload: async (form, options) => { seen.push(options); return { fileId: 'file-1' }; },
    profile: async (body, options) => { seen.push(options); return { context: 'full preview' }; },
  });
  assert.deepEqual(await requests.upload({}), { fileId: 'file-1' });
  assert.deepEqual(await requests.profile(['file-1']), { context: 'full preview' });
  assert.deepEqual(seen.map(options => options.headersConfig['X-Project-Id']), ['6137808420880416', '6137808420880416']);
  assert.ok(seen.every(options => !options.ajaxOptions), 'must not replace existing authentication headers');
});
