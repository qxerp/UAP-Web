const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
const Card = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/ClarificationCard.jsx').default;
const Summary = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/ConversationSummary.jsx').default;
const Review = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/RequirementReview.jsx').default;

// Missing translation calls or missing shipped English catalog entries must fail.
test('English clarification UI translates chrome without changing original user input', () => {
  const ctx = {};
  vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js', 'utf8'), ctx);
  const prior = global._l;
  global._l = (key, ...args) => (ctx.translations[key] || key).replace(/%([0-9]+)/g, (_, n) => args[n]);
  try {
    const card = renderToStaticMarkup(React.createElement(Card, { adaptive: true, nonBlocking: true, total: 5, question: { prompt: 'What types of work orders?', options: ['Internal maintenance'], required: true, recommendedAnswer: 'Internal maintenance' } }));
    assert.match(card, /Question 1 \/ 5/);
    assert.match(card, /View requirements summary/);
    assert.match(card, /Previous/);
    assert.match(card, /Anything else/);
    assert.doesNotMatch(card, /问题|查看需求摘要|上一个|其他情况|确认|跳过|推荐/);
    const summary = renderToStaticMarkup(React.createElement(Summary, { state: { originalText: '搭建工单、工序和交期管理', clarificationQuestions: [{ questionId: 'scope', prompt: 'Which business scope?' }] } }));
    assert.match(summary, /搭建工单、工序和交期管理/);
    assert.match(summary, /clarify the scope of your app/);
    assert.doesNotMatch(summary, /我有几个问题需要和你确认/);
  } finally { global._l = prior; }
});

test('English requirement confirmation translates all controls and keeps business values intact', () => {
  const ctx = {};
  vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js', 'utf8'), ctx);
  const prior = global._l;
  global._l = (key, ...args) => (ctx.translations[key] || key).replace(/%([0-9]+)/g, (_, n) => args[n]);
  try {
    const html = renderToStaticMarkup(React.createElement(Review, { requirement: { goal: 'Build a CRM', objects: [{key:'customer',label:'Customer'}], roles:[{key:'sales',label:'Sales'}] } }));
    assert.match(html, /Requirements summary/);
    assert.match(html, /Please confirm the app requirements/);
    assert.match(html, /Manage 1 object types and 1 roles/);
    assert.match(html, /Confirm requirements and generate plan/);
    assert.match(html, /Customer/);
    assert.doesNotMatch(html, /[\u3400-\u9fff]/);
  } finally { global._l = prior; }
});


test('conversation without pending questions does not claim clarification is needed', () => {
  const prior = global._l;
  global._l = key => key;
  try {
    const html = renderToStaticMarkup(React.createElement(Summary, { state: { originalText: 'Build a maintenance app', clarificationQuestions: [] } }));
    assert.match(html, /Build a maintenance app/);
    assert.doesNotMatch(html, /expertIntro|我有几个问题需要和你确认/);
  } finally { global._l = prior; }
});
