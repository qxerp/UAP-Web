const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
test('approval card tolerates absent and malformed accounts', async () => {
  const code = fs.readFileSync(path.join(__dirname, '../src/pages/workflow/WorkflowSettings/EditFlow/Approval/accounts.js'), 'utf8');
  const { approvalAccounts } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  for (const value of [undefined, null, {}, 'bad', 1]) assert.deepEqual(approvalAccounts(value), []);
  const accounts = [{ type: 1, name: 'Admin' }];
  assert.deepEqual(approvalAccounts(accounts), accounts);
  assert.deepEqual(approvalAccounts([null, ...accounts, undefined]), accounts);
});
