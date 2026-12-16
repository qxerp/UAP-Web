const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const esbuild = require('esbuild');
const vm = require('node:vm');
const React = require('react');
const ReactDOM = require('react-dom');
const { act, Simulate } = require('react-dom/test-utils');
const jsdom = require('jsdom');

test('toolbar settings accept legacy jQuery thenables without catch or finally', async () => {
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
  }, _l:s=>s, md:global.md, $:{api:()=>{ const wrap = value => ({ then: (ok,no) => wrap(value.then(ok,no)) }); return wrap(new Promise((ok,no)=>{resolve=ok;reject=no;})); }} };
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

const legacy = promise => ({ then: (success, failure) => legacy(promise.then(success, failure)) });
async function renderSettingComponent(file, dependencies, props, verify) {
  const document = jsdom.jsdom('<div id="root"></div>');
  const win = document.defaultView;
  Object.assign(global, { window: win, document, md: { global: { Account: { timeZone: 480 }, Config: {} } } });
  const code = esbuild.transformSync(fs.readFileSync(file, 'utf8'), { loader: 'jsx', format: 'cjs' }).code;
  const context = { exports: {}, _l: s => s, md: global.md, alert: () => {}, require: id => {
    if (Object.prototype.hasOwnProperty.call(dependencies, id)) return dependencies[id];
    if (id === 'react') return React;
    if (id === 'styled-components') return require('styled-components');
    return require(id);
  } };
  context.module = { exports: context.exports };
  vm.runInNewContext(code, context);
  const root = document.getElementById('root');
  try {
    await act(async () => { ReactDOM.render(React.createElement(context.module.exports.default, props), root); });
    await verify(root);
  } finally {
    ReactDOM.unmountComponentAtNode(root); win.close(); delete global.window; delete global.document; delete global.md;
  }
}

test('basic settings load timezones and fall back with legacy Deferred results', async () => {
  for (const failed of [false, true]) {
    await renderSettingComponent('src/pages/chat/containers/SettingDrawer/Base.jsx', {
      'ming-ui': {
        Checkbox: () => null, RadioGroup: () => null, LoadDiv: () => React.createElement('span', null, 'loading'),
        Dropdown: ({ data }) => React.createElement('span', null, data.map(item => item.text).join('|')),
      },
      'src/components/createCalendar/timezone': [{ text: 'Fallback timezone', value: 480 }],
      'src/api/fixedData': { loadTimeZones: () => legacy(failed ? Promise.reject(new Error('offline')) : Promise.resolve({ 480: 'Server timezone' })) },
      'src/api/privateMap': { getAvailableMapList: () => legacy(Promise.resolve([])) },
    }, { accountSettings: {} }, root => {
      assert.match(root.textContent, failed ? /Fallback timezone/ : /Server timezone/);
      assert.doesNotMatch(root.textContent, /loading/);
    });
  }
});

test('settings save accepts legacy Deferred and invokes success callback only on success', async () => {
  for (const failed of [false, true]) {
    let success = 0;
    let request;
    await renderSettingComponent('src/pages/chat/containers/SettingDrawer/index.jsx', {
      'react-redux': { connect: () => Component => Component },
      redux: { bindActionCreators: () => ({}) },
      'ming-ui': { Icon: () => null, LoadDiv: () => null },
      'src/pages/chat/redux/actions': {},
      'src/pages/Personal/common': { settingOptions: { isShowToolName: 77 } },
      'src/api/accountSetting': {
        getAccountSettings: () => legacy(Promise.resolve({})),
        editAccountSetting: args => {
          request = args;
          return legacy(failed ? Promise.reject(new Error('offline')) : Promise.resolve(true));
        },
      },
      './Base': props => React.createElement('button', { onClick: () => props.handleSureSettings('isShowToolName', 1, () => success++) }, 'Save'),
      './Toolbar': () => null,
      '../../utils/browserPreferences': { applyBrowserPreferences() {} },
    }, { setToolbarConfig: () => {} }, async root => {
      await act(async () => Simulate.click(root.querySelector('button')));
      assert.equal(success, failed ? 0 : 1);
      assert.equal(request.settingType, 77);
      assert.equal(request.settingValue, 1);
    });
  }
});
