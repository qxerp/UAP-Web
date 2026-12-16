const test = require('node:test');
const assert = require('node:assert/strict');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
const { queryBusiness, questionsForSheet, questionBatch, mixQuestions } = loadReactModule('src/components/Mingo/modules/HelpBot/businessQuestions.js');
const t = (s, ...args) => s.replace(/%(\d+)/g, (_, n) => args[n]);
const viewFilter = { controlId: 'region', filterType: 2, value: 'north' };
const sheet = { worksheetId: 'offers', appId: 'hr', name: 'Offer申请',
  views: [{ viewId: 'all', name: '招聘组', filters: [viewFilter], showControls: ['title', 'status', 'expires'] }],
  template: { controls: [
    { controlId: 'title', controlName: '候选人', type: 2, attribute: 1 },
    { controlId: 'status', controlName: '审批状态', type: 11, options: [{ key: 'pending', value: '待审批' }] },
    { controlId: 'expires', controlName: '到期日期', type: 15 },
    { controlId: 'salary', controlName: '薪资状态', type: 11, options: [{ key: 'draft', value: '草稿' }] },
  ] },
};
const pool = questionsForSheet(sheet, 'all', t);
const pending = pool.find(q => q.scope === '审批状态 = 待审批');
const query = (res, override = {}) => queryBusiness(pending, 'hr', {
  getWorksheetInfo: async () => sheet, getFilterRows: async () => res, ...override,
}, t);
test('suggestions retain actual option and relative date IDs, visible columns and saved view filters', () => {
  assert.deepEqual(pending.filterControls[0], { isGroup: true, spliceType: 1, groupFilters: [viewFilter] });
  assert.deepEqual(pending.filterControls[1].values, ['pending']);
  assert.ok(pool.some(q => q.filterControls.some(f => f.controlId === 'expires' && f.dateRange === 9)));
  assert.ok(pool.every(q => !q.text.includes('薪资') && !q.columns.some(c => c.controlId === 'salary')));
  const combined = mixQuestions([pool, questionsForSheet({ ...sheet, worksheetId: 'orders', name: '订单' }, '', t)]);
  assert.notEqual(combined[0].worksheetId, combined[1].worksheetId);
  assert.ok(questionBatch(combined, 1).every(q => !questionBatch(combined, 0).includes(q)));
});
test('the total, titles and decoded option labels come from the authorized row request', async () => {
  const data = Array.from({ length: 8 }, (_, i) => ({ rowid: String(i), title: '应聘记录', status: '["pending"]' }));
  const result = await query(null, { getFilterRows: async args => {
    assert.equal(args.appId, 'hr'); assert.equal(args.viewId, 'all'); assert.equal(args.notGetTotal, false);
    assert.deepEqual(args.filterControls, pending.filterControls);
    return { resultCode: 1, count: 19, data };
  } });
  assert.equal(result.count, 19); assert.equal(result.rows.length, 8);
  assert.deepEqual(result.rows[0], { id: '0', title: '应聘记录', cells: ['待审批'] });
});
test('zero, denied, stale metadata and an unknown total remain distinct', async () => {
  assert.equal((await query({ resultCode: 1, count: 0, data: [] })).count, 0);
  await assert.rejects(() => query({ resultCode: 7, count: 0, data: [] }));
  await assert.rejects(() => query(null, { getWorksheetInfo: async () => ({ ...sheet, views: [] }) }));
  await assert.rejects(() => query({ resultCode: 1, data: [] }, { getFilterRowsTotalNum: async () => null }));
});
test('typed questions resolve a single explicit status and ask about ambiguous or additional constraints', () => {
  const { matchBusinessQuestion } = loadReactModule('src/components/Mingo/modules/HelpBot/businessQuestions.js');
  const other = { ...pending, scope: 'Offer状态 = 待发送', text: '待发送的Offer申请' };
  const questions = [pending, other];
  assert.equal(matchBusinessQuestion('目前待审批的Offer申请有多少份？', questions).selected, pending);
  const unclear = matchBusinessQuestion('目前待处理的Offer申请有多少份？', questions);
  assert.equal(unclear.selected, null);
  assert.deepEqual(unclear.candidates, questions);
  assert.equal(matchBusinessQuestion('上海本月待审批的Offer申请有多少份？', questions).selected, null);
});

test('an interrogative alone never routes an application or help question into worksheet scopes', () => {
  const { isRecordQuestion, matchBusinessQuestion } = loadReactModule('src/components/Mingo/modules/HelpBot/businessQuestions.js');
  for (const text of ['当前应用下有哪些角色', 'HR角色有哪些权限', '有哪些打印模板', '有哪些帮助渠道', 'Offer申请有哪些角色']) {
    assert.equal(isRecordQuestion(text, pool), false);
  }
  assert.deepEqual(matchBusinessQuestion('当前应用下有哪些角色', pool).candidates, []);
  assert.ok(isRecordQuestion('目前有多少份待审批的Offer申请', pool));
});
