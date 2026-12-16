const assert = require('node:assert/strict');
const test = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadReactModule } = require('./render-module.cjs');

const BuildProgress = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/BuildProgress.jsx').default;
const ApplicationCard = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/ApplicationCard.jsx').default;
const { getWorkbenchAction } = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/controller.js');
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));

for (const verification of [undefined, { verified: false }, { verified: 'true' }, { verified: true, findings: ['资源缺失'] }]) {
  test(`resource completion does not invent readback or business acceptance: ${JSON.stringify(verification)}`, () => {
    const html = render(BuildProgress, { job: { status: 'SUCCEEDED', steps: [], verification } });
    assert.match(html, /资源生成已完成/);
    assert.match(html, /业务待验收/);
    assert.match(html, /资源读回尚未确认/);
    assert.match(html, /角色权限待验收/);
    assert.match(html, /审批办理待验收/);
    assert.match(html, /业务闭环待验收/);
    assert.doesNotMatch(html, /应用已验收|核心应用可用|资源读回已完成/);
  });
}

test('verified readback is shown independently of unexecuted business checks', () => {
  const html = render(BuildProgress, { job: { status: 'SUCCEEDED', steps: [], verification: { verified: true, findings: null } } });
  assert.match(html, /资源读回已完成/);
  assert.match(html, /业务待验收/);
  assert.doesNotMatch(html, /应用已验收|业务验收已通过/);
});

test('partial success never presents whole-application verification even with a contradictory verified flag', () => {
  const html = render(BuildProgress, { job: { status: 'PARTIAL_SUCCESS', verification: { verified: true }, steps: [] } });
  assert.match(html, /部分资源已生成/);
  assert.match(html, /部分资源尚未通过读回/);
  assert.match(html, /角色权限待验收/);
  assert.doesNotMatch(html, /核心应用可用|已保留通过验收|资源读回已完成/);
});

test('completed chat card exposes acceptance boundaries after the workspace closes', () => {
  const html = render(ApplicationCard, { state: { state: 'SUCCEEDED', activeJob: { status: 'SUCCEEDED', verification: { verified: true } } } });
  assert.match(html, /资源读回已完成/);
  assert.match(html, /业务待验收/);
  assert.match(html, /角色权限待验收/);
  assert.match(html, /打开应用/);
  assert.doesNotMatch(html, /直接进入使用|应用已验收/);
});

test('chat card does not borrow readback evidence from a different job status', () => {
  const html = render(ApplicationCard, { state: { state: 'PARTIAL_SUCCESS', activeJob: { status: 'SUCCEEDED', verification: { verified: true } } } });
  assert.match(html, /部分资源尚未通过读回/);
  assert.doesNotMatch(html, /资源读回已完成/);
});

test('completed application remains openable without claiming business acceptance', () => {
  const action = getWorkbenchAction({ state: 'SUCCEEDED' });
  assert.equal(action.kind, 'OPEN');
  assert.equal(action.disabled, false);
  assert.equal(action.label, '打开已生成应用');
});

test('failed and running jobs cannot present a generated application as business-ready', () => {
  for (const status of ['RUNNING', 'INTERRUPTED', 'FAILED']) {
    const html = render(BuildProgress, { job: { status, verification: { verified: true }, steps: [] } });
    assert.doesNotMatch(html, /资源读回已完成|业务验收已通过/);
  }
});
