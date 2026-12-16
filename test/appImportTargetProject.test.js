const assert = require('assert');
const path = require('path');
const Module = require('module');
const React = require('react');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'],
});

global._l = value => value;
global.document = { createElement: () => ({}) };
require.extensions['.less'] = () => {};

let renderedDialog;
const Dummy = () => null;
const originalLoad = Module._load;
Module._load = function loadAppManagementDependency(request, parent, isMain) {
  if (request === 'react-dom') {
    return { __esModule: true, default: { render: element => { renderedDialog = element; } } };
  }
  if (request === './modules/ImportApp') {
    return { __esModule: true, default: Dummy };
  }
  if (request === 'ming-ui') {
    return {
      LoadDiv: Dummy, Dropdown: Dummy, Switch: Dummy, Icon: Dummy, ScrollView: Dummy,
      DeleteReconfirm: Dummy, Dialog: Dummy, Checkbox: Dummy, Tooltip: Dummy,
    };
  }
  if (request === 'antd') return { Popover: Dummy, Drawer: Dummy };
  if (request === 'src/util') {
    return {
      getFeatureStatus: () => '1', buriedUpgradeVersionDialog: () => {}, addBehaviorLog: () => {},
      getCurrentProject: () => ({}),
    };
  }
  if (request === 'src/util/enum') return { VersionProductType: { appImportExport: 1, recycle: 2 } };
  if (
    request.startsWith('src/') ||
    request === 'rc-trigger' ||
    request === './modules/ExportApp' || request === './modules/SelectApp' || request === './modules/AppLog' ||
    request === './modules/Dectypt'
  ) {
    return { __esModule: true, default: Dummy, decryptFunc: () => {}, checkIsAppAdmin: () => true };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const AppManagement = require('../src/pages/Admin/app/appManagement').default;
const page = new AppManagement({ match: { params: { projectId: 'target-project' } } });
page.renderHeader = () => null;
page.closeDialog = () => {};
page.handleImport();

assert.ok(React.isValidElement(renderedDialog));
const importAppElement = renderedDialog.props.children;
assert.strictEqual(importAppElement.props.projectId, 'target-project');

console.log('app import target project regression passed');
