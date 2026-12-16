const assert = require('assert');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }]] });
const { mergeHistoryPage, getSelectableHistoryItems, isHistoryReadOnly } = require('../src/pages/workflow/WorkflowSettings/History/historyPaging');

const first = { id: 'i1', archived: true, activityHasMore: true, activityNextCursor: 'c1', works: [
  { workId: 'w1', startDate: '2026-01-01', workItems: [{ id: 'a', opinion: '同意' }] },
] };
const next = { id: 'i1', archived: true, activityHasMore: false, activityNextCursor: '', works: [
  { workId: 'w1', workItems: [{ id: 'a', opinion: '同意' }, { id: 'b', opinion: '批准' }] },
  { workId: 'w2', workItems: [] },
] };
const merged = mergeHistoryPage(first, next);
assert.strictEqual(merged.works.length, 2);
assert.deepStrictEqual(merged.works[0].workItems.map(item => item.id), ['a', 'b']);
assert.strictEqual(merged.works[0].startDate, '2026-01-01');
assert.strictEqual(merged.activityHasMore, false);
assert.strictEqual(first.works[0].workItems.length, 1);
assert.throws(() => mergeHistoryPage(first, { id: 'i2', works: [] }), /instance/);
assert.strictEqual(isHistoryReadOnly({ archived: true }), true);
assert.strictEqual(isHistoryReadOnly({ disabled: true }), true);
assert.deepStrictEqual(getSelectableHistoryItems([{ id: 'a', status: 3 }, { id: 'b', status: 4, archived: true }, { id: 'c', status: 2 }]).map(item => item.id), ['a']);
assert.deepStrictEqual(getSelectableHistoryItems([{ id: 'a', status: 3 }], true), []);
console.log('workflow history readonly and paging regression passed');
