const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const source = fs.readFileSync(require.resolve('../src/pages/worksheet/common/WorkSheetLeft/MoreOperation.jsx'), 'utf8');
const start = source.indexOf('const handleUpdateWorksheetStatus = props => {');
const end = source.indexOf('export default function MoreOperation', start);
assert(start >= 0 && end > start);
async function run(status, response, rejects = false) {
  const requests = [];
  const updates = [];
  const alerts = [];
  const context = {
    Promise,
    homeAppApi: { setWorksheetStatus: args => {
      requests.push(args);
      return rejects ? Promise.reject(new Error('save failed')) : Promise.resolve(response);
    } },
    alert: (...args) => alerts.push(args),
    _l: text => text,
  };
  vm.createContext(context);
  vm.runInContext(source.slice(start, end) + '\nthis.saveStatus = handleUpdateWorksheetStatus;', context);
  await context.saveStatus({ appId: 'app', appItem: { workSheetId: 'sheet', status }, sheetListActions: { updateSheetListAppItem: (id, args) => updates.push({ id, ...args }) } });
  await new Promise(resolve => setImmediate(resolve));
  assert.strictEqual(requests[0].status, status === 1 ? 2 : 1);
  assert.strictEqual(updates.length, response === true && !rejects ? 1 : 0);
  if (updates.length) assert.strictEqual(updates[0].status, status === 1 ? 2 : 1);
  if (rejects || response === false) assert.strictEqual(alerts.length, 1);
}
(async () => {
  await run(1, true);
  await run(2, true);
  await run(1, false);
  await run(1, false, true);
  console.log('Worksheet navigation visibility success/failure checks passed');
})().catch(error => { console.error(error); process.exitCode = 1; });
