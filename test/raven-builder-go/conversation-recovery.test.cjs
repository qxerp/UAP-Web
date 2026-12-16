const test = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./load-module.cjs');
const { needsBuilderSnapshot } = loadModule('src/components/Mingo/modules/RavenBuilderGo/controller.js');

test('reopened idle analysis and clarification processing keep polling snapshots', () => {
  assert.equal(needsBuilderSnapshot({ sessionId:'s', state:'IDLE', processing:true }), true);
  assert.equal(needsBuilderSnapshot({ sessionId:'s', state:'CLARIFYING', processing:true }), true);
  assert.equal(needsBuilderSnapshot({ sessionId:'s', state:'CLARIFYING', finalizing:true }), true);
  assert.equal(needsBuilderSnapshot({ sessionId:'s', state:'CLARIFYING', processing:false }), false);
});

test('failed analysis retains uploaded file IDs for explicit retry after controller remount', async () => {
  const {createWorkbenchController}=loadModule('src/components/Mingo/modules/RavenBuilderGo/controller.js');
  const data=new Map();const storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  let state={sessionId:'s',revision:1,state:'IDLE',scope:{accountId:1,projectId:7,ownerId:'1'},plans:[],currentPlanVersion:0};
  let fail=true;
  const api={getSession:async()=>state,submitMessage:async()=>{if(fail)throw Error('model failed');return {...state,revision:2,state:'CLARIFYING'};}};
  const make=()=>createWorkbenchController({api,storage,getState:()=>state,setState:s=>{state=s;}});
  await assert.rejects(make().submitRequirement({text:'Care system',files:[{fileId:'owned',status:'uploaded'}]}));
  const reopened=make();assert.equal(reopened.getPendingRequirement().files[0].fileId,'owned');
  fail=false;await reopened.submitRequirement(reopened.getPendingRequirement());
  assert.equal(reopened.getPendingRequirement(),null);
});

test('confirmation loading belongs to confirm, not requirement summary', () => {
  const React=require('react');const {renderToStaticMarkup}=require('react-dom/server');
  const {loadReactModule}=require('./render-module.cjs');
  const Card=loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/ClarificationCard.jsx').default;
  const html=renderToStaticMarkup(React.createElement(Card,{question:{prompt:'Scope?',options:['A','B']},answer:'A',busy:true,nonBlocking:true,busyAction:'answer'}));
  const buttons=html.match(/<button[^]*?<\/button>/g)||[];
  assert.ok(buttons.find(b=>/确\s*认/.test(b)&&b.includes('ant-btn-loading')));
  assert.ok(buttons.find(b=>b.includes('生成需求文档')&&!b.includes('ant-btn-loading')));
});

test('retry input is scoped to owner and session and never replays automatically', () => {
  const { createConversationDrafts }=loadModule('src/components/Mingo/modules/RavenBuilderGo/conversationDrafts.js');
  const data=new Map();const storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const a=createConversationDrafts(storage,{sessionId:'s',scope:{accountId:1,projectId:7,ownerId:'1'}});
  a.save({text:'Build care system',files:[{fileId:'f',status:'uploaded'}]});
  assert.equal(a.read().files[0].fileId,'f');
  const b=createConversationDrafts(storage,{sessionId:'s',scope:{accountId:1,projectId:8,ownerId:'1'}});
  assert.equal(b.read(),null);
  a.clear();assert.equal(a.read(),null);
});

for (const operation of ['submit_message', 'record_clarification']) {
test(`closing and reopening during ${operation} restores polling and displays the resulting question`, async () => {
  const React=require('react');const ReactDOM=require('react-dom');const {act}=require('react-dom/test-utils');const jsdom=require('jsdom');
  const {loadReactModule}=require('./render-module.cjs');
  const doc=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=doc.defaultView;
  win.SVGElement = win.SVGElement || win.HTMLElement;
  const data=new Map([['RAVEN_BUILDER_GO:SESSION:42:7','s'], ['RAVEN_BUILDER_GO:QUESTION_INDEX:s','0']]);
  Object.defineProperty(win,'localStorage',{value:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}});
  delete global.navigator;
  Object.assign(global,{window:win,document:doc,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.HTMLElement,Element:win.Element,Node:win.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout,md:{global:{Account:{accountId:42}}}});
  win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
  const Builder=loadReactModule('src/components/Mingo/modules/RavenBuilderGo/index.jsx').default;
  const root=doc.getElementById('root');let done=false,mutations=0;
  const previous={questionId:'old',prompt:'Previous scope?',options:['A','B']};
  const next={questionId:'q',prompt:'Which care services?',options:['Home','Community']};
  const answering=operation==='record_clarification';
  const pending={sessionId:'s',revision:2,state:answering?'CLARIFYING':'IDLE',scope:{accountId:42,projectId:7,ownerId:'42'},processing:true,conversationOperation:operation,generationStatus:'RUNNING',currentPlanVersion:0,capabilities:{nonBlockingClarification:true},currentQuestionIndex:0,...(answering?{currentQuestion:previous,clarificationQuestions:[previous]}:{})};
  const api={getSession:async()=>done?{...pending,revision:4,state:'CLARIFYING',processing:false,conversationOperation:'',generationStatus:'',currentQuestionIndex:answering?1:0,currentQuestion:next,clarificationQuestions:answering?[previous,next]:[next],clarificationAnswers:answering?[{questionId:'old',answer:'A'}]:[]}:pending,subscribeEvents:()=>()=>{},submitMessage:async()=>{mutations++;}};
  const Chat=({interaction})=>interaction;
  const mount=()=>ReactDOM.render(React.createElement(Builder,{initialMode:'builder',base:{projectId:'7'},api,questionView:React.createElement(Chat)}),root);
  try{
    await act(async()=>{mount();});
    assert.match(root.textContent,/正在分析|正在生成/);
    await act(async()=>ReactDOM.unmountComponentAtNode(root));
    await act(async()=>{mount();});
    assert.match(root.textContent,/正在分析|正在生成/);
    done=true;
    await act(async()=>{await new Promise(resolve=>setTimeout(resolve,5200));});
    assert.match(root.textContent,/Which care services/);
    assert.match(root.querySelector('#clarification-title').textContent,/Which care services/);
    assert.equal(mutations,0,'restoring must not execute another model command');
  }finally{
    ReactDOM.unmountComponentAtNode(root);win.close();
    for(const key of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame','md'])delete global[key];
  }
});
}
