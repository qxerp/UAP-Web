const assert = require('assert');
const Module = require('module');
const path = require('path');
const React = require('react');
const ReactDOMServer = require('react-dom/server');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'],
});

const EmptyComponent = () => null;
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith('.less')) {
    return {};
  }
  if (request === 'ming-ui') {
    return {
      Tooltip: EmptyComponent,
      Icon: EmptyComponent,
      Linkify: ({ children }) => children,
    };
  }
  if (request === 'src/components/userHead/userHead') {
    return EmptyComponent;
  }
  if (request === 'src/pages/worksheet/components/WorksheetRecordLog/WorksheetRecordLogDialog') {
    return EmptyComponent;
  }
  if (request === 'src/components/previewAttachments/previewAttachments') {
    return () => {};
  }
  if (request === 'src/util') {
    return {
      browserIsMobile: () => false,
      getIconNameByExt: () => '',
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

global._l = text => text;
global.md = { global: { Account: { accountId: 'current-user' } } };
global.filterXSS = value => value;

const StepItem = require('../src/pages/workflow/components/ExecDialog/components/StepItem').default;
const props = {
  ...StepItem.defaultProps,
  data: {
    workId: 'legacy-work',
    workItems: [
      {
        type: 0,
        receiveTime: '2026-07-31T00:00:00Z',
        operationTime: '2026-07-31T00:01:00Z',
        workItemAccount: {
          accountId: 'legacy-user',
          avatar: '',
          fullName: '历史用户',
        },
        workItemLog: { action: 0 },
      },
    ],
  },
};

assert.doesNotThrow(() => ReactDOMServer.renderToStaticMarkup(React.createElement(StepItem, props)));

assert.doesNotThrow(() =>
  ReactDOMServer.renderToStaticMarkup(
    React.createElement(StepItem, {
      ...StepItem.defaultProps,
      data: {
        workId: 'automatic-work-without-item',
        flowNode: {
          name: '自动执行节点',
          type: 6,
        },
        workItems: [],
      },
    }),
  ),
);

console.log('workflow step missing node regression passed');
