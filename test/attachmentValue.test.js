const assert = require('assert');
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'],
});
const { parseAttachmentValue } = require('../src/components/newCustomFields/widgets/Attachment/value');

assert.deepStrictEqual(parseAttachmentValue('null'), { attachments: [], knowledgeAtts: [], attachmentData: [] });
assert.deepStrictEqual(parseAttachmentValue('invalid-json'), { attachments: [], knowledgeAtts: [], attachmentData: [] });
assert.deepStrictEqual(parseAttachmentValue(JSON.stringify([{ fileID: 'f1' }])), {
  attachments: [],
  knowledgeAtts: [],
  attachmentData: [{ fileID: 'f1' }],
});
assert.deepStrictEqual(parseAttachmentValue(JSON.stringify({ attachments: [{ fileID: 'f2' }] })), {
  attachments: [{ fileID: 'f2' }],
  knowledgeAtts: [],
  attachmentData: [],
});

console.log('attachment value normalization regression passed');
