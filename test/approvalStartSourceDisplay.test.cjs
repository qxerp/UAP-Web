const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
test('embedded approval start recovers only a matching source worksheet name', async () => {
  const code = fs.readFileSync(path.join(__dirname, '../src/pages/workflow/WorkflowSettings/EditFlow/ApprovalProcess/approvalProcessSource.js'), 'utf8');
  const { hydrateApprovalStartSource } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  const process = { startEventId: 'start', flowNodeMap: { start: { appId: 'sheet', appType: 9, name: '发起审批' } } };
  const result = hydrateApprovalStartSource(process, { appId: 'sheet', appName: '得到的-复制' });
  assert.equal(result.start.appName, '得到的-复制');
  assert.equal(process.flowNodeMap.start.appName, undefined);
  assert.equal(hydrateApprovalStartSource(process, { appId: 'other', appName: 'Other' }), process.flowNodeMap);
  assert.equal(hydrateApprovalStartSource(process, { appId: 'sheet' }), process.flowNodeMap);
});
