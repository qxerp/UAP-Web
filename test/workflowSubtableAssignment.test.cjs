const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),esbuild=require('esbuild'),React=require('react');
global._=require('lodash');global._l=text=>text;
function load(relative){const filename=path.resolve(__dirname,relative),original=Module._load;try{Module._load=function(name,...args){
 if(name==='react'||name==='lodash')return original.call(this,name,...args);
 if(name==='ming-ui')return {Dropdown:function Dropdown(){return null;},Radio:function Radio(){return null;}};
 if(name==='../components')return {SingleControlValue:function SingleControlValue(){return null;}};
 if(name==='../../enum')return {APP_TYPE:{SHEET:1},RELATION_TYPE:{}};
 if(name.endsWith('/assignmentTargets')) {const src=fs.readFileSync(path.resolve(path.dirname(filename),name+'.js'),'utf8');const util=new Module(filename+'-util',module);util._compile(esbuild.transformSync(src,{format:'cjs'}).code,filename+'-util');return util.exports;}
 return new Proxy(function Stub(){return null;},{get:(_,key)=>key==='__esModule'?false:function Stub(){return null;}});
};const m=new Module(filename,module);m.filename=filename;m.paths=Module._nodeModulePaths(path.dirname(filename));m._compile(esbuild.transformSync(fs.readFileSync(filename,'utf8'),{loader:'jsx',format:'cjs'}).code,filename);return m.exports.default;}finally{Module._load=original;}}
const Single=load('../src/pages/workflow/WorkflowSettings/Detail/components/SingleControlValue/index.jsx');
const Create=load('../src/pages/workflow/WorkflowSettings/Detail/Action/CreateRecordAndTask.jsx');
function walk(node,fn){if(!node)return;if(Array.isArray(node))return node.forEach(x=>walk(x,fn));fn(node);if(node.props)walk(node.props.children,fn);}
test('subtable renders source selector and field assignment',()=>{
 const item={fieldId:'detail',type:34,fieldValue:''};let changed;
 const c=new Single({item,fields:[item],controls:[{controlId:'detail',type:34,dataSource:'details',flowNodeAppDtos:[{nodeId:'source',nodeName:'明细'}]}],formulaMap:{},i:0,updateSource:value=>changed=value});
 const tree=c.render();assert.ok(tree,'subtable has no editor');let dropdown,other;
 walk(tree,x=>{if(x.props?.placeholder==='选择流程中对应此工作表的节点对象')dropdown=x;if(x.props?.handleFieldClick)other=x;});
 assert.ok(dropdown);dropdown.props.onChange('source');assert.equal(changed.fields[0].nodeId,'source');assert.equal(other.props.dataSource,'details');
 other.props.handleFieldClick({nodeId:'start',fieldValueId:'detail-source'});assert.equal(changed.fields[0].fieldValueId,'detail-source');
});
test('create excludes computed fields and keeps subtable',()=>{
 const fields=[{fieldId:'text',type:2},{fieldId:'summary',type:37},{fieldId:'formula',type:31},{fieldId:'detail',type:34}];
 const c=new Create({data:{fields,controls:fields.map(x=>({controlId:x.fieldId,type:x.type,controlName:x.fieldId})),appList:[],appType:1},updateSource:()=>{}});
 const ids=[];walk(c.render(),x=>{if(x.props?.item)ids.push(x.props.item.fieldId);});assert.deepEqual(ids,['text','detail']);
});
