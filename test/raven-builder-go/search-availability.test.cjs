const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const esbuild = require('esbuild');
const vm = require('node:vm');
const React = require('react');
const ReactDOM = require('react-dom');
const { act, Simulate } = require('react-dom/test-utils');
const jsdom = require('jsdom');

test('super search fails closed until component check succeeds and never enables after failure', async () => {
  const source = fs.readFileSync('src/pages/chat/containers/SettingDrawer/Toolbar.jsx', 'utf8');
  const code = esbuild.transformSync(source, { loader:'jsx', format:'cjs' }).code;
  const UI = {
    Switch: ({ checked, disabled, onClick }) => React.createElement('button', { disabled, 'data-checked':checked, onClick:()=>onClick(checked) }),
    Icon:()=>null, Dropdown:()=>null, Checkbox:()=>null,
  };
  const document = jsdom.jsdom('<div id="root"></div>');
  const win = document.defaultView;
  Object.assign(global, { window:win, document, md:{global:{SysSettings:{hideAIBasicFun:true}}} });
  let resolve, reject, saves=0;
  const context = { exports:{}, require:id => {
    if(id==='react')return React;
    if(id==='styled-components')return require('styled-components');
    if(id==='ming-ui')return UI;
    if(id==='ming-ui/antd-components')return {Tooltip:({children})=>children};
    return '';
  }, _l:s=>s, md:global.md, $:{api:()=>new Promise((ok,no)=>{resolve=ok;reject=no;})} };
  context.module={exports:context.exports};
  vm.runInNewContext(code, context);
  const Toolbar=context.module.exports.default; const root=document.getElementById('root');
  const props={accountSettings:{isOpenSearch:false},handleSureSettings:()=>saves++,handleChangeAccountSettings:()=>{}};
  const mount=async()=>act(async()=>{ReactDOM.render(React.createElement(Toolbar,props),root);});
  try {
    await mount();
    assert.equal(root.querySelectorAll('button')[1].disabled,true);
    await act(async()=>resolve({available:false}));
    assert.equal(root.querySelectorAll('button')[1].disabled,true);
    assert.match(root.textContent,/请安装并启动超级搜索组件/);
    Simulate.click(root.querySelectorAll('button')[1]); assert.equal(saves,0);
    ReactDOM.unmountComponentAtNode(root); await mount();
    await act(async()=>resolve({available:true}));
    assert.equal(root.querySelectorAll('button')[1].disabled,false);
    Simulate.click(root.querySelectorAll('button')[1]); assert.equal(saves,1);
    ReactDOM.unmountComponentAtNode(root); await mount();
    await act(async()=>reject(new Error('offline')));
    assert.equal(root.querySelectorAll('button')[1].disabled,true);
  } finally {
    ReactDOM.unmountComponentAtNode(root);win.close();delete global.window;delete global.document;delete global.md;
  }
});
