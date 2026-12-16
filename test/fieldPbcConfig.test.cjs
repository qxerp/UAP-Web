const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const document = require('jsdom').jsdom('<div id="root"></div>');
const dom = { window: document.defaultView };
global.window = dom.window; global.document = dom.window.document; global.navigator = dom.window.navigator;
// React16's browser scheduler must not bind Node's persistent MessagePorts.
global.MessageChannel = undefined;
window.requestAnimationFrame = callback => setTimeout(callback, 0);
window.cancelAnimationFrame = clearTimeout;
global._l = text => text; global._ = require('lodash');
global.safeParse = value => { try { return JSON.parse(value || '[]'); } catch { return []; } };
const $ = require('jquery');
function apiResponse(value) { const deferred = $.Deferred(); setTimeout(() => deferred.resolve(value), 0); return deferred.promise(); }
const React = require('react');
const ReactDOM = require('react-dom');
const { act } = require('react-dom/test-utils');
const { createElement: el } = React;

test('field PBC dialog accepts jQuery Deferred metadata and retains editable input mappings', async () => {
 const calls = []; let latest; let dialogProps;
 const source = path.resolve(__dirname, '../src/pages/widgetConfig/widgetSetting/components/ApiSearchConfig/index.jsx');
 const original = Module._load;
 Module._load = function(name, ...args) {
  if (name === 'antd') return { Tooltip: props => el(React.Fragment, null, props.children), Input: props => el('input',props) };
  if (name === '../../../ApiSearchConfig') return loadSource(source);
  if (name === '../../style') return {CustomActionWrap: props => el('div',null,props.children)};
  if (name === 'src/pages/FormSet/components/columnRules/config') return {checkConditionCanSave: () => true};
  if (name === '../../../../../config/widget') return {ROW_ID_CONTROL: []};
  if (name === 'ming-ui') return { Dialog: props => {dialogProps=props; return props.visible ? el('div', {'role':'dialog'},props.children,el('button',{disabled:props.okDisabled,onClick:props.onOk},'确定')) : null;}, LoadDiv: () => el('span', null, 'loading'), Dropdown: props => el('select', { 'aria-label': '选择封装流程', value: props.value || '', onChange: event => props.onChange(event.target.value) }, el('option', { value: '' }, '请选择'), props.data.map(item => el('option', { key: item.value, value: item.value }, item.text))) };
  if (name === 'src/pages/workflow/api/processVersion') return { list: async payload => { calls.push(['list', payload]); return [{processList:[{id:'pbc',name:'计算总计',enabled:true},{id:'off',name:'已停用',enabled:false}]}]; } };
  if (name === 'src/api/worksheet') return { getApiControlDetail: payload => { calls.push(['detail',payload]); return apiResponse({enabled:true,basicInfo:{name:'计算总计'},requestControls:[{controlId:'a',controlName:'aaa',type:6,required:true},{controlId:'b',controlName:'bbb',type:6},{controlId:'c',controlName:'ccc',type:6}],responseControls:[{controlId:'r1',controlName:'结果',type:6},{controlId:'r2',controlName:'说明',type:2}]}); } };
  if (name === 'src/util') return {getFeatureStatus: () => '1',formatNumberFromInput: value => value};
  if (name === 'src/util/enum') return {VersionProductType:{encapsulatingBusinessProcess:'pbc'}};
  if (name === '../../../styled') return {SettingItem: props => el('section',null,props.children)};
  if (name === '../../../util/data') return {dealRequestControls: fields => fields};
  if (name === 'src/pages/widgetConfig/util/setting' || name === '../../../util/setting' || name === '../../../../util/setting') return {getAdvanceSetting: (data,key) => key ? JSON.parse(data.advancedSetting?.[key] || '[]') : (data.advancedSetting || {}),handleAdvancedSettingChange:(data,settings) => ({...data,advancedSetting:{...data.advancedSetting,...settings}})};
  if (name === './SearchMapping') return props => el('span', {'data-output-count': props.responseControls.length}, name);
  if (name === './SearchParams') {
    const filename = path.join(path.dirname(source), 'SearchParams.jsx');
    const child = new Module(filename, moduleParent()); child.filename = filename; child.paths = Module._nodeModulePaths(path.dirname(filename));
    child._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' }).code, filename);
    return child.exports;
  }
  if (name === '../DynamicDefaultValue') return loadSource(path.resolve(path.dirname(source), '../DynamicDefaultValue/index.jsx'));
  if (name === './inputTypes') return {NumberInput: loadSource(path.resolve(path.dirname(source), '../DynamicDefaultValue/inputTypes/NumberInput.jsx')).default};
  if (name === './inputTypes/SubSheet') return () => null;
  if (name === './util' && (args[0].filename || '').includes('DynamicDefaultValue')) return {getControlType: () => 'number',dealIds: (type,values) => values};
  if (name === './config' && (args[0].filename || '').includes('DynamicDefaultValue')) return {DEFAULT_TYPES:{}};
  if (name === '../components') return {SelectOtherField: React.forwardRef(() => null)};
  if (name === '../styled') return {DynamicValueInputWrap: props => el('div',null,props.children)};
  if (name === 'src/pages/widgetConfig/util') return {getRgbaByColor:()=>''};
  if (name === 'src/components/SvgIcon' || name === 'src/components/dialogSelectIntegrationApi') return () => null;
  return original.call(this,name,...args);
 };
 const module = new Module(source, moduleParent()); module.filename=source; module.paths=Module._nodeModulePaths(path.dirname(source));
 let Component; try { const opFile=path.resolve(path.dirname(source),'../CustomEvent/CustomAction/actionTypes/OperationFlow .jsx'); module._compile(esbuild.transformSync(fs.readFileSync(opFile,'utf8'),{loader:'jsx',format:'cjs'}).code,opFile); Component=module.exports.default; } finally {Module._load=original;}
 function Wrapper(){return el(Component,{data:{controlId:'number',type:6}, actionData:{},handleOk:value=>{latest=value;},allControls:[],fromOperationFlow:true,globalSheetInfo:{appId:'app',projectId:'2001'}});}
 const root=document.getElementById('root');
 await act(async()=>{ReactDOM.render(el(Wrapper),root);await new Promise(resolve=>setTimeout(resolve,10));});
 assert.deepEqual(calls[0],['list',{relationId:'app',processListType:10}]);
 assert.equal(root.querySelectorAll('select option').length,2);
 await act(async()=>{const select=root.querySelector('select');select.value='pbc';select.dispatchEvent(new window.Event('change',{bubbles:true}));await new Promise(resolve=>setTimeout(resolve,10));});
 assert.deepEqual(calls.find(([type])=>type==='detail')[1],{apiTemplateId:'pbc',actionType:'13',apkId:'app'});
 assert.equal(root.querySelectorAll('input').length,3);assert.equal(root.querySelector('[data-output-count]').getAttribute('data-output-count'),'2');assert.equal(dialogProps.visible,true); assert.equal(root.querySelector('button').disabled,true);

 assert.match(root.textContent,/输入参数/);assert.match(root.textContent,/SearchMapping/);assert.equal(root.querySelector('input[placeholder="请输入数值"]').getAttribute('placeholder'),'请输入数值');
 await act(async()=>{const input=root.querySelector('input');require('react-dom/test-utils').Simulate.change(input,{target:{value:'2'}});}); assert.equal(root.querySelector('button').disabled,false); act(()=>{root.querySelector('button').click();});assert.equal(latest.dataSource,'pbc');assert.equal(JSON.parse(JSON.parse(latest.advancedSetting.requestmap)[0].defsource)[0].staticValue,'2');act(()=>{ReactDOM.unmountComponentAtNode(root);});dom.window.close();
});
function moduleParent(){return module;}

function loadSource(filename){const child = new Module(filename,module);child.filename=filename;child.paths=Module._nodeModulePaths(path.dirname(filename));child._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{loader:'jsx',format:'cjs'}).code,filename);return child.exports;}
