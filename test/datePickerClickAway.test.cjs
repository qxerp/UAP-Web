const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { transformSync } = require('esbuild');

function load(relativePath, imports = {}, globals = {}) {
  const filename = path.join(__dirname, '..', 'src', relativePath);
  const { code } = transformSync(fs.readFileSync(filename, 'utf8'), { loader: 'jsx', format: 'cjs' });
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module,
    exports: module.exports,
    require: name => Object.hasOwn(imports, name) ? imports[name] : require(name),
    ...globals,
  }, { filename });
  return module.exports.default;
}

test('desktop date and date-time pickers open with the configured time range', () => {
  const scheduled = new Set();
  const DateWidget = load('components/newCustomFields/widgets/Date/index.jsx', {
    'ming-ui': { Icon: () => null },
    antd: { DatePicker: () => null },
    '../../tools/config': { FROM: {} },
    '../../tools/DataFormat': {},
    '../../tools/timeRange': { parseAllowedTimeRange: value => value && value.split('-') },
    'src/util': { browserIsMobile: () => false },
    'src/pages/widgetConfig/util/setting.js': {
      getDatePickerConfigs: () => ({ mode: 'date' }),
      getShowFormat: () => 'YYYY-MM-DD',
    },
    'src/pages/widgetConfig/widgetSetting/components/CustomEvent/config.js': {},
    'src/common/datePickerLocale': () => undefined,
  }, {
    getCookie: () => 'zh-Hans',
    _l: value => value,
    setTimeout: callback => scheduled.add(callback) && callback,
    clearTimeout: callback => scheduled.delete(callback),
  });

  for (const [type, allowtime, shouldScroll] of [
    [15, undefined, false],
    [16, undefined, true],
    [16, '08:30-18:00', false],
  ]) {
    const widget = new DateWidget({ type, advancedSetting: { allowtime } });
    const picker = widget.render();
    picker.props.onOpenChange(true);
    assert.equal(scheduled.size, Number(shouldScroll));
    picker.props.onOpenChange(false);
    assert.equal(scheduled.size, 0);
    picker.props.onOpenChange(true);
    widget.componentWillUnmount();
    assert.equal(scheduled.size, 0);
  }
});

test('click-away cancels pending listener registration on unmount', () => {
  const scheduled = new Set();
  const listeners = new Set();
  const withClickAway = load('ming-ui/decorators/withClickAway.jsx', {
    'react-dom': {
      findDOMNode: () => { throw new Error('Unable to find node on an unmounted component.'); },
    },
  }, {
    document: {
      addEventListener: (_, listener) => listeners.add(listener),
      removeEventListener: (_, listener) => listeners.delete(listener),
    },
    setTimeout: callback => scheduled.add(callback) && callback,
    clearTimeout: callback => scheduled.delete(callback),
  });

  const Wrapped = withClickAway(() => null);
  const component = new Wrapped({});
  component.componentDidMount();
  for (const callback of scheduled) callback();
  scheduled.clear();
  assert.equal(listeners.size, 1);
  assert.doesNotThrow(() => component.checkClickAway());
  component.componentWillUnmount();
  assert.equal(listeners.size, 0);

  const shortLived = new Wrapped({});
  shortLived.componentDidMount();
  shortLived.componentWillUnmount();
  for (const callback of scheduled) callback();
  assert.equal(listeners.size, 0);
});
