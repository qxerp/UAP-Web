const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const parser = require('babylon');
const generator = require('babel-generator').default;
const _ = require('lodash');

// Execute the real initialization predicate without booting browser-only maps,
// telephone inputs or network clients imported by the rest of DataFormat.
const ast = parser.parse(fs.readFileSync(path.join(__dirname, '../src/components/newCustomFields/tools/DataFormat.js'), 'utf8'), {
  sourceType: 'module', plugins: ['jsx', 'objectRestSpread', 'classProperties', 'decorators', 'dynamicImport'],
});
let declaration;
function visit(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'FunctionDeclaration' && node.id.name === 'isRelateRecordWithStaticValue') declaration = generator(node).code;
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') visit(value);
  }
}
visit(ast.program);
assert.ok(declaration, 'real form initialization predicate is required');
const isStatic = new Function('_', `${declaration}; return isRelateRecordWithStaticValue;`)(_);

test('subtable import accepts parsed default arrays and JSON property order independently', () => {
  for (const defsource of [
    [{ cid: '', rcid: '', staticValue: ['row-A'] }],
    String.raw`[{"cid":"","rcid":"","staticValue":"[\"row-A\"]"}]`,
    String.raw`  [ { "staticValue": "[\"row-A\"]", "cid": "" } ] `,
    String.raw`[{"staticValue":"[\"row-A\"]"}]`,
  ]) {
    assert.equal(isStatic({ type: 29, advancedSetting: { defsource } }), true);
  }
});

test('missing, malformed and dynamic defaults do not crash or masquerade as static records', () => {
  for (const defsource of [undefined, null, false, 12, {}, [], 'broken', 'null', '[null]', [{ cid: 'field', staticValue: '' }], [{ rcid: 'relation', cid: 'field', staticValue: 'fallback' }]]) {
    assert.equal(isStatic({ type: 29, advancedSetting: { defsource } }), false);
  }
  assert.equal(isStatic({ type: 2, advancedSetting: { defsource: [{ staticValue: 'text' }] } }), false);
});

test('import initialization prioritizes real static relation bindings without modifying imported values', () => {
  const imported = [
    { controlId: 'name', type: 2, value: 'aaa' },
    { controlId: 'product', type: 29, value: '[{"sid":"row-B","name":"B"}]', advancedSetting: { defsource: [{ cid: '', staticValue: ['row-A'] }] } },
    { controlId: 'derived', type: 30, value: 'B' },
  ];
  const original = JSON.stringify(imported);
  const ordered = imported.filter(isStatic).concat(imported.filter(c => !isStatic(c)));
  assert.deepEqual(ordered.map(c => c.controlId), ['product', 'name', 'derived']);
  assert.equal(ordered[0].value, '[{"sid":"row-B","name":"B"}]');
  assert.equal(JSON.stringify(imported), original);
});
