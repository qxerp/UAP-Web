const assert = require('node:assert/strict');
const test = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadReactModule } = require('./render-module.cjs');
const Card = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/ApplicationCard.jsx').default;
const render = state => renderToStaticMarkup(React.createElement(Card, { state, onOpen: () => {}, onOpenApplication: () => {} }));
test('ready plan offers an explicit workspace launcher in chat', () => {
 const html=render({state:'PLAN_READY',currentPlanVersion:1});
 assert.match(html,/打开搭建助手/);
 assert.doesNotMatch(html,/确认方案并开始搭建/);
});
test('completed application links directly to app without relaunching builder', () => {
 const html=render({state:'SUCCEEDED',currentPlanVersion:1});
 assert.match(html,/打开应用/);
 assert.doesNotMatch(html,/打开搭建助手|继续搭建|查看搭建进度/);
});
test('partial success retains unfinished work and usable application entry', () => {
 const html=render({state:'PARTIAL_SUCCESS',currentPlanVersion:1});
 assert.match(html,/查看未完成任务/);
 assert.match(html,/打开可用应用/);
});
