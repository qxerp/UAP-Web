const assert = require('node:assert/strict');
const test = require('node:test');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const React = require('react');
const ReactDOM = require('react-dom');
const {act, Simulate} = require('react-dom/test-utils');
const jsdom = require('jsdom');
// Compile the real HelpBot with only transport and unrelated visual widgets replaced.
async function helpBotWithTransport() {
 global._l = (key, ...args) => key.replace(/%([0-9]+)/g, (_, index) => args[index]);
 const root=path.resolve(__dirname,'../..');
 const result=await esbuild.build({absWorkingDir:root,entryPoints:['src/components/Mingo/modules/HelpBot/index.jsx'],bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom','antd','styled-components','prop-types'],plugins:[{name:'help-test-surfaces',setup(build){
  build.onResolve({filter:/^(src\/api\/mingo|.*\.png|.*(?:MessageList|Send|SuggestionList|MessageActions|HelpWelcome|HistoryDrawer))$/},args=>({path:args.path,namespace:'mock'}));
  build.onLoad({filter:/.*/,namespace:'mock'},args=>({contents:args.path==='src/api/mingo'?'export default new Proxy({}, {get:(_,key)=>(...args)=>global.__ravenMockApi[key](...args)});':args.path.endsWith('.png')?'export default "raven.png";':args.path.endsWith('HistoryDrawer')?'import React from "react";export default function History(p){return p.visible?React.createElement("button",{onClick:()=>p.onPickChat({chatId:"chat-b"})},"载入历史B"):null;}':args.path.endsWith('/Send')?'import React from "react";export default function Send(p){return React.createElement("button",{disabled:p.disabled,onClick:()=>p.onSend(global.__ravenSendText || "创建客户管理应用", global.__ravenSendExtra || {})},"发送需求");}':'import React from "react";export default React.forwardRef(function Widget(){return null;});',loader:'js'}));
 }}]});
 const loaded=new Module(path.join(root,'help-history-test.cjs'),module);loaded.filename=path.join(root,'help-history-test.cjs');loaded.paths=Module._nodeModulePaths(root);loaded._compile(result.outputFiles[0].text,loaded.filename);return loaded.exports.default;
}

test('builder launch is saved in chat and reopening loads that same chat without duplicates', async()=>{
 const Help=await helpBotWithTransport();
 const document=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=document.defaultView;const values=new Map();
 Object.defineProperty(win,'localStorage',{value:{getItem:k=>values.get(k)||'',setItem:(k,v)=>values.set(k,v)}});
 delete global.navigator;Object.assign(global,{window:win,document,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.HTMLElement,Element:win.Element,Node:win.Node,md:{global:{Account:{accountId:'42'}}},requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout});
 win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
 const saved=[];const reads=[];const picks=[];let builds=0;global.__ravenMockApi={saveRecord:async x=>{saved.push(x);},getChat:async x=>{reads.push(x);return {messages:saved[0].messages};}};
 const root=document.getElementById('root');
 try {
  await act(async()=>{ReactDOM.render(React.createElement(Help,{embedded:true,onRequestBuild:async()=>({sessionId:'builder-s1'})}),root);});
  await act(async()=>{Simulate.click(root.querySelector('button'));});
  assert.equal(saved.length,1);assert.equal(saved[0].messages[1].builderSessionId,'builder-s1');
  assert.equal(saved[0].messages[0].content,'创建客户管理应用');
  await act(async()=>ReactDOM.unmountComponentAtNode(root));
  await act(async()=>{ReactDOM.render(React.createElement(Help,{embedded:true,builderSessionId:'builder-s1'}),root);});
  assert.equal(reads.length,1);assert.equal(reads[0].chatId,saved[0].chatId);assert.equal(saved.length,1);
  await act(async()=>ReactDOM.unmountComponentAtNode(root));
  let resolveHistory;
  global.__ravenMockApi.getChat=()=>new Promise(resolve=>{resolveHistory=resolve;});
  await act(async()=>{ReactDOM.render(React.createElement(Help,{embedded:true,historyRequest:1,interaction:React.createElement('div',null,'当前需求'),onRequestBuild:async()=>{builds+=1;},onPickBuilderSession:async id=>picks.push(id)}),root);});
  await act(async()=>{Simulate.click(Array.from(root.querySelectorAll('button')).find(b=>b.textContent==='载入历史B'));});
  const send=Array.from(root.querySelectorAll('button')).find(b=>b.textContent==='发送需求');
  assert.equal(send.disabled,true);
  await act(async()=>{Simulate.click(send);});assert.equal(builds,0);
  await act(async()=>{resolveHistory({messages:[{role:'assistant',content:'第一个应用',builderSessionId:'a'},{role:'assistant',content:'第二个应用',builderSessionId:'b'}]});});
  assert.deepEqual(picks,['b']);
  await act(async()=>{ReactDOM.render(React.createElement(Help,{embedded:true,historyRequest:1,conversationBusy:true,navigationBusy:false,interaction:React.createElement('div',null,'已生成应用'),onPickBuilderSession:async id=>picks.push(id)}),root);});
  const previousLinks=Array.from(root.querySelectorAll('button')).filter(b=>b.textContent==='查看应用方案与状态');
  assert.equal(previousLinks[0].disabled,false,'completed/failed application state must not block navigation to prior applications');
  assert.equal(previousLinks.length,2,'both prior applications stay actionable in the conversation');
  await act(async()=>{Simulate.click(previousLinks[0]);});assert.deepEqual(picks,['b','a']);
  assert.equal(saved.length,1,'history hydration must never overwrite the selected chat');
 } finally {ReactDOM.unmountComponentAtNode(root);win.close();for(const k of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','md','requestAnimationFrame','cancelAnimationFrame','__ravenMockApi'])delete global[k];}
});

test('saved multi-round help can explicitly hand off its complete discussion to builder',async()=>{
 const Help=await helpBotWithTransport();const document=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=document.defaultView;
 Object.defineProperty(win,'localStorage',{value:{getItem:()=>'',setItem:()=>{},removeItem:()=>{}}});delete global.navigator;
 Object.assign(global,{window:win,document,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.HTMLElement,Element:win.Element,Node:win.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout,md:{global:{Account:{accountId:'42'}}}});
 win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
 let request;global.__ravenMockApi={getChat:async()=>({messages:[{role:'user',content:'帮我开发一个敏捷开发软件，来管理项目'},{role:'assistant',content:'先设计项目、迭代和任务'},{role:'user',content:'就从核心部分开始'}]})};
 const root=document.getElementById('root');try{
  await act(async()=>ReactDOM.render(React.createElement(Help,{embedded:true,historyRequest:1,onPickBuilderSession:async()=>{},onRequestBuild:async text=>{request=text;return null;}}),root));
  await act(async()=>Simulate.click(Array.from(root.querySelectorAll('button')).find(b=>b.textContent==='载入历史B')));
  const launcher=Array.from(root.querySelectorAll('button')).find(b=>b.textContent==='根据对话生成应用方案');assert.ok(launcher);
  await act(async()=>Simulate.click(launcher));assert.match(request,/敏捷开发软件/);assert.match(request,/核心部分/);assert.match(request,/项目、迭代和任务/);
 }finally{ReactDOM.unmountComponentAtNode(root);win.close();delete global.__ravenMockApi;for(const key of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame','md'])delete global[key];}
});


test('Raven attachments reach builder with authenticated file IDs while display text stays compact', async()=>{
 const Help=await helpBotWithTransport();const document=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=document.defaultView;
 Object.defineProperty(win,'localStorage',{value:{getItem:()=>'',setItem:()=>{},removeItem:()=>{}}});delete global.navigator;
 Object.assign(global,{window:win,document,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.HTMLElement,Element:win.Element,Node:win.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout,md:{global:{Account:{accountId:'42'}}}});
 win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
 global.__ravenSendExtra={context:'客户公司名称、税号',files:[{fileId:'owned-doc',name:'需求.docx',status:'uploaded'}]};let request,saved;
 global.__ravenMockApi={saveRecord:async x=>{saved=x;}};const root=document.getElementById('root');try{
  await act(async()=>ReactDOM.render(React.createElement(Help,{embedded:true,onRequestBuild:async (...args)=>{request=args;return {sessionId:'attachment-session'};}}),root));
  await act(async()=>Simulate.click([...root.querySelectorAll('button')].find(b=>b.textContent==='发送需求')));
  assert.match(request[0],/公司名称、税号/);assert.equal(request[2][0].fileId,'owned-doc');
  assert.match(saved.messages[0].content,/公司名称、税号/);assert.match(saved.messages[0].displayContent,/需求.docx/);assert.doesNotMatch(saved.messages[0].displayContent,/公司名称、税号/);assert.equal(saved.messages[0].files[0].fileId,'owned-doc');
 }finally{ReactDOM.unmountComponentAtNode(root);win.close();for(const key of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame','md','__ravenMockApi','__ravenSendExtra'])delete global[key];}
});

test('a product question exits the active wizard and sends a help-only request',async()=>{
 const Help=await helpBotWithTransport();const document=jsdom.jsdom('<div id="root"></div>',{url:'https://example.test'});const win=document.defaultView;
 Object.defineProperty(win,'localStorage',{value:{getItem:()=>'',setItem:()=>{},removeItem:()=>{}}});delete global.navigator;
 Object.assign(global,{window:win,document,navigator:win.navigator,HTMLElement:win.HTMLElement,SVGElement:win.HTMLElement,Element:win.Element,Node:win.Node,requestAnimationFrame:cb=>setTimeout(cb,0),cancelAnimationFrame:clearTimeout});win.requestAnimationFrame=global.requestAnimationFrame;win.cancelAnimationFrame=clearTimeout;
 global.__ravenSendText='自定义页面有哪些组件？';
 let received;
 let opened=false;
 global.__ravenMockApi={helpChat:request=>{received=request;request.onToken('查阅产品帮助');request.onClose();return ()=>{};}};
 const root=document.getElementById('root');
 try{
  await act(async()=>ReactDOM.render(React.createElement(Help,{embedded:true,interaction:React.createElement('p',null,'使用下方消息框'),onOpenQuestions:()=>{opened=true;},onRequestBuild:()=>{assert.fail('a product question must never launch the builder');}}),root));
  await act(async()=>Simulate.click([...root.querySelectorAll('button')].find(b=>b.textContent==='发送需求')));
  assert.equal(opened,true);
  assert.equal(received.helpOnly,true);
  assert.equal(received.messages.at(-1).content,'自定义页面有哪些组件？');
  assert.equal(received.onHandoff,undefined);
 }finally{ReactDOM.unmountComponentAtNode(root);win.close();for(const key of ['window','document','navigator','HTMLElement','SVGElement','Element','Node','requestAnimationFrame','cancelAnimationFrame','__ravenMockApi','__ravenSendText'])delete global[key];}
});
