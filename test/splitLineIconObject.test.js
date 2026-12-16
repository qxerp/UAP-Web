const assert = require('assert');
const Module = require('module');
const path = require('path');
const React = require('react');
const ReactDOMServer = require('react-dom/server');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require.extensions['.less'] = () => {};
require.extensions['.css'] = () => {};
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'],
  plugins: ['transform-decorators-legacy'],
});

global.safeParse = str => {
  try {
    return JSON.parse(str);
  } catch (err) {
    if (str && !str.startsWith('deleteRowIds')) {
      throw err;
    }
    return {};
  }
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (parent && /SplitLineConfig\/SplitLineSection\.jsx$/.test(parent.filename)) {
    if (request === './style') {
      return {
        SectionItemWrap: ({ children, className }) => React.createElement('div', { className }, children),
      };
    }
    if (request === 'src/components/SvgIcon') return props => React.createElement('span', { 'data-icon-url': props.url });
    if (request === 'src/pages/widgetConfig/widgetDisplay/components/WidgetStatus.jsx') return () => null;
    if (request === 'src/pages/widgetConfig/util/setting') {
      return { getAdvanceSetting: data => data.advancedSetting || {} };
    }
    if (request === 'src/util') return { browserIsMobile: () => false };
    if (request === './config') return { getExpandWidgetIds: () => [] };
    if (request === 'src/components/newCustomFields/tools/utils.js') {
      return { controlState: () => ({ visible: true, editable: true }) };
    }
    if (request === 'ming-ui') return { Icon: () => null };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const SplitLineSection = require('../src/pages/widgetConfig/widgetSetting/components/SplitLineConfig/SplitLineSection').default;
const iconUrl = '/x-nocode/file/pub/customIcon/sys_x_icon_addfiles.svg';

assert.doesNotThrow(() =>
  ReactDOMServer.renderToStaticMarkup(
    React.createElement(SplitLineSection, {
      data: {
        controlId: 'split-line-control',
        controlName: '报修情况',
        type: 22,
        advancedSetting: {
          icon: { icon: 'sys_x_icon_addfiles', iconUrl },
        },
      },
      sectionstyle: '0',
    }),
  ),
);

console.log('split line object icon regression passed');
