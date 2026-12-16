const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('business rule save converts option selections to Java-compatible IDs', () => {
  const code = fs.readFileSync(path.join(__dirname, '../src/pages/FormSet/components/columnRules/config.js'), 'utf8');
  const scope = { _: require('lodash'), safeParse: JSON.parse };
  vm.createContext(scope);
  vm.runInContext(code.slice(code.indexOf('export function normalizeRuleOptionFilters(items)'), code.indexOf('//过滤删除选项')).replace(/export /g, ''), scope);
  const filters = [{ isGroup: true, groupFilters: [9, 10, 11].map(dataType => ({ dataType, values: ['plain-id', '{"id":"selected-id","name":"员工已自评"}'] })) }];
  const result = JSON.parse(JSON.stringify(scope.formatValues(filters)));
  for (const condition of result[0].groupFilters) assert.deepEqual(condition.values, ['plain-id', 'selected-id']);
  assert.equal(filters[0].groupFilters[0].values[1], '{"id":"selected-id","name":"员工已自评"}');
});
