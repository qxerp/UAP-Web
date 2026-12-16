const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const parser = require('babylon');
const generator = require('babel-generator').default;
const _ = require('lodash');
const moment = require('moment');

// Execute the unchanged form consumer. Extract whole declarations by AST so
// this test need not boot unrelated UI, network, map or telephone components.
function declaration(relative, name) {
  const filename = path.join(__dirname, '..', relative);
  const tree = parser.parse(fs.readFileSync(filename, 'utf8'), {
    sourceType: 'module', plugins: ['jsx', 'objectRestSpread', 'classProperties', 'decorators', 'dynamicImport'],
  });
  for (const statement of tree.program.body) {
    const node = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    if (node && node.type === 'ExpressionStatement' && node.expression.type === 'AssignmentExpression') {
      const target = node.expression.left;
      if (target.type === 'MemberExpression' && target.object.name === 'window' && target.property.name === name) {
        return `${generator(node).code}\nthis.${name} = window.${name};`;
      }
    }
    if (!node || node.type !== 'VariableDeclaration') continue;
    const item = node.declarations.find(entry => entry.id.name === name);
    if (item) return `${generator({ ...node, declarations: [item] }).code}\nthis.${name} = ${name};`;
  }
  throw new Error(`Missing native consumer declaration ${name} in ${filename}`);
}
function consumer() {
  const context = {
    _, moment, window: {},
    md: { global: { Account: { accountId: 'user-17', fullname: 'Operator', avatarMiddle: '/avatar.png', mobilePhone: '13800000000', email: 'operator@example.com' } } },
  };
  vm.createContext(context);
  const load = (file, names) => names.forEach(name => vm.runInContext(declaration(file, name), context));
  load('src/common/global.js', ['safeParse']);
  load('src/components/newCustomFields/tools/optionValue.js', ['parseOptionValue', 'activeOptions', 'isSameOptionSource', 'mapOptionDefaultValue']);
  load('src/components/newCustomFields/tools/config.js', ['TIME_UNIT']);
  load('src/components/newCustomFields/tools/utils.js', ['getCurrentValue']);
  load('src/components/newCustomFields/tools/DataFormat.js', ['formatTimeValue', 'parseStaticValue', 'getControlValue', 'getDynamicValue']);
  load('src/components/newCustomFields/tools/timeRange.js', ['clockMinutes', 'compareWithTime', 'parseAllowedTimeRange']);
  Object.assign(context, {
    checkRequired: () => '',
    isRelateRecordTableControl: () => false,
    FORM_ERROR_TYPE: { DATE_TIME: 'time', DATE: 'weekday' },
    FORM_ERROR_TYPE_TEXT: { time: 'time', weekday: 'weekday' },
  });
  load('src/components/newCustomFields/tools/DataFormat.js', ['onValidator']);
  load('src/pages/widgetConfig/util/data.js', ['formatControlsData']);
  return context;
}
const { getDynamicValue: resolve, onValidator, formatControlsData } = consumer();
const control = (type, sources, extra = {}) => ({
  controlId: 'target', type, ...extra,
  advancedSetting: { ...(extra.advancedSetting || {}), defsource: JSON.stringify(sources) },
});

test('native form applies text, numeric zero and false check-item defaults', () => {
  for (const [type, raw, expected] of [[2, 'Ready', 'Ready'], [6, '0', '0'], [8, '0', '0'], [36, '0', '0'], [36, '1', '1']]) {
    const saved = JSON.parse(JSON.stringify(control(type, [{ staticValue: raw }])));
    assert.equal(resolve([], saved), expected);
  }
});

test('native form resolves system member, phone, email and current dates', () => {
  const member = JSON.parse(resolve([], control(26, [{ cid: 'user-self' }])));
  assert.equal(member.length, 1);
  assert.equal(member[0].accountId, 'user-17');
  assert.equal(member[0].name, 'Operator');
  const self = JSON.stringify({ accountId: 'user-self' });
  assert.equal(resolve([], control(3, [{ staticValue: self }])), '13800000000');
  assert.equal(resolve([], control(5, [{ staticValue: self }])), 'operator@example.com');
  const originalNow = moment.now;
  try {
    moment.now = () => new Date(2026, 9, 29, 12, 34, 56).getTime();
    assert.equal(resolve([], control(15, [{ staticValue: '2' }])), '2026-10-29');
    assert.equal(resolve([], control(16, [{ staticValue: '2' }])), '2026-10-29 12:34:56');
  } finally { moment.now = originalNow; }
});

test('native form resolves same-record fields and concatenated text segments', () => {
  const fields = [{ controlId: 'amount', type: 6, value: '0' }];
  assert.equal(resolve(fields, control(6, [{ cid: 'amount' }])), '0');
  assert.equal(resolve(fields, control(2, [{ staticValue: 'Amount:' }, { cid: 'amount' }, { staticValue: ' units' }])), 'Amount:0 units');
  fields[0].value = '12';
  assert.equal(resolve(fields, control(6, [{ cid: 'amount' }])), '12');
});

test('native form resolves selected relation row values instead of stale target values', () => {
  const source = { controlId: 'amount', type: 6 };
  const relation = { controlId: 'customer', type: 29, relationControls: [source] };
  const target = control(6, [{ cid: 'amount', rcid: 'customer' }], { value: '99' });
  for (const value of ['0', '12']) {
    relation.value = JSON.stringify([{ sid: 'row-1', sourcevalue: JSON.stringify({ amount: value }) }]);
    assert.equal(resolve([relation], target), value);
  }
});

test('native selection defaults retain target option keys and map source labels', () => {
  const options = [{ key: 'target-ready', value: 'Ready' }, { key: 'target-done', value: 'Done' }];
  assert.equal(resolve([], control(11, [{ staticValue: 'target-ready' }], { options })), '["target-ready"]');
  assert.equal(resolve([], control(10, [{ staticValue: 'target-ready' }, { staticValue: 'target-done' }], { options })), '["target-ready","target-done"]');
  const source = { controlId: 'source-status', type: 11, options: [{ key: 'source-ready', value: 'Ready' }], value: '["source-ready"]' };
  assert.equal(resolve([source], control(11, [{ cid: 'source-status' }], { options })), '["target-ready"]');
});

test('native member defaults accept parsed bindings and cleared sources', () => {
  const member = JSON.parse(resolve([], control(26, [{ staticValue: { accountId: 'user-self' } }])));
  assert.equal(member.length, 1);
  assert.equal(member[0].accountId, 'user-17');
  assert.equal(resolve([], control(26, [])), '[]');
});

test('record date validation tolerates broken time settings without discarding good constraints', () => {
  const check = (allowtime, value = '2026-11-22 12:30:00', allowweek) =>
    onValidator({ item: { type: 16, value, advancedSetting: { allowtime, allowweek } } }).errorType;
  for (const setting of ['1', true, '09:00-', '09:00-25:00', '17:00-09:00', '']) {
    assert.equal(check(setting), '', String(setting));
  }
  assert.equal(check('1', '2026-11-22 12:30:00', '12345'), 'weekday');
  assert.equal(check(' 09:30-17:00 ', '2026-11-22 09:29:00'), 'time');
  assert.equal(check(' 09:30-17:00 ', '2026-11-22 09:30:00'), '');
  assert.equal(check('09:30-17:00', '2026-11-22 17:01:00'), 'time');
  assert.equal(check('00:00-24:00', '2026-11-22 23:59:00'), '');
});

test('saving field configuration does not send malformed allowed times back to the server', () => {
  const controls = ['1', ' 9:30-17:00 ', '00:00-24:00'].map(allowtime => ({ type: 16, advancedSetting: { allowtime } }));
  const result = formatControlsData(controls);
  assert.deepEqual(result.map(item => item.advancedSetting.allowtime), ['', '09:30-17:00', '00:00-24:00']);
  assert.equal(controls[0].advancedSetting.allowtime, '1');
});
