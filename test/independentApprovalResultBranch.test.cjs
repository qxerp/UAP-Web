const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

global._l = text => text;
const root = path.resolve(__dirname, '../src/pages/workflow/WorkflowSettings');
function load(file) {
  const filename = path.join(root, file);
  const original = Module._load;
  try {
    Module._load = function(name, ...args) {
      if (name === 'react' || name === 'lodash' || name === 'classnames' || name === 'js-base64') return original.call(this, name, ...args);
      if (name === '../../enum') return load('enum.js');
      if (name === 'ming-ui') return {
        Dialog: ({ title, children }) => React.createElement('section', null, title, children),
        Radio: ({ text }) => React.createElement('label', null, text),
      };
      return function UnusedDependency() { return null; };
    };
    const m = new Module(filename, module);
    m.filename = filename;
    m.paths = Module._nodeModulePaths(path.dirname(filename));
    m._compile(esbuild.transformSync(fs.readFileSync(filename, 'utf8'), { loader: filename.endsWith('.jsx') ? 'jsx' : 'js', format: 'cjs' }).code, filename);
    return m.exports;
  } finally {
    Module._load = original;
  }
}

test('both branch creation menus recognize standalone approval as a result source', () => {
  const Dialog = load('EditFlow/components/CreateNodeDialog.jsx').default;
  const Inline = load('EditFlow/components/CreateNode.jsx').default;
  for (const typeId of [4, 26]) {
    assert.equal(Dialog.prototype.isConditionalBranch.call({ props: { nodeId: 'a', flowNodeMap: { a: { typeId } } } }), true);
    assert.equal(Inline.prototype.isConditionalBranch.call({ props: { item: { typeId } } }), true);
  }
  assert.equal(Inline.prototype.isConditionalBranch.call({ props: { item: { typeId: 16 } } }), false);
});

test('standalone approval branch dialog exposes approval choices instead of search choices', () => {
  const Dialog = load('EditFlow/components/BranchDialog.jsx').default;
  const html = renderToStaticMarkup(React.createElement(Dialog, { nodeId: 'a', flowNodeMap: { a: { typeId: 26 } }, isConditionalBranch: true, isLast: true }));
  assert.match(html, /添加审批结果分支/);
  assert.match(html, /通过.*否决/);
  assert.doesNotMatch(html, /添加查找结果分支/);
});
