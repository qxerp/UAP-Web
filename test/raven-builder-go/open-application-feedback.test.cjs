const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadReactModule } = require('./render-module.cjs');

test('open-application loading is visible and independent of build-command busy state', () => {
  const Card = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/ApplicationCard.jsx').default;
  const buttons = props => renderToStaticMarkup(React.createElement(Card, {
    state: { state:'PARTIAL_SUCCESS' }, busy:true, ...props,
  })).match(/<button[^]*?<\/button>/g);
  const available = buttons({ opening:false }).find(value => value.includes('打开可用应用'));
  assert.ok(!available.includes('disabled'), 'a stale build-operation lock must not disable read-only opening');
  const opening = buttons({ opening:true }).find(value => value.includes('打开可用应用'));
  assert.match(opening, /ant-btn-loading/);
  assert.match(opening, /disabled/);
});

test('terminal application opening is not silently blocked by stale conversation processing', async () => {
  const ReactDOM=require('react-dom');const {act,Simulate}=require('react-dom/test-utils');const jsdom=require('jsdom');
  const {sessionFixture}=require('./fixtures.cjs');
  const document=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=document.defaultView;
  win.SVGElement=win.SVGElement||win.HTMLElement;
  const paths=[];win.navigateTo=path=>paths.push(path);
  delete global.navigator;
  Object.assign(global,{window:win,document,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.SVGElement,Element:win.Element,Node:win.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout});
  win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
  const Builder=loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;
  const root=document.getElementById('root');let calls=0,resolve;
  const state=sessionFixture({state:'PARTIAL_SUCCESS',processing:true});
  const Chat=({interaction})=>interaction;
  try {
    await act(async()=>ReactDOM.render(React.createElement(Builder,{initialMode:'builder',initialState:state,disableAutoRestore:true,api:{getSession:()=>{calls++;return new Promise(r=>{resolve=r;});}},questionView:React.createElement(Chat)}),root));
    const button=[...root.querySelectorAll('button')].find(b=>b.textContent==='打开可用应用');
    await act(async()=>{Simulate.click(button);Simulate.click(button);});
    assert.equal(calls,1,'opening must independently read server state instead of silently returning');
    assert.match(button.className,/ant-btn-loading/);
    await act(async()=>{resolve({...state,revision:8,processing:false,appId:'target-app'});});
    assert.deepEqual(paths,['/app/target-app']);
  } finally {
    ReactDOM.unmountComponentAtNode(root);win.close();
    for(const k of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame'])delete global[k];
  }
});
