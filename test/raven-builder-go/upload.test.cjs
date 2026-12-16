const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const frontendRoot = path.resolve(__dirname, '../..');
const globalSource = fs.readFileSync(path.join(frontendRoot, 'src/common/global.js'), 'utf8');
const fileDriveSource = fs.readFileSync(path.join(frontendRoot, 'src/api/fileDrive.js'), 'utf8');

test('multipart uploads preserve FormData and disable jQuery serialization', () => {
  assert.match(globalSource, /paramObj\s+instanceof\s+FormData/);
  assert.match(globalSource, /if\s*\(!isFormData\s+&&\s+typeof paramObj !== 'string'\)/);
  assert.match(fileDriveSource, /ajaxOptions:\s*Object\.assign\(\{\},\s*options\.ajaxOptions/);
  assert.match(fileDriveSource, /processData:\s*false/);
  assert.match(fileDriveSource, /contentType:\s*false/);
});
