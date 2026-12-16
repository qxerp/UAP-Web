const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('main_go exposes public publishing and preserves anonymous form contracts', () => {
  const header = read('src/components/worksheetConfigHeader/index.jsx');
  const action = read('src/pages/PublicWorksheet/action.js');
  const publicWorksheet = read('src/pages/PublicWorksheet/PublicWorksheet.jsx');

  assert.match(header, /^\s*\{ value: 'form', text: _l\('公开发布'\) \},/m);
  assert.match(action, /addRow\(\{[\s\S]*?worksheetId,\s*shareId,/);
  assert.match(action, /rules: data\.rules \|\| \[\]/);
  assert.match(publicWorksheet, /resolve\(info\)/);
  assert.doesNotMatch(publicWorksheet, /resolve\(data\)/);
});

test('main_go public query uses the anonymous response and generated query id', () => {
  const entry = read('src/pages/PublicQuery/index.jsx');
  const query = read('src/pages/PublicQuery/publicquery.jsx');
  const enablePanel = read('src/pages/publicWorksheetConfig/common/QueryEnablePanel.jsx');

  assert.doesNotMatch(entry, /sheetAjax\.getSwitchPermit/);
  assert.match(entry, /res\.sheetSwitchPermit \|\| \[\]/);
  assert.match(entry, /\(worksheet\.views \|\| \[\]\)\.find/);
  assert.match(query, /filterType: 1/);
  assert.match(enablePanel, /\.then\(queryId =>/);
  assert.match(enablePanel, /\/public\/query\/\$\{[\s\S]*queryInfo\.queryId/);
});

test('public form images accept the Go upload response shape', () => {
  const utils = read('src/pages/publicWorksheetConfig/utils.js');
  const logo = read('src/pages/publicWorksheetConfig/components/Logo.jsx');
  const appearance = read('src/pages/publicWorksheetConfig/common/AppearanceConfig.jsx');

  assert.match(utils, /export function getUploadedImageUrl/);
  assert.match(utils, /uploaded\.key \|\| uploaded\.filePath/);
  assert.match(logo, /getUploadedImageUrl\(file, response\)/);
  assert.match(appearance, /getUploadedImageUrl\(file, response\)/);
});
