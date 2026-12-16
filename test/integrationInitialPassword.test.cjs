const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

for (const type of ['ding', 'workwx', 'feishu']) {
  test(`${type} password settings never display boolean or stored password`, () => {
    const source = fs.readFileSync(`src/pages/Admin/integration/platformIntegration/${type}/index.jsx`, 'utf8');
    const start = source.indexOf('getInitialPassword = () => {');
    const body = source.slice(start + 'getInitialPassword = () => {'.length, source.indexOf('\n  };', start));
    for (const response of [true, false, { configured: true, password: '' }, { configured: false }]) {
      let state;
      const component = { props: { projectId: '11' }, setState: value => { state = value; } };
      vm.runInNewContext(`(function(){${body}}).call(component)`, {
        component, Ajax: { getIntergrationAccountInitializeInfo: () => ({ then: fn => fn(response) }) },
      });
      assert.equal(state.password, '');
      assert.equal(state.isSetPassword, typeof response === 'object' && !!response.configured);
    }
  });
}
