const assert = require('assert');
const Module = require('module');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'], plugins: ['transform-runtime'] });
global._l = text => text;
global.md = { global: { Account: { projects: [{ projectId: 'org1', projectName: 'Org' }] } } };
const Empty = () => null;
let requests = [];
const api = { getTodoListFilter: param => { requests.push(param); return Promise.resolve([]); } };
const original = Module._load;
Module._load = function(request, parent, isMain) {
 if (/\.less$/.test(request)) return {};
 if (request === 'antd/es/date-picker/locale/zh_CN') return original.call(this, 'antd/lib/date-picker/locale/zh_CN', parent, isMain);
 if (request === 'ming-ui') return { Icon: Empty, LoadDiv: Empty };
 if (request === 'antd') { const Select = ({ children }) => React.createElement('div', null, children); Select.Option = ({children}) => React.createElement('span', null, children); return {Select, DatePicker: {RangePicker: Empty}}; }
 if (request === '../index') return {TABS: {WAITING_APPROVE:0, WAITING_FILL:1, WAITING_EXAMINE:2, MY_SPONSOR:3, COMPLETE:4}};
 if (request === 'src/pages/workflow/api/instanceVersion') return {__esModule:true, default:api};
 if (request === '../AppFilter' || request === 'src/components/SvgIcon' || request === 'ming-ui/functions/quickSelectUser') return {__esModule:true, default:Empty};
 return original.call(this, request, parent, isMain);
};
const Filter = require('../src/pages/workflow/MyProcess/Filter').default;
const changes=[];
const props={stateTab:0,visible:true,param:{type:4},onChange:p=>changes.push(p)};
const f=new Filter(props);
f.setState=(value, cb)=>{f.state={...f.state,...value};if(cb)cb();};
const html=ReactDOMServer.renderToStaticMarkup(React.createElement(Filter,props));
assert.ok(html.includes('时间范围'),html);
assert.ok(html.includes('组织'),html);
f.state.searchValue='Laptop'; f.state.createAccount={accountId:'starter'}; f.state.filterProjectId='org1';
f.state.dateRange=[require('moment')('2026-09-22'),require('moment')('2026-09-22')];
f.handleChange(); f.handleChange.flush();
assert.strictEqual(changes[0].createAccountId,'starter');
assert.strictEqual(changes[0].filterProjectId,'org1');
assert.strictEqual(new Date(changes[0].endDate)-new Date(changes[0].startDate),86400000);
assert.ok(f.getResetVisible());
f.handleReset(); f.handleChange.flush();
assert.strictEqual(changes[1].filterProjectId,'');
assert.strictEqual(changes[1].startDate,'');
assert.strictEqual(changes[1].endDate,'');
assert.ok(!f.getResetVisible());
f.componentWillUnmount();
console.log('workflow todo filter regression passed');

// Late facet responses, including failures, must not replace a newer result.
const pending=[];
api.getTodoListFilter=param=>({then:(ok,fail)=>pending.push({param,ok,fail}),abort:()=>{}});
const race=new Filter(props);
race.setState=(value,cb)=>{race.state={...race.state,...value};if(cb)cb();};
race.getTodoListFilter({...props,param:{type:4,keyword:'old',pageIndex:4,apkId:'app1'}});
race.getTodoListFilter({...props,param:{type:4,keyword:'new'}});
assert.strictEqual(pending[0].param.apkId,undefined);
assert.strictEqual(pending[0].param.pageIndex,undefined);
pending[1].ok([{app:{id:'new'},processes:[]}]);
pending[0].ok([{app:{id:'old'}}]);
pending[0].fail();
assert.strictEqual(race.state.list[0].app.id,'new');
assert.strictEqual(race.state.error,false);
race.getTodoListFilter(props);pending[2].fail();
assert.strictEqual(race.state.loading,false);assert.strictEqual(race.state.error,true);
race.state.searchValue='stale';race.handleChange();
race.componentWillReceiveProps({...props,stateTab:1,param:{type:3}});
race.handleChange.flush();
assert.strictEqual(changes.length,2,'tab switch cancels delayed old criteria');
assert.strictEqual(race.state.searchValue,'');
race.componentWillUnmount();

const filterLoad=Module._load;
Module._load=function(request,parent,isMain){
 if(request==='./Card'||request==='./TodoEntrust'||request==='src/pages/workflow/components/ExecDialog') return {__esModule:true,default:Empty};
 if(request==='./Entry') return {getTodoCount:()=>Promise.resolve({})};
 if(request==='src/util') return {verifyPassword:()=>{}};
 if(request==='antd') return {Checkbox:Empty,Tooltip:Empty};
 if(request==='ming-ui') return {Icon:Empty,LoadDiv:Empty,Dialog:Empty,Button:Empty};
 return filterLoad.call(this,request,parent,isMain);
};
const MyProcess=require('../src/pages/workflow/MyProcess').default;
const page=new MyProcess({countData:{},updateCountData:()=>{}});
page.setState=(value,cb)=>{page.state={...page.state,...value};if(cb)cb();};
for(const stateTab of [0,1,2,3]){
 page.state.stateTab=stateTab;
 const markup=ReactDOMServer.renderToStaticMarkup(page.renderFilter());
 assert.ok(markup.includes('筛选'),`missing filter entry for tab ${stateTab}`);
 assert.ok(!markup.includes('filterWrapper hide'));
}
const lists=[];
api.getTodoList=param=>({then:(ok,fail)=>lists.push({param,ok,fail}),state:()=> 'pending',abort:()=>{}});
page.state.stateTab=0;page.getTodoList();
page.state={...page.state,loading:false,list:[],pageIndex:1,filter:{keyword:'new'}};
page.getTodoList();
lists[1].ok([{id:'new'}]);lists[0].ok([{id:'old'}]);lists[0].fail();
assert.deepStrictEqual(page.state.list,[{id:'new'}]);
assert.strictEqual(page.state.pageIndex,2);
page.state.approveCards=[{id:'old-selection'}];page.handleChangeTab(1);
assert.deepStrictEqual(page.state.approveCards,[]);
assert.strictEqual(lists[2].param.type,3);
assert.strictEqual(lists[2].param.keyword,undefined);
console.log('workflow todo request races and all pending entries passed');

async function testFilteredMarkAllRead() {
 global.alert=()=>{};
 const batchCalls=[];const searchCalls=[];
 api.getTodoList=param=>{
  searchCalls.push(param);
  return Promise.resolve(param.pageIndex===1 ? Array.from({length:100},(_,i)=>({id:`i${i}`,workId:`w${i}`})) : [{id:'last',workId:'last'}]);
 };
 api.batch=param=>{batchCalls.push(param);return Promise.resolve(true);};
 const cc=new MyProcess({countData:{},updateCountData:()=>{}});
 cc.setState=(value,cb)=>{cc.state={...cc.state,...value};if(cb)cb();};
 cc.state.filter={createAccountId:'starter',apkId:'app1',keyword:'match'};
 await cc.handleAllRead();
 assert.strictEqual(searchCalls.length,2);
 assert.strictEqual(searchCalls[1].createAccountId,'starter');
 assert.strictEqual(batchCalls.length,1);
 assert.strictEqual(batchCalls[0].selects.length,101);
 assert.strictEqual(batchCalls[0].createAccountId,undefined,'creator is not an acting identity');
 api.getTodoList=()=>Promise.resolve([]);
 await cc.handleAllRead();
 assert.strictEqual(batchCalls.length,1,'empty filtered result must never mark every CC as read');
 assert.strictEqual(cc.state.markingAllRead,false);
 console.log('filtered mark-all-read regression passed');
}
testFilteredMarkAllRead().catch(error=>{console.error(error);process.exitCode=1;});
