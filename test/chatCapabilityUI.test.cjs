const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const React=require('react');
function load(file) {
 const exports={};const context={exports,module:{exports},localStorage:{getItem:()=>null},_l:s=>s,alert:()=>{},
 require:id=>id==='react'?React:id==='react-redux'?{connect:()=>C=>C}:id==='classnames'?require('classnames'):
 id==='ming-ui/decorators/errorBoundary'?C=>C:id.endsWith('/Textarea')?'textarea-stub':{}};
 vm.runInNewContext(require('babel-core').transform(fs.readFileSync(file,'utf8'),{babelrc:false,presets:[['env',{modules:'commonjs'}],'stage-2','react'],plugins:['transform-decorators-legacy']}).code,context);
 return context.module.exports.default;
}
function textarea(node) {if(!node||typeof node!=='object')return null;if(node.type==='textarea-stub')return node;return React.Children.toArray(node.props&&node.props.children).map(textarea).find(Boolean);}
test('chat input follows server canChat, not contact relationship',()=>{
 const C=load('src/pages/chat/containers/ChatPanelSession/index.js');
 for(const allowed of [true,false]) {
  const props={session:{id:'2',isContact:!allowed,canChat:allowed},referMessage:{},currentSession:{value:'2'}};
  const child=React.Children.toArray(new C(props).render().props.children)[0];
  const c=new child.type({...props,...child.props});
  assert.equal(textarea(c.render()).props.disabled,!allowed);
  if(allowed) {
   c.state.canChat=false;c.setState=value=>Object.assign(c.state,value);c.focus=()=>{};
   c.componentWillReceiveProps(props);
   assert.equal(c.state.canChat,false,'unrelated Redux updates must not undo a server denial');
  }
 }
});
test('obsolete contact-denial hints are hidden without deleting normal system messages',()=>{
 const C=load('src/pages/chat/components/Message/SystemMessage/index.js');
 assert.equal(new C({message:{isContact:false,msg:{con:''}}}).render(),null);
 assert.ok(new C({message:{msg:{con:'normal event'}}}).render());
});
