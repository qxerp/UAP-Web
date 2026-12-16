const assert = require('node:assert/strict');
const test = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadReactModule } = require('./render-module.cjs');
const { planFixture, sessionFixture } = require('./fixtures.cjs');

const { createBuilderApi } = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/api.js');
const {
  createRequestFence,
  createWorkbenchController,
  getClarificationView,
  getWorkbenchAction,
  synchronizeBuilderEvent,
} = loadReactModule(
  'src/components/Mingo/modules/RavenBuilderGo/controller.js',
);

function render(Component, props) {
  return renderToStaticMarkup(React.createElement(Component, props));
}

test('interrupted planning displays the output-limit reason and retry instead of an endless spinner', () => {
  const RavenBuilderGo = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;
  const html = render(RavenBuilderGo, {
    initialMode: 'builder', disableAutoRestore: true,
    initialState: sessionFixture({ state: 'PLANNING', currentPlanVersion: 0, activeJobId: '', plans: [], finalizing: true, generationStatus: 'INTERRUPTED', generationFailure: 'MODEL_OUTPUT_LIMIT' }),
  });
  assert.match(html, /方案生成已中断/);
  assert.match(html, /模型输出超过长度上限/);
  assert.match(html, /继续生成/);
  assert.doesNotMatch(html, /ant-spin-spinning/);
});

test('message command sends the exact now-supported fileIds contract', async () => {
  const calls = [];
  const api = createBuilderApi({
    request: async options => {
      calls.push(options);
      return { code: 1, state: 1, msg: 'ok', data: sessionFixture({ revision: 8, state: 'ANALYZING' }) };
    },
  });
  await api.submitMessage({ sessionId: 'session-1', revision: 7, text: '搭建 CRM', fileIds: ['file-a', 'file-b'] });
  assert.deepEqual(calls[0].body, { revision: 7, text: '搭建 CRM', fileIds: ['file-a', 'file-b'] });
});

test('requirement submission refuses a non-authoritative acknowledgement', async () => {
  const original = sessionFixture({ revision: 1, state: 'IDLE', plans: [], currentPlanVersion: 0, activeJobId: '' });
  let state = original;
  const controller = createWorkbenchController({
    api: { submitMessage: async () => ({ ...original, sessionId: 'foreign', revision: 2, state: 'ANALYZING' }) },
    getState: () => state,
    setState: next => { state = next; },
  });
  await assert.rejects(
    controller.submitRequirement({ text: '搭建 CRM', files: [] }),
    /服务端未返回有效的会话确认/,
  );
  assert.equal(state, original);
});

test('Go clarification history is read-only and only the exact current question can be submitted', async () => {
  const q1 = { questionId: 'q1', prompt: '应用名称？', options: [] };
  const q2 = { questionId: 'q2', prompt: '谁可以查看？', options: ['本人', '全部'] };
  let state = sessionFixture({
    revision: 4,
    state: 'CLARIFYING',
    currentQuestionIndex: 1,
    currentQuestion: q2,
    clarificationQuestions: [q1, q2],
    clarificationAnswers: [{ questionId: 'q1', answer: '客户中心' }],
  });
  const calls = [];
  const controller = createWorkbenchController({
    api: { answerClarification: async input => { calls.push(input); return { ...state, revision: 5, state: 'PLANNING' }; } },
    getState: () => state,
    setState: next => { state = next; },
  });

  assert.deepEqual(getClarificationView(state, 0), { question: q1, answer: '客户中心', index: 0, isCurrent: false });
  await assert.rejects(
    controller.answerClarification({ answer: '客户中心', visibleQuestionId: 'q1', visibleQuestionIndex: 0 }),
    /只能提交当前待回答的问题/,
  );
  assert.equal(calls.length, 0);
  await controller.answerClarification({ answer: '全部', visibleQuestionId: 'q2', visibleQuestionIndex: 1 });
  assert.equal(calls[0].questionId, 'q2');
  assert.equal(calls[0].currentQuestionIndex, 1);
});

test('clarification review navigation rerenders even when the answer state does not change', async () => {
  delete global.window;
  delete global.document;
  const ReactDOM = require('react-dom');
  const TestUtils = require('react-dom/test-utils');
  const { act } = TestUtils;
  const jsdom = require('jsdom');
  const RavenBuilderGo = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;
  const document = jsdom.jsdom('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
  const domWindow = document.defaultView;
  const storageValues = new Map([
    ['RAVEN_BUILDER_GO:QUESTION_INDEX:session-1', '1'],
  ]);
  Object.defineProperty(domWindow, 'localStorage', {
    value: {
      getItem: key => storageValues.get(key) || '',
      setItem: (key, value) => storageValues.set(key, String(value)),
      removeItem: key => storageValues.delete(key),
    },
  });
  global.window = domWindow;
  global.document = document;
  global.navigator = domWindow.navigator;
  global.HTMLElement = domWindow.HTMLElement;
  global.SVGElement = domWindow.SVGElement || domWindow.HTMLElement;
  global.Element = domWindow.Element;
  global.Node = domWindow.Node;
  global.requestAnimationFrame = callback => setTimeout(callback, 0);
  global.cancelAnimationFrame = timer => clearTimeout(timer);
  domWindow.requestAnimationFrame = global.requestAnimationFrame;
  domWindow.cancelAnimationFrame = global.cancelAnimationFrame;
  global.md = { global: { Account: { accountId: '42' } } };
  const questions = [
    { questionId: 'q1', prompt: '第一个问题', options: [] },
    { questionId: 'q2', prompt: '第二个问题', options: [] },
    { questionId: 'q3', prompt: '当前问题', options: [] },
  ];
  const initialState = sessionFixture({
    state: 'CLARIFYING',
    currentQuestionIndex: 2,
    currentQuestion: questions[2],
    clarificationQuestions: questions,
    clarificationAnswers: [
      { questionId: 'q1', answer: '' },
      { questionId: 'q2', answer: '' },
    ],
    currentPlanVersion: 0,
    activeJobId: '',
    plans: [],
  });
  const root = document.getElementById('root');

  try {
    await act(async () => {
      ReactDOM.render(React.createElement(RavenBuilderGo, {
        initialMode: 'builder', initialState, disableAutoRestore: true,
      }), root);
    });
    assert.match(root.textContent, /第二个问题/);
    const previous = Array.from(root.querySelectorAll('button')).find(button => button.textContent.includes('上一个'));
    await act(async () => { TestUtils.Simulate.click(previous); });
    assert.match(root.textContent, /第一个问题/);

    storageValues.set('RAVEN_BUILDER_GO:QUESTION_INDEX:session-1', '1');
    await act(async () => {
      ReactDOM.unmountComponentAtNode(root);
      ReactDOM.render(React.createElement(RavenBuilderGo, {
        initialMode: 'builder', initialState, disableAutoRestore: true,
      }), root);
    });
    const current = Array.from(root.querySelectorAll('button')).find(button => button.textContent.includes('返回当前问题'));
    await act(async () => { TestUtils.Simulate.click(current); });
    assert.match(root.textContent, /当前问题/);
  } finally {
    ReactDOM.unmountComponentAtNode(root);
    domWindow.close();
    delete global.window;
    delete global.document;
    delete global.navigator;
    delete global.HTMLElement;
    delete global.SVGElement;
    delete global.Element;
    delete global.Node;
    delete global.requestAnimationFrame;
    delete global.cancelAnimationFrame;
  }
});

test('PLAN_READY event is accepted only after fresh session and complete plans are fenced in', async () => {
  const current = sessionFixture({ revision: 6, state: 'PLANNING', currentPlanVersion: 0, plans: [], activeJobId: '' });
  const authoritative = sessionFixture({ revision: 7, state: 'PLAN_READY', currentPlanVersion: 2, activeJobId: '' });
  delete authoritative.plans;
  const calls = [];
  const result = await synchronizeBuilderEvent({
    current,
    event: { eventId: 'event-7', eventType: 'plan.ready', sessionId: 'session-1', revision: 7, state: 'PLAN_READY', timestamp: '2026-08-15T03:00:00Z', payload: { planVersion: 2 } },
    api: {
      getSession: async (id, options) => { calls.push(['session', id, options.signal]); return authoritative; },
      getPlans: async (id, options) => { calls.push(['plans', id, options.signal]); return { session: authoritative, plans: sessionFixture().plans }; },
    },
    signal: { marker: 'latest' },
  });
  assert.equal(result.accepted, true);
  assert.deepEqual(calls.map(call => call[0]), ['session', 'plans']);
  assert.ok(calls.every(call => call[2].marker === 'latest'));
  assert.equal(result.state.lastEventId, 'event-7');
  assert.equal(result.state.plans.length, 2);
});

test('job transition event fetches and applies the job only through the Task13 reducer', async () => {
  const current = sessionFixture({ revision: 8, state: 'CORE_BUILDING' });
  const authoritative = { ...current, revision: 9, state: 'CORE_VERIFYING' };
  delete authoritative.plans;
  const job = {
    jobId: 'job-1', sessionId: 'session-1', planVersion: 2, planHash: 'plan-hash-2', status: 'RUNNING',
    state: 'CORE_VERIFYING', retryGeneration: 0, updatedAt: '2026-08-15T03:00:01Z', availableActions: [], steps: [],
  };
  const calls = [];
  const result = await synchronizeBuilderEvent({
    current,
    event: { eventId: 'event-9', eventType: 'verification.completed', sessionId: 'session-1', revision: 9, state: 'CORE_VERIFYING', timestamp: '2026-08-15T03:00:02Z', payload: {} },
    api: {
      getSession: async () => { calls.push('session'); return authoritative; },
      getJob: async () => { calls.push('job'); return job; },
    },
  });
  assert.equal(result.accepted, true);
  assert.deepEqual(calls, ['session', 'job']);
  assert.deepEqual(result.state.activeJob, job);
});

test('rejected event neither advances cursor nor triggers a resync', async () => {
  const current = sessionFixture({ revision: 8, state: 'CORE_BUILDING', lastEventId: 'event-8' });
  let requests = 0;
  const result = await synchronizeBuilderEvent({
    current,
    event: { eventId: 'event-x', eventType: 'job.succeeded', sessionId: 'foreign', revision: 99, state: 'SUCCEEDED' },
    api: { getSession: async () => { requests += 1; } },
  });
  assert.equal(result.accepted, false);
  assert.equal(result.state, current);
  assert.equal(requests, 0);
});

test('request fence aborts and invalidates every older restore or session switch', () => {
  const fence = createRequestFence();
  const first = fence.begin();
  const second = fence.begin();
  assert.equal(first.signal.aborted, true);
  assert.equal(first.isCurrent(), false);
  assert.equal(second.isCurrent(), true);
  fence.abort();
  assert.equal(second.signal.aborted, true);
  assert.equal(second.isCurrent(), false);
});

test('partial success offers unfinished tasks and verified app entry without auto-opening workspace', () => {
  delete global.window;
  const RavenBuilderGo = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;
  global.window = {
    innerWidth: 1024,
    localStorage: { getItem: () => '', setItem: () => {}, removeItem: () => {} },
    addEventListener: () => {}, removeEventListener: () => {},
  };
  global.md = { global: { Account: { accountId: '42' } } };
  const job = {
    jobId: 'job-1', sessionId: 'session-1', planVersion: 2, planHash: 'plan-hash-2', status: 'PARTIAL_SUCCESS',
    state: 'PARTIAL_SUCCESS', retryGeneration: 0, updatedAt: '2026-08-15T03:00:00Z', availableActions: ['RETRY'], steps: [],
  };
  const html = render(RavenBuilderGo, {
    initialMode: 'builder', initialState: sessionFixture({ state: 'PARTIAL_SUCCESS', activeJob: job }), disableAutoRestore: true,
  });
  assert.equal((html.match(/ant-btn-primary/g) || []).length, 1);
  assert.match(html, /查看未完成任务/);
  assert.doesNotMatch(html, /关闭应用搭建助手/);
  assert.match(html, /打开可用应用/);
  assert.equal(getWorkbenchAction(sessionFixture(), planFixture(), false, true).disabled, true);
});

test('interruption phase follows the durable checkpoint and plan counts derive from Go arrays', () => {
  delete global.window;
  const PhaseStepper = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/PhaseStepper.jsx').default;
  const PlanWorkspace = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/PlanWorkspace.jsx').default;
  const phases = render(PhaseStepper, { state: 'INTERRUPTED', interruptionCheckpoint: 'ENHANCING' });
  const plan = planFixture();
  delete plan.resourceCounts;
  const workspace = render(PlanWorkspace, { plan, activeSection: 'roles' });
  assert.match(phases, /<li[^>]*class="isActive"[^>]*>[\s\S]*?能力增强<\/span><\/li>/);
  assert.match(workspace, /角色与权限<\/span><strong>1<\/strong>/);
  assert.match(workspace, /服务端计划：1 项/);
});

test('single conversation and history dialog expose accessible regions', () => {
  delete global.window;
  const HistoryDrawer = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/HistoryDrawer.jsx').default;
  const history = render(HistoryDrawer, { visible: true, plans: sessionFixture().plans, currentVersion: 2 });
  assert.match(history, /aria-modal="true"/);
  assert.match(history, /tabindex="-1"/);

  delete global.window;
  const RavenBuilderGo = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;
  global.window = {
    innerWidth: 1024,
    localStorage: { getItem: () => '', setItem: () => {}, removeItem: () => {} },
    addEventListener: () => {}, removeEventListener: () => {},
  };
  global.md = { global: { Account: { accountId: '42' } } };
  const html = render(RavenBuilderGo, { initialState: sessionFixture(), disableAutoRestore: true });
  assert.doesNotMatch(html, /role="tab"|raven-builder-tab|raven-question-tab/);
  assert.match(html, /role="region" aria-label="Raven 对话"/);
});

test('history focus trap pulls a stray Tab focus back inside the modal dialog', () => {
  delete global.window;
  const { handleHistoryKeyDown } = loadReactModule(
    'src/components/Mingo/modules/RavenBuilderGo/components/HistoryDrawer.jsx',
  );
  let prevented = 0;
  let focused = '';
  const first = { focus: () => { focused = 'first'; } };
  const last = { focus: () => { focused = 'last'; } };
  global.document = { activeElement: { id: 'background-control' } };
  handleHistoryKeyDown(
    { key: 'Tab', shiftKey: false, preventDefault: () => { prevented += 1; } },
    { querySelectorAll: () => [first, last], focus: () => { focused = 'dialog'; } },
    () => {},
  );
  assert.equal(prevented, 1);
  assert.equal(focused, 'first');
});

test('new Q&A chat does not launch a new builder or stop background progress', async () => {
  delete global.window;
  delete global.document;
  const ReactDOM = require('react-dom');
  const TestUtils = require('react-dom/test-utils');
  const { act } = TestUtils;
  const jsdom = require('jsdom');
  const RavenBuilderGo = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;
  const document = jsdom.jsdom('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
  const domWindow = document.defaultView;
  const storageValues = new Map();
  Object.defineProperty(domWindow, 'localStorage', {
    value: {
      getItem: key => storageValues.get(key) || '',
      setItem: (key, value) => storageValues.set(key, String(value)),
      removeItem: key => storageValues.delete(key),
    },
  });
  global.window = domWindow;
  global.document = document;
  global.navigator = domWindow.navigator;
  global.HTMLElement = domWindow.HTMLElement;
  global.SVGElement = domWindow.SVGElement || domWindow.HTMLElement;
  global.Element = domWindow.Element;
  global.Node = domWindow.Node;
  global.requestAnimationFrame = callback => setTimeout(callback, 0);
  global.cancelAnimationFrame = timer => clearTimeout(timer);
  domWindow.requestAnimationFrame = global.requestAnimationFrame;
  domWindow.cancelAnimationFrame = global.cancelAnimationFrame;
  global.md = { global: { Account: { accountId: '42' } } };

  let resolveNew;
  let rejectNew;
  let unsubscribeCount = 0;
  const streams = [];
  const api = {
    createSession: ({ signal }) => new Promise((resolve, reject) => {
      resolveNew = resolve;
      rejectNew = reject;
      signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
    }),
    subscribeEvents: options => {
      streams.push(options);
      return () => { unsubscribeCount += 1; };
    },
  };
  const initialState = sessionFixture({
    revision: 7,
    state: 'IDLE',
    currentPlanVersion: 0,
    activeJobId: '',
    plans: [],
  });
  const root = document.getElementById('root');

  try {
    await act(async () => {
      ReactDOM.render(React.createElement(RavenBuilderGo, { initialState, api }), root);
      await Promise.resolve();
    });
    const newButton = Array.from(root.querySelectorAll('button')).find(button => button.textContent.includes('新会话'));
    await act(async () => {
      TestUtils.Simulate.click(newButton);
      await Promise.resolve();
    });
    assert.equal(resolveNew, undefined, 'new Q&A chat does not create a builder session');
    assert.doesNotMatch(root.textContent, /新会话问题/);
    assert.equal(unsubscribeCount, 0, 'the saved build can continue receiving background progress');

  } finally {
    if (rejectNew) rejectNew(Object.assign(new Error('cleanup'), { name: 'AbortError' }));
    ReactDOM.unmountComponentAtNode(root);
    domWindow.close();
    delete global.window;
    delete global.document;
    delete global.navigator;
    delete global.HTMLElement;
    delete global.SVGElement;
    delete global.Element;
    delete global.Node;
    delete global.requestAnimationFrame;
    delete global.cancelAnimationFrame;
  }
});
