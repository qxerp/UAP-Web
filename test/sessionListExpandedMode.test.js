const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Module = require('module');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const { Provider } = require('react-redux');
const { createStore } = require('redux');
const less = require('less');

global._l = value => value;
global.md = { global: { Account: { accountId: 'account-1' } } };
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require.extensions['.less'] = () => {};
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

const SessionItemProbe = props => React.createElement('session-item-probe', { 'data-visible': String(props.visible) });
const Passthrough = props => React.createElement('div', null, props.children);
const originalLoad = Module._load;
Module._load = function loadSessionListDependency(request, parent, isMain) {
  if (request === '../../components/SessionItem') return { __esModule: true, default: SessionItemProbe };
  if (request === 'ming-ui/components/ScrollView') return { __esModule: true, default: Passthrough };
  if (request === 'ming-ui/components/LoadDiv') return { __esModule: true, default: Passthrough };
  if (request === 'ming-ui/components/Tooltip') return { __esModule: true, default: Passthrough };
  if (request === 'ming-ui/decorators/withClickAway') return { __esModule: true, default: component => component };
  if (request === 'ming-ui/decorators/createDecoratedComponent') {
    return { __esModule: true, default: decorator => decorator(Passthrough) };
  }
  if (request === 'ming-ui') return { Icon: 'i' };
  if (
    request === '../../utils/ajax' ||
    request === '../../utils/socket' ||
    request === '../../utils/' ||
    request === '../../redux/actions' ||
    request === 'src/api/group'
  ) {
    return {};
  }
  if (request === '../../utils/constant') return { __esModule: true, default: { FILE_TRANSFER: { id: 'file' } } };
  return originalLoad.call(this, request, parent, isMain);
};

const ConnectedSessionList = require('../src/pages/chat/containers/SessionList').default;
const store = createStore(() => ({
  chat: {
    currentSession: {},
    currentSessionList: [],
    sessionList: [
      {
        value: 'workflow',
        name: '工作流',
        msg: { con: '' },
        top_info: { isTop: false },
      },
    ],
    visible: false,
  },
}));

const html = ReactDOMServer.renderToStaticMarkup(
  React.createElement(Provider, { store }, React.createElement(ConnectedSessionList, { visible: true })),
);
assert.match(html, /data-visible="true"/, '消息抽屉显式展开时不能被紧凑侧栏的 Redux 状态覆盖');

const SessionItem = require('../src/pages/chat/components/SessionItem').default;
const itemHtml = ReactDOMServer.renderToStaticMarkup(
  React.createElement(SessionItem, {
    item: { value: 'workflow', name: '工作流', msg: { con: '审批、通知' }, top_info: { isTop: false } },
    visible: true,
    currentSession: {},
  }),
);
assert.match(itemHtml, /SessionList-info visible/, '展开会话应显示名称和消息摘要');

const lessSource = fs.readFileSync(
  path.resolve(__dirname, '../src/pages/chat/components/SessionItem/index.less'),
  'utf8',
);
less.render(lessSource).then(result => {
  assert.match(
    result.css,
    /\.SessionList-info\.visible\s*\{[^}]*opacity:\s*1/s,
    '展开会话的编译样式应让详情区可见',
  );
  console.log('session list expanded mode regression passed');
});
