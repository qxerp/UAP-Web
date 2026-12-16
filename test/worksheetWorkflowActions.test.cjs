const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = async () => import('data:text/javascript;base64,' + Buffer.from(fs.readFileSync(path.join(__dirname, '../src/pages/workflow/components/SheetWorkflow/actionPermissions.js'), 'utf8')).toString('base64'));
test('approval actions require own pending assigned work, independently of administrator authority', async () => {
 const { getWorksheetWorkflowActions } = await load();
 const data = { accountId: 'other', workItem: { status: 'pending', assigned: true }, canManageCurrentWork: false };
 assert.deepEqual(getWorksheetWorkflowActions(data, 'me'), { canHandle: false, canManage: false });
 assert.deepEqual(getWorksheetWorkflowActions({ ...data, canManageCurrentWork: true }, 'me'), { canHandle: false, canManage: true });
 const own = { ...data, accountId: 'me' };
 assert.equal(getWorksheetWorkflowActions(own, 'me').canHandle, true);
 for (const item of [{ status: 'cancelled', assigned: true }, { status: 'pending', assigned: false }, { status: 'pending', assigned: true, hidden: true }]) {
  assert.equal(getWorksheetWorkflowActions({ ...own, workItem: item }, 'me').canHandle, false);
 }
 assert.equal(getWorksheetWorkflowActions(own, '').canHandle, false);
 assert.equal(getWorksheetWorkflowActions({ ...own, completed: true }, 'me').canHandle, false);
 assert.equal(getWorksheetWorkflowActions({ ...own, isCharge: true }, 'me').canManage, false);
});
