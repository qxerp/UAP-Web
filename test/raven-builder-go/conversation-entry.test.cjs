const assert = require('node:assert/strict');
const test = require('node:test');
const React = require('react');
const ReactDOM = require('react-dom');
const { act, Simulate } = require('react-dom/test-utils');
const jsdom = require('jsdom');
const { loadReactModule } = require('./render-module.cjs');
const Builder = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;

test('chat handoff resumes saved journeys and creates only for explicit build intent', async () => {
  for (const intent of ['resume', 'build']) {
    const document = jsdom.jsdom('<!doctype html><div id="root"></div>', { url: 'https://example.test' });
    const domWindow = document.defaultView;
    const values = new Map([['RAVEN_BUILDER_GO:SESSION:42:7', 'saved-session']]);
    Object.defineProperty(domWindow, 'localStorage', { value: { getItem: key => values.get(key) || '', setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) } });
    delete global.navigator;
    Object.assign(global, { window: domWindow, document, navigator: domWindow.navigator, HTMLElement: domWindow.HTMLElement, SVGElement: domWindow.SVGElement || domWindow.HTMLElement, Element: domWindow.Element, Node: domWindow.Node, requestAnimationFrame: cb => setTimeout(cb, 0), cancelAnimationFrame: clearTimeout, md: { global: { Account: { accountId: '42' } } } });
    domWindow.requestAnimationFrame = global.requestAnimationFrame;
    domWindow.cancelAnimationFrame = global.cancelAnimationFrame;
    let handoff;
    const calls = [];
    const saved = { sessionId: 'saved-session', revision: 1, state: 'CLARIFYING', currentQuestionIndex: 0, currentPlanVersion: 0, clarificationQuestions: [{ questionId: 'q', prompt: '谁来使用？' }], currentQuestion: { questionId: 'q', prompt: '谁来使用？' }, clarificationAnswers: [] };
    let current = saved;
    const api = {
      getSession: async id => { calls.push(['get', id]); return current; },
      createSession: async input => { calls.push(['create']); current = { ...saved, sessionId: input.sessionId, state: 'IDLE' }; return current; },
      submitMessage: async input => { calls.push(['submit', input.text]); current = { ...current, revision: 2, state: 'CLARIFYING' }; return current; },
      answerClarification: async input => { calls.push(['answer', input.answer, input.questionId]); current = { ...current, revision: current.revision + 1 }; return current; },
      subscribeEvents: () => () => {},
    };
    function Question(props) { handoff = props.onRequestBuild; return React.createElement('div', null, React.createElement('span', null, '统一输入'), props.interaction); }
    const root = document.getElementById('root');
    try {
      await act(async () => { ReactDOM.render(React.createElement(Builder, { questionView: React.createElement(Question), base: { projectId: '7' }, api }), root); });
      assert.deepEqual(calls, [], 'opening Raven leaves the saved draft inactive');
      assert.doesNotMatch(root.textContent, /谁来使用/);
      assert.match(root.textContent, /继续上次的应用搭建/);
      await act(async () => { await handoff('创建客户管理应用', intent); });
      if (intent === 'resume') {
        assert.deepEqual(calls, [['get', 'saved-session']]);
        assert.equal(values.get('RAVEN_BUILDER_GO:SESSION:42:7'), 'saved-session');
      } else {
        assert.deepEqual(calls.map(call => call[0]), ['create', 'submit']);
        assert.equal(calls[1][1], '创建客户管理应用');
        assert.notEqual(values.get('RAVEN_BUILDER_GO:SESSION:42:7'), 'saved-session');
      }
      assert.match(root.textContent, /谁来使用/);
      assert.match(root.textContent, /统一输入/);
      assert.equal(root.querySelectorAll('[role=tab]').length, 0);
      const answer = root.querySelector('[aria-label="澄清答案"]');
      answer.value = '销售团队';
      await act(async () => Simulate.change(answer));
      await act(async () => Simulate.click(root.querySelector('[aria-label="保存答案并查看下一题"]')));
      assert.deepEqual(calls[calls.length - 1], ['answer', '销售团队', 'q']);
    } finally {
      ReactDOM.unmountComponentAtNode(root);
      domWindow.close();
      for (const key of ['window', 'document', 'navigator', 'HTMLElement', 'SVGElement', 'Element', 'Node', 'requestAnimationFrame', 'cancelAnimationFrame', 'md']) delete global[key];
    }
  }
});

test('opening and closing the left workspace preserves plan and never executes creation', async () => {
 const { sessionFixture } = require('./fixtures.cjs');
 const TestUtils = require('react-dom/test-utils');
 const document = jsdom.jsdom('<!doctype html><div id="root"></div>', {url:'https://example.test'});
 const domWindow=document.defaultView;
 Object.defineProperty(domWindow,'localStorage',{value:{getItem:()=>'',setItem:()=>{},removeItem:()=>{}}});
 delete global.navigator;
 Object.assign(global,{window:domWindow,document,navigator:domWindow.navigator,HTMLElement:domWindow.HTMLElement,SVGElement:domWindow.HTMLElement,Element:domWindow.Element,Node:domWindow.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout,md:{global:{Account:{accountId:'42'}}}});
 domWindow.requestAnimationFrame=global.requestAnimationFrame;domWindow.cancelAnimationFrame=clearTimeout;
 const root=document.getElementById('root');let writes=0;
 function Question({interaction}) {return React.createElement('div',null,interaction,React.createElement('textarea',{'aria-label':'聊天输入框'}));}
 try {
  await act(async()=>{ReactDOM.render(React.createElement(Builder,{initialMode:'builder',initialState:sessionFixture(),disableAutoRestore:true,questionView:React.createElement(Question),api:{confirmPlan:()=>{writes+=1;}}}),root);});
  assert.equal(document.querySelector('[aria-label="应用搭建助手"]'),null);
  const launcher=()=>Array.from(root.querySelectorAll('button')).find(b=>b.textContent.includes('打开搭建助手'));
  await act(async()=>{TestUtils.Simulate.click(launcher());});
  assert.ok(document.querySelector('[aria-label="应用搭建助手"]'));
  assert.ok(root.querySelector('[aria-label="聊天输入框"]'));
  assert.match(document.body.textContent,/客户成功中心/);
  await act(async()=>{TestUtils.Simulate.click(document.querySelector('[aria-label="关闭应用搭建助手"]'));});
  assert.equal(document.querySelector('[aria-label="应用搭建助手"]'),null);
  await act(async()=>{TestUtils.Simulate.click(launcher());});
  assert.match(document.querySelector('[aria-label="应用搭建助手"]').textContent,/方案 v2/);
  assert.equal(writes,0);
 } finally {ReactDOM.unmountComponentAtNode(root);domWindow.close();for(const key of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame','md'])delete global[key];}
});

test('failed history restoration suspends the prior session instead of editing it', async () => {
 const {sessionFixture}=require('./fixtures.cjs');
 const document=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=document.defaultView;
 Object.defineProperty(win,'localStorage',{value:{getItem:()=>'',setItem:()=>{},removeItem:()=>{}}});
 delete global.navigator;Object.assign(global,{window:win,document,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.HTMLElement,Element:win.Element,Node:win.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout,md:{global:{Account:{accountId:'42'}}}});
 win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
 let pick;let writes=0;
 function Question(p){pick=p.onPickBuilderSession;return React.createElement('div',null,p.interaction);}
 const api={getSession:async()=>{throw Error('temporarily unavailable');},createSession:async()=>{writes+=1;},revisePlan:async()=>{writes+=1;},subscribeEvents:()=>()=>{}};
 const root=document.getElementById('root');
 try{
  await act(async()=>ReactDOM.render(React.createElement(Builder,{initialState:sessionFixture(),questionView:React.createElement(Question),api}),root));
  await act(async()=>{await pick('unavailable-session');});
  assert.match(root.textContent,/原搭建会话暂时无法读取/);
  assert.doesNotMatch(root.textContent,/客户成功中心|打开搭建助手/);
  assert.equal(writes,0);
 }finally{ReactDOM.unmountComponentAtNode(root);win.close();for(const key of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame','md'])delete global[key];}
});

test('resuming an unreadable saved session never silently creates a replacement', async()=>{
 const document=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=document.defaultView;
 Object.defineProperty(win,'localStorage',{value:{getItem:()=> 'saved-unavailable',setItem:()=>{},removeItem:()=>{}}});
 delete global.navigator;Object.assign(global,{window:win,document,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.HTMLElement,Element:win.Element,Node:win.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout,md:{global:{Account:{accountId:'42'}}}});
 win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
 let replacements=0;const root=document.getElementById('root');
 const api={getSession:async()=>{throw Error('authentication expired');},createSession:async()=>{replacements+=1;throw Error('authentication expired');}};
 try{
  await act(async()=>{ReactDOM.render(React.createElement(Builder,{questionView:React.createElement(({interaction})=>interaction),api}),root);});
  await act(async () => Simulate.click([...root.querySelectorAll('button')].find(button => button.textContent.includes('继续上次的应用搭建'))));
  assert.equal(replacements,0,'a failed read must retain original identity for retry');
 }finally{ReactDOM.unmountComponentAtNode(root);win.close();for(const key of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame','md'])delete global[key];}
});

test('completed build restores ordinary chat input and does not route questions to plan revision', async () => {
 const {sessionFixture}=require('./fixtures.cjs');
 for(const status of ['SUCCEEDED','PARTIAL_SUCCESS','CORE_BUILDING']){
  const document=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=document.defaultView;
  Object.defineProperty(win,'localStorage',{value:{getItem:()=>'',setItem:()=>{},removeItem:()=>{}}});
  delete global.navigator;Object.assign(global,{window:win,document,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.HTMLElement,Element:win.Element,Node:win.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout,md:{global:{Account:{accountId:'42'}}}});
  win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
  let props;function Question(p){props=p;return React.createElement('textarea',{disabled:p.conversationBusy,'aria-label':'聊天输入框'});}
  const root=document.getElementById('root');
  try{
   await act(async()=>ReactDOM.render(React.createElement(Builder,{initialMode:'builder',initialState:{...sessionFixture(),state:status},disableAutoRestore:true,questionView:React.createElement(Question),api:{}}),root));
   const active=status==='CORE_BUILDING';
   assert.equal(root.querySelector('textarea').disabled,active,status);
   if(!active)assert.equal(props.onConversationSend,undefined,'ordinary questions must return to HelpBot');
   assert.equal(typeof props.onRequestBuild,'function','explicit build intents remain supported');
  }finally{ReactDOM.unmountComponentAtNode(root);win.close();for(const key of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame','md'])delete global[key];}
 }
});

test('workspace reserves chat width even while drawer opening animation moves it offscreen',async()=>{
 const {sessionFixture}=require('./fixtures.cjs');const {Simulate}=require('react-dom/test-utils');
 const document=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=document.defaultView;
 Object.defineProperty(win,'localStorage',{value:{getItem:()=>'',setItem:()=>{},removeItem:()=>{}}});
 win.HTMLElement.prototype.getBoundingClientRect=function(){return {left:win.innerWidth-52,width:500,right:win.innerWidth+448,height:700,top:0,bottom:700};};
 delete global.navigator;Object.assign(global,{window:win,document,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.HTMLElement,Element:win.Element,Node:win.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout,md:{global:{Account:{accountId:'42'}}}});
 win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
 const insets=[];const styleProto=win.CSSStyleDeclaration.prototype;const originalSet=styleProto.setProperty;styleProto.setProperty=function(name,value,...args){if(name==='--raven-chat-inset')insets.push(String(value));return originalSet.call(this,name,value,...args);};
 const root=document.getElementById('root');try{
  await act(async()=>ReactDOM.render(React.createElement(Builder,{initialMode:'builder',initialState:sessionFixture(),disableAutoRestore:true,questionView:React.createElement(({interaction})=>React.createElement('div',null,interaction,React.createElement('textarea',{'aria-label':'右侧聊天'}))),api:{}}),root));
  await act(async()=>Simulate.click(Array.from(root.querySelectorAll('button')).find(b=>b.textContent.includes('打开搭建助手'))));
  const workspace=document.querySelector('[aria-label="应用搭建助手"]');assert.ok(workspace);assert.equal(insets[insets.length-1],'552px');assert.ok(root.querySelector('[aria-label="右侧聊天"]'));
 }finally{styleProto.setProperty=originalSet;ReactDOM.unmountComponentAtNode(root);win.close();for(const key of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame','md'])delete global[key];}
});

test('explicit build through the chat composer keeps uploaded files and shows a separate clarification answer field',async()=>{
 const document=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=document.defaultView;
 Object.defineProperty(win,'localStorage',{value:{getItem:()=>'',setItem:()=>{},removeItem:()=>{}}});delete global.navigator;
 Object.assign(global,{window:win,document,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.HTMLElement,Element:win.Element,Node:win.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout,md:{global:{Account:{accountId:'42'}}}});win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
 let start,resolve,submitted;const root=document.getElementById('root');const session={sessionId:'chat-only',revision:1,state:'IDLE',currentPlanVersion:0,currentQuestionIndex:0,clarificationQuestions:[],clarificationAnswers:[]};
 function Question(p){start=p.onRequestBuild;return React.createElement('div',null,p.interaction,React.createElement('textarea',{'aria-label':'统一聊天输入'}));}
 const api={createSession:async()=>session,subscribeEvents:()=>()=>{},submitMessage:input=>{submitted=input;return new Promise(r=>{resolve=r;});}};
 try{
  await act(async()=>ReactDOM.render(React.createElement(Builder,{initialMode:'builder',initialState:session,questionView:React.createElement(Question),api}),root));
  assert.equal(root.querySelector('[aria-label="应用需求"]'),null,'idle must use the bottom chat composer');assert.equal(root.querySelectorAll('textarea').length,1);
  await act(async()=>{start('根据 Excel 创建应用', 'build', [{fileId:'excel-owned',status:'uploaded'}]);});
  assert.deepEqual(submitted.fileIds,['excel-owned']);assert.equal(root.querySelectorAll('textarea').length,1);assert.doesNotMatch(root.textContent,/描述你想搭建的应用|分析需求$/);assert.match(root.textContent,/正在分析你的需求/);
  await act(async()=>resolve({...session,revision:2,state:'CLARIFYING',currentQuestion:{questionId:'q',prompt:'谁来使用？'},clarificationQuestions:[{questionId:'q',prompt:'谁来使用？'}]}));
  assert.match(root.textContent,/谁来使用/);assert.equal(root.querySelectorAll('textarea').length,2,'only chat plus the active answer field remain, never the initial requirement form');assert.equal(root.querySelector('[aria-label="应用需求"]'),null);
 }finally{ReactDOM.unmountComponentAtNode(root);win.close();for(const k of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame','md'])delete global[k];}
});
