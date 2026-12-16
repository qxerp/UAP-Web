const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
const { loadModule } = require('./raven-builder-go/load-module.cjs');
const base = 'src/components/Mingo/modules/RavenBuilderGo/';
const components = Object.fromEntries(['ApplicationCard','PlanWorkspace','PhaseStepper','BuildProgress','AcceptanceSummary','HistoryDrawer','PlanDiff','RequirementComposer'].map(name => [name,loadReactModule(base+'components/'+name+'.jsx').default]));
const plan = {planVersion:1,overview:{applicationName:'CRM Sales',description:'Sales management'},roles:[{logicalKey:'sales',label:'Sales'}],worksheets:[{logicalKey:'customers',label:'Customers',fields:[{logicalKey:'name',label:'Name',dataType:'TEXT',required:true}],views:[{logicalKey:'all',label:'All',viewType:'TABLE'}]}],customPages:[],customActions:[],workflows:[],assistants:[]};
const cases = [
 ['ApplicationCard',{state:{state:'PLAN_READY',currentPlanVersion:1},plan}],
 ['ApplicationCard',{state:{state:'SUCCEEDED'},plan}],
 ['PlanWorkspace',{plan}],
 ['PlanWorkspace',{plan,activeSection:'worksheets'}],
 ['PlanWorkspace',{plan,activeSection:'customPages'}],
 ['PhaseStepper',{state:'PLAN_READY'}],
 ['BuildProgress',{job:{status:'SUCCEEDED',verification:{verified:true,findings:[]},steps:[{changeId:'s',kind:'WORKSHEET',phase:'CORE',status:'SUCCEEDED'}]}}],
 ['BuildProgress',{job:{status:'INTERRUPTED'}}],
 ['BuildProgress',{job:{status:'PARTIAL_SUCCESS'}}],
 ['AcceptanceSummary',{job:{status:'SUCCEEDED'}}],
 ['HistoryDrawer',{visible:true,plans:[plan],currentVersion:1}],
 ['PlanDiff',{entries:[{kind:'WORKSHEET',logicalKey:'customers',change:'ADDED'}]}],
 ['RequirementComposer',{}],
];
for (const [index,[name,props]] of cases.entries()) {
 test(`English Raven ${name} variant ${index} has no hardcoded Chinese chrome`, () => {
  const ctx={};vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js','utf8'),ctx);
  const prior=global._l;global._l=(key,...args)=>(ctx.translations[key]||key).replace(/%([0-9]+)/g,(_,n)=>args[n]);
  try { const html=renderToStaticMarkup(React.createElement(components[name],props));assert.doesNotMatch(html,/[\u3400-\u9fff]/); }
  finally {global._l=prior;}
 });
}
test('English progress labels and failure explanations use the current UI catalog',()=>{
 const ctx={};vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js','utf8'),ctx);
 const prior=global._l;global._l=(key,...args)=>(ctx.translations[key]||key).replace(/%([0-9]+)/g,(_,n)=>args[n]);
 try {const ui=loadModule(base+'localization.js');for(const text of [ui.statusLabel('RUNNING'),ui.kindLabel('WORKSHEET'),ui.phaseLabel('CORE'),ui.generationFailureReason('MODEL_TIMEOUT'),ui.localizeBuilderMessage('request timed out')])assert.doesNotMatch(text,/[\u3400-\u9fff]/);}
 finally {global._l=prior;}
});

test('English UI does not translate user-authored business navigation or resource names',()=>{
 const ctx={};vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js','utf8'),ctx);
 const prior=global._l;global._l=(key,...args)=>(ctx.translations[key]||key).replace(/%([0-9]+)/g,(_,n)=>args[n]);
 try {
  const businessPlan={...plan,business:{sections:[{key:'custom',label:'工作表'}]},worksheets:[{logicalKey:'orders',label:'名称',sectionKey:'custom',fields:[],views:[]}]};
  const html=renderToStaticMarkup(React.createElement(components.PlanWorkspace,{plan:businessPlan,activeSection:'business:custom'}));
  assert.match(html,/>工作表</);
  assert.match(html,/>名称</);
  assert.match(html,/App overview/);
 } finally {global._l=prior;}
});
