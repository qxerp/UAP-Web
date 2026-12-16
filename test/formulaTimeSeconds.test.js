const fs = require('fs');
const path = require('path');
const assert = require('assert');
const source = fs.readFileSync(path.join(__dirname, '../src/components/newCustomFields/tools/DataFormat.js'), 'utf8');
const start = source.indexOf('    // Numeric formulas interpret time controls');
const end = source.indexOf('\n    return parseFloat(', start);
assert(start >= 0 && end > start);
const convert = new Function('column', 'nullzero', source.slice(start, end));
for (const [value, expected] of [['05:13:00', 18780], ['05:13', 18780], ['00:00:00', 0], ['23:59:59', 86399]]) {
  assert.strictEqual(convert({ type: 46, value }, '1'), expected);
  assert.strictEqual(convert({ type: 30, sourceControlType: 46, value }, '1'), expected);
}
assert.strictEqual(convert({ type: 46, value: '' }, '1'), 0);
assert(Number.isNaN(convert({ type: 46, value: '25:00' }, '0')));
console.log('Formula time seconds checks passed');
