const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const esbuild = require('esbuild');
global._ = require('lodash');
global.File = { isPicture: ext => /^\.(png|jpg|jpeg|gif|webp)$/i.test(ext) };
const filename = path.resolve(__dirname, '../src/pages/worksheet/views/util.js');
const original = Module._load;
const mocks = { 'src/util': {}, 'src/pages/FormSet/util': {}, 'src/pages/FormSet/config': {}, 'worksheet/components/CellControls/renderText': () => '' };
let getRecordAttachments;
try {
  Module._load = function(name, ...args) { return Object.hasOwn(mocks, name) ? mocks[name] : original.call(this, name, ...args); };
  const mod = new Module(filename, module);
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  mod._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { format: 'cjs' }).code, filename);
  getRecordAttachments = mod.exports.getRecordAttachments;
} finally { Module._load = original; }
const file = { fileID: 'cover', fileExt: '.png', originalFileName: 'Cover', url: '/wwwapi/file/mdpic/cover.png', index: 0 };
test('gallery accepts uploaded envelope from unsaved/client row state', () => {
  const input = { attachments: [file], attachmentData: [], knowledgeAtts: [] };
  for (const value of [input, JSON.stringify(input), [file]]) {
    const result = getRecordAttachments(value);
    assert.equal(result.coverImage, '/wwwapi/file/mdpic/cover.png?imageView2/0/h/200');
    assert.equal(result.allAttachments[0].ext, '.png');
  }
  assert.equal(file.previewUrl, undefined, 'cover normalization must not change uploader state');
});
test('gallery preserves canonical file array support and empty values', () => {
  assert.equal(getRecordAttachments('[{"ext":".png","previewUrl":"/cover.png"}]').coverImage, '/cover.png?imageView2/0/h/200');
  assert.equal(getRecordAttachments('').coverImage, '');
});
