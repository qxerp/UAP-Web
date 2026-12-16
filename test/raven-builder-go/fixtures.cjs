function planFixture(overrides = {}) {
  return {
    sessionId: 'session-1',
    planVersion: 2,
    parentVersion: 1,
    contentHash: 'plan-hash-2',
    overview: {
      applicationName: '客户成功中心',
      description: '统一管理客户、商机和跟进任务',
      sectionKeys: ['sales'],
    },
    roles: [{ logicalKey: 'role:sales', label: '销售主管', permissions: [] }],
    worksheets: [
      {
        logicalKey: 'worksheet:customer',
        label: '客户',
        sectionKey: 'sales',
        fields: [
          { logicalKey: 'field:name', label: '客户名称', dataType: 'TEXT', required: true },
          { logicalKey: 'field:stage', label: '阶段', dataType: 'SELECT', required: true },
        ],
        relations: [{ logicalKey: 'relation:owner', targetWorksheetRef: 'worksheet:user', cardinality: 'MANY_TO_ONE' }],
        views: [{ logicalKey: 'view:active', label: '活跃客户', viewType: 'TABLE', fieldRefs: ['field:name'] }],
        lifecycle: { stateFieldRef: 'field:stage', states: ['新客户', '跟进中'] },
        sampleData: [],
      },
    ],
    customPages: [{ logicalKey: 'page:dashboard', label: '客户驾驶舱', sectionKey: 'sales' }],
    customActions: [{ logicalKey: 'action:follow', label: '创建跟进', targetRef: 'worksheet:customer' }],
    workflows: [{ logicalKey: 'workflow:remind', label: '跟进提醒', triggerRef: 'worksheet:customer' }],
    assistants: [{ logicalKey: 'assistant:sales', label: '销售助手', kind: 'APPLICATION', scopeRefs: ['worksheet:customer'] }],
    resourceCounts: {
      roles: 1,
      worksheets: 1,
      fields: 2,
      relations: 1,
      views: 1,
      customPages: 1,
      customActions: 1,
      workflows: 1,
      assistants: 1,
    },
    structuralDiff: [
      { kind: 'FIELD', logicalKey: 'field:stage', change: 'ADDED' },
      { kind: 'VIEW', logicalKey: 'view:active', change: 'UPDATED' },
    ],
    validation: { valid: true, findings: [] },
    createdAt: '2026-08-15T01:00:00Z',
    ...overrides,
  };
}

function sessionFixture(overrides = {}) {
  return {
    sessionId: 'session-1',
    revision: 7,
    state: 'PLAN_READY',
    currentQuestionIndex: 1,
    currentPlanVersion: 2,
    activeJobId: 'job-1',
    appId: 'app-1',
    scope: { accountId: 42, projectId: 7, ownerId: '42' },
    plans: [planFixture({ planVersion: 1, parentVersion: 0, contentHash: 'plan-hash-1' }), planFixture()],
    ...overrides,
  };
}

module.exports = { planFixture, sessionFixture };
