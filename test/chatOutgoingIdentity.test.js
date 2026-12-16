const assert=require('assert');const path=require('path');const Module=require('module');
process.env.NODE_PATH=[path.resolve(__dirname,'..'),path.resolve(__dirname,'../src')].join(path.delimiter);Module._initPaths();
require('babel-register')({babelrc:false,presets:[['env',{modules:'commonjs'}],'stage-2']});
global._l=(v,...a)=>v.replace(/%(\d+)/g,(_,i)=>a[i]);global.md={global:{Account:{accountId:2,fullname:'Sender'}}};
global.localStorage={getItem:()=>null};
global.window={localStorage:global.localStorage};
const original=Module._load;Module._load=function(id,parent,main){
 if(id==='src/util')return{htmlDecodeReg:v=>v};if(id==='src/components/emotion/emotion')return{parse:v=>v};return original.call(this,id,parent,main);
};
let utils=require('../src/pages/chat/utils');
// Optional RED check against the committed implementation, without editing files.
if(process.env.CHAT_IDENTITY_BASELINE==='1') {
 const filename=path.resolve(__dirname,'../src/pages/chat/utils/index.js');
 const source=require('child_process').execFileSync('git',['show','HEAD:src/pages/chat/utils/index.js'],{encoding:'utf8'});
 const compiled=require('babel-core').transform(source,{babelrc:false,presets:[['env',{modules:'commonjs'}],'stage-2']}).code;
 const baseline=new Module(filename,module);baseline.filename=filename;baseline.paths=Module._nodeModulePaths(path.dirname(filename));baseline._compile(compiled,filename);utils=baseline.exports;
}
const actions=require('../src/pages/chat/redux/actions');
for(const self of [2,'2']) {
 md.global.Account.accountId=self;
 const raw={id:'m',from:'2',to:'3',uname:undefined,msg:{con:'hello'},time:new Date().toISOString(),isGroup:false};
 const projected=utils.formatNewSession(raw);
 assert.equal(String(projected.value),'3','outgoing session must belong to the peer, never self');
 assert.equal(projected.msg.con,'我: hello');
 assert.equal(raw.from,'2','projection must not mutate the raw socket envelope');
 const dispatched=[];
 const state={chat:{currentSession:{value:'3'},sessionList:[{value:'3',name:'Peer',msg:{con:''},top_info:{isTop:false}}],messages:{},currentSessionList:[],isWindow:false}};
 const dispatch=a=>typeof a==='function'?a(dispatch,()=>state):dispatched.push(a);
 dispatch(actions.newUserMessage({...raw,uname:'Sender'}));
 assert.equal(dispatched.filter(a=>a.type==='ADD_SESSION').length,0,'self echo must not create another row');
 const update=dispatched.find(a=>a.type==='SET_SESSION_LIST');
 assert.ok(update,'existing peer row must be updated');
 assert.equal(update.result[0].msg.con,'我: hello');
}
console.log('Outgoing numeric/string account identity regression passed');
{
 const output=[];
 actions.updateMessage({to:'3',waitingid:'pending',id:'pending',canChat:false})(action=>output.push(action),()=>({chat:{messages:{'3':[{waitingId:'pending',msg:{con:'unsent'}}]}}}));
 const item=output.find(action=>action.type==='SET_MESSAGE').result[0];
 assert.equal(item.msg.con,'发送失败','denied send must not remain a normal-looking message');
 assert.equal(Object.hasOwn(item,'isContact'),false,'failure must not manufacture a contact denial');
}
