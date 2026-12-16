const assert = require('node:assert/strict');
const test = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const cheerio = require('cheerio');
const { loadReactModule } = require('./render-module.cjs');
const { planFixture, sessionFixture } = require('./fixtures.cjs');

function render(Component, props) {
  return renderToStaticMarkup(React.createElement(Component, props));
}

test('plan renders seven categories, counts and explicit object revision actions', () => {
  const PlanWorkspace = loadReactModule(
    'src/components/Mingo/modules/RavenBuilderGo/components/PlanWorkspace.jsx',
  ).default;
  const html = render(PlanWorkspace, { plan: planFixture(), activeSection: 'worksheets' });
  for (const label of ['应用概览', '角色与权限', '工作表', '自定义页面', '自定义动作', '工作流', '应用助手']) {
    assert.match(html, new RegExp(label));
  }
  assert.match(html, /2 个字段/);
  assert.equal((html.match(/修改整体方案/g) || []).length, 1);
  assert.doesNotMatch(html, /type="checkbox"/);
  assert.match(html, /修改【客户】/);
});

test('plan counts remain truthful when projected from the authoritative plan body', () => {
  const PlanWorkspace = loadReactModule(
    'src/components/Mingo/modules/RavenBuilderGo/components/PlanWorkspace.jsx',
  ).default;
  const plan = planFixture();
  delete plan.resourceCounts;
  const html = render(PlanWorkspace, { plan, activeSection: 'worksheets' });
  assert.match(html, /2 个字段/);
  assert.match(html, /1 个关系/);
  assert.match(html, /1 个视图/);
});

test('worksheet details tolerate omitted or null nested collections from older plans', () => {
  const PlanWorkspace = loadReactModule(
    'src/components/Mingo/modules/RavenBuilderGo/components/PlanWorkspace.jsx',
  ).default;
  const plan = planFixture({ worksheets: [{ logicalKey: 'worksheet:legacy', label: '历史表', fields: null, relations: null, views: null }] });
  assert.doesNotThrow(() => render(PlanWorkspace, { plan, activeSection: 'worksheets' }));
  const html = render(PlanWorkspace, { plan, activeSection: 'worksheets' });
  assert.match(html, /0 个字段/);
  assert.match(html, /0 个关系/);
  assert.match(html, /0 个视图/);
});

test('clarification presents one current question with persisted progress and labelled navigation', () => {
  const ClarificationCard = loadReactModule(
    'src/components/Mingo/modules/RavenBuilderGo/components/ClarificationCard.jsx',
  ).default;
  const html = render(ClarificationCard, {
    question: {
      questionId: 'q2',
      dimension: '权限',
      prompt: '销售是否只能查看自己负责的客户？',
      required: true,
      options: ['仅本人', '本部门', '全部'],
      recommendedAnswer: '本部门',
    },
    currentIndex: 1,
    total: 4,
    answer: '本部门',
  });
  assert.match(html, /问题 2 \/ 4/);
  assert.match(html, /销售是否只能查看自己负责的客户/);
  const $ = cheerio.load(html);
  assert.equal($('h2').filter((index, node) => $(node).text().includes('销售是否只能查看自己负责的客户')).length, 1);
  assert.match(html, /aria-label="上一个澄清问题"/);
  assert.match(html, /aria-label="保存答案并查看下一题"/);
});

test('header, phase stepper, plan history and structural diff remain readable and accessible', () => {
  const BuilderHeader = loadReactModule(
    'src/components/Mingo/modules/RavenBuilderGo/components/BuilderHeader.jsx',
  ).default;
  const PhaseStepper = loadReactModule(
    'src/components/Mingo/modules/RavenBuilderGo/components/PhaseStepper.jsx',
  ).default;
  const HistoryDrawer = loadReactModule(
    'src/components/Mingo/modules/RavenBuilderGo/components/HistoryDrawer.jsx',
  ).default;
  const header = render(BuilderHeader, { session: sessionFixture(), activeMode: 'builder' });
  const phases = render(PhaseStepper, { state: 'ENHANCING' });
  const history = render(HistoryDrawer, {
    visible: true,
    plans: sessionFixture().plans,
    currentVersion: 2,
    selectedVersion: 1,
  });
  assert.match(header, /Raven/);
  assert.match(header, /问答与应用搭建助手/);
  assert.match(header, /alt="Raven"/);
  for (const label of ['需求分析', '需求澄清', '方案确认', '核心搭建', '能力增强', '资源校验']) {
    assert.match(phases, new RegExp(label));
  }
  assert.match(phases, /aria-current="step"/);
  assert.match(history, /版本历史/);
  assert.match(history, /v1/);
  assert.match(history, /v2/);
  assert.match(history, /结构差异/);
});

test('build progress tells partial, interrupted and completed truth from server projections', () => {
  const BuildProgress = loadReactModule(
    'src/components/Mingo/modules/RavenBuilderGo/components/BuildProgress.jsx',
  ).default;
  const interrupted = render(BuildProgress, {
    job: {
      status: 'INTERRUPTED',
      state: 'CORE_BUILDING',
      availableActions: ['RESUME'],
      steps: [{ changeId: 'c1', phase: 'CORE', kind: 'WORKSHEET', logicalKey: 'worksheet:customer', status: 'SUCCEEDED' }],
      projectedCounts: { completed: 1, total: 9 },
    },
  });
  const partial = render(BuildProgress, {
    job: {
      status: 'PARTIAL_SUCCESS',
      state: 'VERIFYING',
      availableActions: ['RETRY'],
      steps: [{ changeId: 'c2', phase: 'ENHANCEMENT', kind: 'WORKFLOW', logicalKey: 'workflow:remind', status: 'FAILED', message: '服务暂不可用' }],
      projectedCounts: { completed: 8, failed: 1, total: 9 },
      verification: { verified: false, findings: ['增强能力待重试'] },
    },
  });
  assert.match(interrupted, /搭建已中断/);
  assert.match(interrupted, /1 \/ 9/);
  assert.match(partial, /部分资源已生成/);
  assert.match(partial, /服务暂不可用/);
  assert.match(partial, /8 \/ 9/);
});

test('build progress counts persisted server steps when a count projection is absent', () => {
  const BuildProgress = loadReactModule(
    'src/components/Mingo/modules/RavenBuilderGo/components/BuildProgress.jsx',
  ).default;
  const html = render(BuildProgress, {
    job: {
      status: 'RUNNING',
      steps: [
        { changeId: 'c1', phase: 'CORE', kind: 'WORKSHEET', logicalKey: 'worksheet:customer', status: 'SUCCEEDED' },
        { changeId: 'c2', phase: 'CORE', kind: 'VIEW', logicalKey: 'view:active', status: 'RUNNING' },
      ],
    },
  });
  assert.match(html, /1 \/ 2/);
});

test('chat stays compact and exposes an explicit workspace launcher with live announcements', () => {
  global.window = {
    innerWidth: 1024,
    localStorage: { getItem: () => '', setItem: () => {} },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  global.md = { global: { Account: { accountId: '42' } } };
  const RavenBuilderGo = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;
  const html = render(RavenBuilderGo, {
    questionView: React.createElement(({ interaction }) => React.createElement('div', null, interaction, React.createElement('textarea', { 'aria-label': '统一输入框' }))),
    initialMode: 'builder',
    initialState: sessionFixture(),
    disableAutoRestore: true,
  });
  assert.match(html, /ravenBuilderGo--desktop/);
  assert.doesNotMatch(html, /ravenBuilderGo__stickyFooter|ravenBuilderGo--planning/);
  assert.match(html, /打开搭建助手/);
  assert.equal((html.match(/ant-btn-primary/g) || []).length, 1);
  assert.match(html, /role="status"/);
  assert.match(html, /aria-live="polite"/);
});

test('historical verification findings render Chinese descriptions in the readback area', () => {
  const BuildProgress = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/BuildProgress.jsx').default;
  const html = render(BuildProgress, { job: { status: 'PARTIAL_SUCCESS', steps: [], verification: { findings: ['missing binding: page:home'] } } });
  assert.match(html, /自定义页面“home”尚未生成/);
  assert.doesNotMatch(html, /missing binding/);
});

test('clarification allows an answer outside recommendations without preselecting one', () => {
  const Card = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/ClarificationCard.jsx').default;
  const $ = cheerio.load(render(Card, { question: { questionId: 'business', prompt: '业务模式？', options: ['B2B', 'B2C'], recommendedAnswer: 'B2B' }, nonBlocking: true }));
  assert.equal($('input[checked]').length, 0);
  assert.equal($('textarea[aria-label="补充或自定义答案"]').length, 1);
});

test('conversation summary shows saved context and exposes answer review', () => {
  const Summary = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/ConversationSummary.jsx').default;
  const html = render(Summary, { onReview: () => {}, state: { originalText: '创建客户关系系统', clarificationQuestions: [{ questionId: 'q', prompt: '谁使用？' }], clarificationAnswers: [{ questionId: 'q', answer: '销售主管' }] } });
  assert.match(html, /创建客户关系系统/);
  assert.match(html, /谁使用/);
  assert.match(html, /销售主管/);
  assert.match(html, /回顾回答/);
});

test('business groups do not hide plan categories and resource modifications carry stable refs', () => {
  const Workspace = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/PlanWorkspace.jsx').default;
  const plan = planFixture({ business: { sections: [{ key: 'sales', label: '销售管理' }] } });
  const html = render(Workspace, { plan, activeSection: 'worksheets' });
  assert.match(html, /角色与权限/);
  assert.match(html, /自定义页面/);
  assert.match(html, /销售管理/);
  assert.match(html, /修改【客户】/);
});

test('adaptive conversation shows requirement confirmation before any plan or creation action', () => {
  const Builder = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;
  const html = render(Builder, { initialMode: 'builder', disableAutoRestore: true, initialState: sessionFixture({ state: 'CLARIFYING', capabilities: { adaptiveClarification: true, nonBlockingClarification: true }, currentQuestion: null, clarificationQuestions: [], requirement: { goal: '销售闭环', assumptions: ['默认内部协作'], openQuestions: ['售后后续确认'] } }) });
  assert.match(html, /销售闭环/);
  assert.match(html, /默认内部协作/);
  assert.match(html, /售后后续确认/);
  assert.match(html, /确认需求，生成方案/);
  assert.doesNotMatch(html, /确认方案并开始搭建/);
});

test('unprefixed worksheet keys become canonical revision targets', () => {
  const Workspace = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/PlanWorkspace.jsx').default;
  const plan = planFixture({ worksheets: [{ logicalKey: 'customer', label: '客户' }] });
  const $ = cheerio.load(render(Workspace, { plan, activeSection: 'worksheets' }));
  assert.equal($('button[aria-label="修改【客户】"]').attr('data-target-ref'), 'worksheet:customer');
});
