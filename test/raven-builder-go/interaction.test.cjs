const assert = require('node:assert/strict');
const test = require('node:test');
const { loadReactModule } = require('./render-module.cjs');
const { planFixture, sessionFixture } = require('./fixtures.cjs');

const { createWorkbenchController, getWorkbenchAction, synchronizeBuilderEvent } = loadReactModule(
  'src/components/Mingo/modules/RavenBuilderGo/controller.js',
);
const { createBuilderApi } = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/api.js');

test('requirement orchestration exposes only authenticated uploaded file IDs to the API seam', async () => {
  const calls = [];
  let state = sessionFixture({ revision: 1, state: 'IDLE', plans: [], currentPlanVersion: 0, activeJobId: '' });
  const controller = createWorkbenchController({
    api: {
      submitMessage: async input => {
        calls.push(input);
        return { ...state, revision: 2, state: 'ANALYZING' };
      },
    },
    getState: () => state,
    setState: next => {
      state = next;
    },
  });
  await controller.submitRequirement({
    text: '搭建客户成功应用',
    files: [
      { fileId: 'file-authorized-1', name: 'requirements.pdf', status: 'uploaded' },
      { id: 'browser-only', name: 'still-uploading.xlsx', status: 'uploading' },
    ],
  });
  assert.deepEqual(calls[0], {
    sessionId: 'session-1',
    revision: 1,
    text: '搭建客户成功应用',
    fileIds: ['file-authorized-1'],
  });
});

test('supported Go message DTO receives the exact authenticated fileIds field', async () => {
  const calls = [];
  const api = createBuilderApi({
    request: async options => {
      calls.push(options);
      return { code: 1, state: 1, msg: 'ok', data: { sessionId: 'session-1' } };
    },
  });
  await api.submitMessage({
    sessionId: 'session-1',
    revision: 1,
    text: '搭建客户成功应用',
    fileIds: ['file-authorized-1'],
  });
  assert.deepEqual(calls[0].body, { revision: 1, text: '搭建客户成功应用', fileIds: ['file-authorized-1'] });
});

test('clarification saves the authoritative index and persists next/back review position by session', async () => {
  const saved = [];
  const storage = {
    getItem: () => '2',
    setItem: (key, value) => saved.push([key, value]),
  };
  let state = sessionFixture({
    state: 'CLARIFYING',
    revision: 4,
    currentQuestionIndex: 1,
    currentQuestion: { questionId: 'q2', prompt: '权限范围？' },
  });
  const calls = [];
  const controller = createWorkbenchController({
    storage,
    api: {
      answerClarification: async input => {
        calls.push(input);
        return { ...state, revision: 5, currentQuestionIndex: 2 };
      },
    },
    getState: () => state,
    setState: next => {
      state = next;
    },
  });
  assert.equal(controller.getReviewQuestionIndex(), 2);
  controller.setReviewQuestionIndex(0);
  await controller.answerClarification('本部门');
  assert.equal(calls[0].currentQuestionIndex, 1);
  assert.equal(calls[0].questionId, 'q2');
  assert.ok(saved.some(([key, value]) => key.includes('session-1') && value === '2'));
});

test('stale or invalid plans cannot be confirmed', () => {
  const current = planFixture();
  assert.deepEqual(getWorkbenchAction(sessionFixture(), current), {
    kind: 'CONFIRM',
    label: '确认方案并开始搭建',
    disabled: false,
  });
  assert.equal(getWorkbenchAction(sessionFixture({ revision: 8 }), planFixture({ planVersion: 1 })).disabled, true);
  assert.equal(getWorkbenchAction(sessionFixture(), planFixture({ validation: { valid: false, findings: [] } })).disabled, true);
});

test('resume and retry refresh session and job before sending a mutation', async () => {
  const calls = [];
  let state = sessionFixture({ state: 'INTERRUPTED' });
  const latestJob = {
    jobId: 'job-1',
    sessionId: 'session-1',
    planVersion: 2,
    planHash: 'plan-hash-2',
    status: 'INTERRUPTED',
    state: 'INTERRUPTED',
    retryGeneration: 0,
    availableActions: ['RESUME'],
    updatedAt: '2026-08-15T02:00:00Z',
  };
  const api = {
    getSession: async id => {
      calls.push(['getSession', id]);
      return state;
    },
    getJob: async id => {
      calls.push(['getJob', id]);
      return latestJob;
    },
    resumeJob: async input => {
      calls.push(['resumeJob', input]);
      return { ...latestJob, status: 'PENDING', state: 'CORE_BUILDING', availableActions: [], updatedAt: '2026-08-15T02:00:01Z' };
    },
    retryJob: async input => {
      calls.push(['retryJob', input]);
      return { ...latestJob, status: 'PENDING', state: 'ENHANCING', retryGeneration: 1, availableActions: [], updatedAt: '2026-08-15T02:00:02Z' };
    },
  };
  const controller = createWorkbenchController({ api, getState: () => state, setState: next => { state = next; } });
  await controller.resume();
  assert.deepEqual(calls.slice(0, 3).map(call => call[0]), ['getSession', 'getJob', 'resumeJob']);

  calls.length = 0;
  state = sessionFixture({ state: 'PARTIAL_SUCCESS' });
  latestJob.status = 'PARTIAL_SUCCESS';
  latestJob.state = 'PARTIAL_SUCCESS';
  latestJob.availableActions = ['RETRY'];
  await controller.retry();
  assert.deepEqual(calls.map(call => call[0]), ['getSession', 'getJob', 'retryJob']);
});

test('opening a completed application refreshes the authoritative session first', async () => {
  const calls = [];
  let state = sessionFixture({ state: 'SUCCEEDED', appId: 'old-app' });
  const controller = createWorkbenchController({
    api: {
      getSession: async () => {
        calls.push('getSession');
        return { ...state, revision: 8, appId: 'verified-app' };
      },
    },
    getState: () => state,
    setState: next => { state = next; },
    navigate: path => calls.push(path),
  });
  await controller.openApplication();
  assert.deepEqual(calls, ['getSession', '/app/verified-app']);
});

test('a delayed build event converges to a newer same-revision completed snapshot', async () => {
  const runningJob = {
    jobId: 'job-1',
    sessionId: 'session-1',
    planVersion: 2,
    planHash: 'plan-hash-2',
    status: 'RUNNING',
    state: 'CORE_BUILDING',
    retryGeneration: 0,
    updatedAt: '2026-09-07T07:40:00Z',
    availableActions: [],
    steps: Array.from({ length: 97 }, (_, index) => ({ status: index < 49 ? 'SUCCEEDED' : 'PENDING' })),
  };
  const current = sessionFixture({
    revision: 45,
    state: 'CORE_BUILDING',
    updatedAt: '2026-09-07T07:40:00Z',
    activeJob: runningJob,
    lastEventId: 'event-49',
    lastEventTimestamp: '2026-09-07T07:40:00Z',
  });
  const completedSession = sessionFixture({
    revision: 45,
    state: 'SUCCEEDED',
    updatedAt: '2026-09-07T07:47:42Z',
  });
  const completedJob = {
    ...runningJob,
    status: 'SUCCEEDED',
    state: 'SUCCEEDED',
    updatedAt: '2026-09-07T07:47:42Z',
    steps: runningJob.steps.map(step => ({ ...step, status: 'SUCCEEDED' })),
  };

  const result = await synchronizeBuilderEvent({
    api: {
      getSession: async () => completedSession,
      getJob: async () => completedJob,
    },
    current,
    event: {
      eventId: 'event-50',
      eventType: 'artifact.succeeded',
      sessionId: 'session-1',
      revision: 45,
      state: 'CORE_BUILDING',
      timestamp: '2026-09-07T07:40:01Z',
      payload: {},
    },
  });

  assert.equal(result.accepted, true);
  assert.equal(result.state.state, 'SUCCEEDED');
  assert.equal(result.state.activeJob.status, 'SUCCEEDED');
  assert.equal(result.state.activeJob.steps.filter(step => step.status === 'SUCCEEDED').length, 97);
  assert.equal(result.state.lastEventId, 'event-50');
});

test('question and builder persistence use isolated storage namespaces', () => {
  const keys = [];
  const storage = {
    getItem: key => {
      keys.push(key);
      return '';
    },
    setItem: key => keys.push(key),
  };
  const state = sessionFixture();
  const controller = createWorkbenchController({ storage, api: {}, getState: () => state, setState: () => {} });
  controller.getReviewQuestionIndex();
  controller.setReviewQuestionIndex(1);
  assert.ok(keys.every(key => key.startsWith('RAVEN_BUILDER_GO:')));
  assert.ok(keys.every(key => !key.includes('HELP')));
});

test('object revision rejects an editor bound to an older plan or another conversation', async () => {
  let calls = 0;
  const state = sessionFixture();
  const controller = createWorkbenchController({ api: { revisePlan: async () => { calls += 1; } }, getState: () => state, setState: () => {} });
  await assert.rejects(controller.revise({ targetRef: 'worksheet:customer', instruction: '增加等级', baseVersion: 1, sessionId: state.sessionId }), /方案已更新/);
  await assert.rejects(controller.revise({ targetRef: 'worksheet:customer', instruction: '增加等级', baseVersion: 2, sessionId: 'other' }), /会话已切换/);
  assert.equal(calls, 0);
});
