const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const source = fs.readFileSync(require.resolve('../src/pages/worksheet/redux/actions/sheetview.js'), 'utf8');
const start = source.indexOf('export function getWorksheetSheetViewSummary()');
const end = source.indexOf('export function changeWorksheetSheetViewSummaryType', start);
async function run(fails) {
  const context = {
    Promise, summaryRequestVersion: 0,
    getLRUWorksheetConfig: () => '{}', getFilledRequestParams: x => x,
    worksheetAjax: { getFilterRowsReport: () => ({
      then(resolve, reject) { if (fails) reject(new Error('request failed')); else resolve([{ controlId: 'amount', value: 12 }]); return { then() {} }; },
    }) },
  };
  vm.createContext(context);
  vm.runInContext(source.slice(start, end).replace('export ', ''), context);
  const state = { sheet: { base: { worksheetId: 'sheet', viewId: 'view' }, sheetview: { sheetViewData: { rowsSummary: { types: { amount: 3 } } } }, filters: {}, quickFilter: [], navGroupFilters: [] } };
  const actions = [];
  await context.getWorksheetSheetViewSummary()(x => actions.push(x), () => state);
  assert.strictEqual(actions.length, fails ? 0 : 1);
  if (!fails) assert.strictEqual(actions[0].values.amount, 12);
}
(async () => { await run(false); await run(true); console.log('legacy deferred summary success/failure PASS'); })().catch(e => { console.error(e); process.exitCode = 1; });
