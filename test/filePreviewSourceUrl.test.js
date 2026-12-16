require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }]],
});

const assert = require('assert');
const { Base64 } = require('js-base64');
const {
  getFilePreviewSourceUrl,
  buildKkFileViewUrl,
  isKkFileViewExt,
  resolveAttachmentPreviewSource,
} = require('../src/utils/filePreviewUrl');

assert.strictEqual(
  getFilePreviewSourceUrl('http://localhost:8881/wwwapi/file/mdoc/template.docx', 'localhost'),
  'http://host.docker.internal:8881/wwwapi/file/mdoc/template.docx',
);
assert.strictEqual(
  getFilePreviewSourceUrl('http://127.0.0.1:8881/wwwapi/file/mdoc/template.docx', '127.0.0.1'),
  'http://host.docker.internal:8881/wwwapi/file/mdoc/template.docx',
);
assert.strictEqual(
  getFilePreviewSourceUrl('https://nocode.example.com/wwwapi/file/mdoc/template.docx', 'nocode.example.com'),
  'https://nocode.example.com/wwwapi/file/mdoc/template.docx',
);

assert.strictEqual(isKkFileViewExt('xlsx'), true);
assert.strictEqual(isKkFileViewExt('.DOCX'), true);
assert.strictEqual(isKkFileViewExt('pdf'), false);

assert.strictEqual(
  resolveAttachmentPreviewSource({
    viewUrl: '/wwwapi/file/mdoc/view?id=1',
    sourceNode: { fileRealPath: '/wwwapi/file/mdoc/2026/a.xlsx', downloadUrl: '/wwwapi/file/mdoc/down?fileId=1' },
  }),
  '/wwwapi/file/mdoc/2026/a.xlsx',
);
assert.strictEqual(
  resolveAttachmentPreviewSource({
    viewUrl: '/wwwapi/file/mdoc/view?id=1',
    sourceNode: { url: '/wwwapi/file/mdoc/2026/b.docx', path: '/wwwapi/file/mdoc/view?id=1' },
  }),
  '/wwwapi/file/mdoc/2026/b.docx',
);

const officeUrl = buildKkFileViewUrl('/wwwapi/file/mdoc/2026/report.xlsx', {
  fileName: 'report',
  ext: 'xlsx',
  filePreviewApi: '/preview/onlinePreview',
  origin: 'http://localhost:30002',
  hostname: 'localhost',
});
const expectedSource = 'http://host.docker.internal:30002/wwwapi/file/mdoc/2026/report.xlsx';
assert.strictEqual(officeUrl, `/preview/onlinePreview?url=${encodeURIComponent(Base64.encode(expectedSource))}`);

const viewUrl = buildKkFileViewUrl('/wwwapi/file/mdoc/view?id=abc', {
  fileName: '合同',
  ext: 'docx',
  filePreviewApi: '/preview/onlinePreview',
  origin: 'https://nocode.example.com',
  hostname: 'nocode.example.com',
});
const expectedView =
  'https://nocode.example.com/wwwapi/file/mdoc/view?id=abc&fullfilename=' + encodeURIComponent('合同.docx');
assert.strictEqual(viewUrl, `/preview/onlinePreview?url=${encodeURIComponent(Base64.encode(expectedView))}`);

console.log('File preview source URL regression passed');
