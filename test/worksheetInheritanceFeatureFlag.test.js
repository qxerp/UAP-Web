const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { isWorksheetInheritanceEnabled } = require('../src/utils/worksheetInheritance');

test('worksheet inheritance is enabled only by strict boolean true', () => {
  assert.equal(isWorksheetInheritanceEnabled(), false);
  assert.equal(isWorksheetInheritanceEnabled({}), false);
  assert.equal(isWorksheetInheritanceEnabled({ global: { SysSettings: {} } }), false);
  assert.equal(
    isWorksheetInheritanceEnabled({ global: { SysSettings: { enableWorksheetInheritance: false } } }),
    false,
  );
  assert.equal(
    isWorksheetInheritanceEnabled({ global: { SysSettings: { enableWorksheetInheritance: 'true' } } }),
    false,
  );
  assert.equal(isWorksheetInheritanceEnabled({ global: { SysSettings: { enableWorksheetInheritance: 1 } } }), false);
  assert.equal(isWorksheetInheritanceEnabled({ global: { SysSettings: { enableWorksheetInheritance: true } } }), false);
  assert.equal(isWorksheetInheritanceEnabled({ global: { SysSettings: { enableWorksheetInheritance: true, worksheetInheritanceLicensed: true } } }), true);
});

test('private deployment settings persist the worksheet inheritance switch', () => {
  const source = fs.readFileSync(
    path.resolve(__dirname, '../src/pages/NewPrivateDeployment/Setting/App.jsx'),
    'utf8',
  );

  assert.match(source, /isWorksheetInheritanceEnabled/);
  assert.match(source, /updateSysSettings\(\{\s*enableWorksheetInheritance: !value\s*\}/);
  assert.match(source, /setEnabled\(!value\)/);
  assert.match(source, /md\.global\.SysSettings\.enableWorksheetInheritance = !value/);
  assert.match(source, /<WorksheetInheritance \/>/);
});
