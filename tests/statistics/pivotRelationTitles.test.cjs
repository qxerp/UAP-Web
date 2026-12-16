const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const lodash = require('lodash');

test('authorized pivot titles are rendered as plain text, while legacy relation cells still decode', () => {
  const file = path.join(__dirname, '../../src/pages/Statistics/Charts/PivotTable/util.js');
  const source = fs.readFileSync(file, 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, '');
  const merge = vm.runInNewContext(`${source}\nmergeLinesCell`, {
    _: lodash,
    dealMaskValue: ({ value }) => value,
    isTimeControl: () => false,
    isAreaControl: () => false,
  });
  const cell = (caption, plain) =>
    merge(
      [{ customer: ['id'] }],
      [{ cid: 'customer', controlType: 29, relationTitlesOnly: plain }],
      { customer: { id: caption } },
      {},
    )[0].data[0];

  assert.equal(cell('false', true), 'false');
  assert.equal(cell('["甲"]', true), '["甲"]');
  assert.equal(cell('["甲"]', false)[0], '甲');
});
