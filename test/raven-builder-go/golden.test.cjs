const assert = require('node:assert/strict');
const test = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadReactModule } = require('./render-module.cjs');

const { createBuilderState } = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/model.js');
const { createWorkbenchController, synchronizeBuilderEvent } = loadReactModule(
  'src/components/Mingo/modules/RavenBuilderGo/controller.js',
);
const PlanWorkspace = loadReactModule(
  'src/components/Mingo/modules/RavenBuilderGo/components/PlanWorkspace.jsx',
).default;
const BuildProgress = loadReactModule(
  'src/components/Mingo/modules/RavenBuilderGo/components/BuildProgress.jsx',
).default;

const scenarios = [
  {
    slug: 'elderly-care', app: 'Elderly Care Hub', fileId: 'file-elderly-care-pdf',
    worksheets: ['resident', 'care-plan', 'service-order'], states: ['active', 'paused', 'discharged'],
    actions: ['schedule-visit', 'approve-plan'], workflow: 'visit-reminder', target: 'worksheet:service-order',
  },
  {
    slug: 'project-delivery', app: 'Project Delivery Control', fileId: 'file-project-delivery-xlsx',
    worksheets: ['project', 'milestone', 'task', 'risk'], states: ['backlog', 'doing', 'done'],
    actions: ['complete-task', 'escalate-risk', 'close-project'], workflow: 'risk-escalation', target: 'worksheet:risk',
  },
  {
    slug: 'customer-follow-up', app: 'Customer Follow-up Center', fileId: 'file-customer-follow-up-docx',
    worksheets: ['customer', 'opportunity', 'follow-up'], states: ['qualified', 'proposal', 'won', 'lost'],
    actions: ['advance-opportunity'], workflow: 'overdue-follow-up', target: 'worksheet:opportunity',
  },
  {
    slug: 'equipment-inspection', app: 'Equipment Inspection Ops', fileId: 'file-equipment-inspection-image',
    worksheets: ['equipment', 'inspection-plan', 'fault', 'repair'], states: ['reported', 'assigned', 'fixed', 'verified'],
    actions: ['verify-repair', 'raise-fault', 'start-inspection', 'isolate-equipment'], workflow: 'critical-fault-dispatch', target: 'worksheet:repair',
  },
];

function planFor(scenario, version) {
  const worksheets = scenario.worksheets.map((key, index) => ({
    logicalKey: `worksheet:${key}`,
    label: key,
    sectionKey: 'worksheets',
    fields: [
      { logicalKey: `field:${key}.name`, label: `${key} name`, dataType: 'TEXT', required: true },
      { logicalKey: `field:${key}.state`, label: `${key} state`, dataType: 'OPTION', required: true },
    ],
    relations: index === 0 ? [] : [{ logicalKey: `relation:${key}`, targetWorksheetRef: `worksheet:${scenario.worksheets[index - 1]}`, cardinality: 'ONE_TO_MANY' }],
    views: [{ logicalKey: `view:${key}`, label: `${key} view`, viewType: index % 2 ? 'KANBAN' : 'TABLE', fieldRefs: [`field:${key}.name`, `field:${key}.state`] }],
    lifecycle: index === scenario.worksheets.length - 1 ? { stateFieldRef: `field:${key}.state`, states: scenario.states } : { stateFieldRef: '', states: [] },
    sampleData: [{ recordKey: `${key}-sample`, values: [{ fieldRef: `field:${key}.name`, value: `${scenario.slug}-${key}` }] }],
  }));
  return {
    sessionId: `session-${scenario.slug}`,
    planVersion: version,
    parentVersion: version - 1,
    contentHash: `sha256:${scenario.slug}:v${version}`,
    overview: { applicationKey: scenario.slug, applicationName: scenario.app, description: scenario.slug, sectionKeys: ['overview', 'roles', 'worksheets', 'customPages', 'customActions', 'workflows', 'assistants'] },
    roles: [{ logicalKey: `role:${scenario.slug}`, label: `${scenario.slug} owner`, permissions: [] }],
    worksheets,
    customPages: [{ logicalKey: `page:${scenario.slug}`, label: `${scenario.app} dashboard`, sectionKey: 'customPages' }],
    customActions: scenario.actions.map(key => ({ logicalKey: `action:${key}`, label: key, targetRef: scenario.target })),
    workflows: [{ logicalKey: `workflow:${scenario.workflow}`, label: scenario.workflow, triggerRef: scenario.target }],
    assistants: [{ logicalKey: `application-helper:${scenario.slug}`, label: `${scenario.app} helper`, kind: 'APPLICATION_ASSISTANT', scopeRefs: [`worksheet:${scenario.worksheets[0]}`] }],
    structuralDiff: version === 2 ? [{ kind: 'VIEW', logicalKey: `view:${scenario.worksheets[0]}`, change: 'MODIFIED' }] : [],
    validation: { valid: true, findings: [] },
    createdAt: `2026-08-15T0${version}:00:00Z`,
  };
}

function sessionFor(scenario, overrides = {}) {
  const plans = [planFor(scenario, 1), planFor(scenario, 2)];
  return {
    sessionId: `session-${scenario.slug}`,
    revision: 5,
    state: 'PLAN_READY',
    currentQuestionIndex: 1,
    currentPlanVersion: 2,
    activeJobId: '',
    appId: '',
    scope: { accountId: 42, projectId: 7, ownerId: '42' },
    plans,
    updatedAt: '2026-08-15T05:00:00Z',
    ...overrides,
  };
}

test('four frontend goldens traverse real controller, monotonic model, plan workspace, build progress, and verified open URL', async t => {
  const fingerprints = new Set();
  for (const scenario of scenarios) {
    await t.test(scenario.slug, async () => {
      const calls = [];
      const navigations = [];
      let state = createBuilderState(sessionFor(scenario, {
        revision: 1, state: 'IDLE', currentQuestionIndex: 0, currentPlanVersion: 0, plans: [],
      }));
      let server = state;
      let confirmed = false;
      const finalPlan = planFor(scenario, 2);
      const pendingJob = {
        jobId: `job-${scenario.slug}`, sessionId: state.sessionId, planVersion: 2, planHash: finalPlan.contentHash,
        status: 'PENDING', state: 'CORE_BUILDING', retryGeneration: 0, availableActions: [],
        steps: scenario.worksheets.map((key, index) => ({ changeId: `${scenario.slug}-${index}`, phase: 'CORE', kind: 'WORKSHEET', logicalKey: `worksheet:${key}`, status: 'PENDING', resourceIds: [] })),
        updatedAt: '2026-08-15T06:00:00Z',
      };
      const succeededJob = {
        ...pendingJob,
        status: 'SUCCEEDED', state: 'SUCCEEDED',
        steps: pendingJob.steps.map((step, index) => ({ ...step, status: 'SUCCEEDED', resourceIds: [`resource-${scenario.slug}-${index}`] })),
        verification: { verified: true, findings: [] },
        updatedAt: '2026-08-15T07:00:00Z',
      };
      const api = {
        submitMessage: async input => {
          calls.push(['submit', input]);
          server = { ...state, revision: 2, state: 'ANALYZING', updatedAt: '2026-08-15T02:00:00Z' };
          return server;
        },
        answerClarification: async input => {
          calls.push(['answer', input]);
          server = { ...state, revision: 4, state: 'PLAN_READY', currentQuestionIndex: 1, currentQuestion: null, currentPlanVersion: 2, plans: [planFor(scenario, 1), finalPlan], updatedAt: '2026-08-15T04:00:00Z' };
          return server;
        },
        revisePlan: async input => {
          calls.push(['revise', input]);
          return { session: server, plan: finalPlan };
        },
        getSession: async () => server,
        confirmPlan: async input => {
          calls.push(['confirm', input]);
          confirmed = true;
          server = { ...server, revision: 6, state: 'CORE_BUILDING', activeJobId: pendingJob.jobId, updatedAt: '2026-08-15T06:00:00Z' };
          return pendingJob;
        },
        getJob: async () => (server.state === 'SUCCEEDED' ? succeededJob : pendingJob),
      };
      const controller = createWorkbenchController({
        api,
        getState: () => state,
        setState: next => { state = next; },
        storage: { getItem: () => '', setItem: () => {} },
        navigate: path => navigations.push(path),
      });

      await controller.submitRequirement({ text: `Build ${scenario.app}`, files: [{ fileId: scenario.fileId, status: 'uploaded' }, { id: 'browser-only', status: 'uploading' }] });
      assert.deepEqual(calls[0][1].fileIds, [scenario.fileId]);

      server = {
        ...state, revision: 3, state: 'CLARIFYING', currentQuestionIndex: 0,
        currentQuestion: { questionId: `question-${scenario.slug}`, prompt: 'Architecture choice?', required: true },
        clarificationQuestions: [{ questionId: `question-${scenario.slug}`, prompt: 'Architecture choice?', required: true }],
        updatedAt: '2026-08-15T03:00:00Z',
      };
      state = createBuilderState(server);
      await controller.answerClarification({ answer: 'approved', visibleQuestionId: server.currentQuestion.questionId, visibleQuestionIndex: 0 });
      state = createBuilderState(server);
      await controller.revise({ targetRef: scenario.target, instruction: `Revise ${scenario.target}` });
      assert.equal(calls.find(call => call[0] === 'revise')[1].targetRef, scenario.target);

      await controller.confirm();
      assert.equal(confirmed, true);
      assert.equal(calls.find(call => call[0] === 'confirm')[1].planHash, finalPlan.contentHash);

      server = { ...server, revision: 7, state: 'SUCCEEDED', appId: `app-${scenario.slug}`, updatedAt: '2026-08-15T07:00:00Z' };
      const synchronized = await synchronizeBuilderEvent({
        api,
        current: state,
        event: { eventId: `event-${scenario.slug}`, sessionId: state.sessionId, revision: 7, state: 'SUCCEEDED', eventType: 'job.succeeded', timestamp: '2026-08-15T07:00:00Z' },
      });
      assert.equal(synchronized.accepted, true);
      state = synchronized.state;
      await controller.openApplication();
      assert.deepEqual(navigations, [`/app/app-${scenario.slug}`]);

      const planHTML = renderToStaticMarkup(React.createElement(PlanWorkspace, { plan: finalPlan, activeSection: 'worksheets' }));
      scenario.worksheets.forEach(key => assert.match(planHTML, new RegExp(`>${key}<`)));
      const progressHTML = renderToStaticMarkup(React.createElement(BuildProgress, { job: succeededJob }));
      assert.match(progressHTML, /已完成/);
      succeededJob.steps.forEach(step => assert.match(progressHTML, new RegExp(step.logicalKey)));

      fingerprints.add(JSON.stringify({ worksheets: scenario.worksheets, states: scenario.states, actions: scenario.actions, workflow: scenario.workflow, relationCount: finalPlan.worksheets.reduce((sum, item) => sum + item.relations.length, 0) }));
    });
  }
  assert.equal(fingerprints.size, 4);
});
