const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const React = require('react');

require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });

test('in-app notice requests only person-valued recipient fields', () => {
  const SelectUserDropDown = () => null;
  const originalLoad = Module._load;
  const originalTranslate = global._l;
  global._l = text => text;
  Module._load = function (request, parent, isMain) {
    if (request === '../components') {
      return { SelectUserDropDown, Member: () => null, CustomTextarea: () => null };
    }
    if (request === 'ming-ui' || request === '../../../api/flowNode') return {};
    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    const Notice = require('../src/pages/workflow/WorkflowSettings/Detail/Notice/index.jsx').default;
    const notice = new Notice({ processId: 'workflow', selectNodeId: 'notice', companyId: 'project' });
    const findPicker = element => {
      if (!React.isValidElement(element) || element.type === SelectUserDropDown) return element;
      return React.Children.toArray(element.props.children).map(findPicker).find(child => child && child.type === SelectUserDropDown);
    };
    const picker = findPicker(notice.renderContent());
    assert.equal(picker.props.specialType, 26);
    assert.equal(picker.props.onlyNodeRole, undefined);
  } finally {
    Module._load = originalLoad;
    global._l = originalTranslate;
  }
});
