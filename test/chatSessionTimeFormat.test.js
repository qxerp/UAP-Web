const assert = require('assert');
const path = require('path');
const Module = require('module');

process.env.TZ = 'Asia/Shanghai';
global._l = (value, ...args) => value.replace(/%(\d+)/g, (match, index) => args[index]);
global.md = { global: { Account: { accountId: 'account-1' } } };
global.localStorage = { getItem: () => null };
process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const originalLoad = Module._load;
Module._load = function loadChatUtilsDependency(request, parent, isMain) {
  if (request === 'src/util') return { htmlDecodeReg: value => value };
  if (request === 'src/components/emotion/emotion') return { parse: value => value };
  return originalLoad.call(this, request, parent, isMain);
};

const { formatSessionList } = require('../src/pages/chat/utils');
const RealDate = Date;
const fixedNow = new RealDate('2026-08-15T04:00:00.000Z').getTime();
global.Date = class extends RealDate {
  constructor(...args) {
    super(...(args.length ? args : [fixedNow]));
  }

  static now() {
    return fixedNow;
  }
};

try {
  const cases = [
    ['2026-08-15T07:23:45.123Z', '15:23'],
    ['2026-08-14T07:23:45.123Z', '昨天 15:23'],
    ['2026-08-12T07:23:45.123Z', '8月12日'],
    ['2025-08-12T07:23:45.123Z', '2025/8/12'],
  ];
  cases.forEach(([time, expected]) => {
    const result = formatSessionList([
      {
        value: 'group-1',
        type: 2,
        name: '巡检群',
        logo: '',
        count: 0,
        isSilent: false,
        isPush: true,
        top_info: { isTop: false },
        msg: { con: '' },
        time,
      },
    ]);
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].time, expected, `RFC3339 date ${time} must format for its calendar branch`);
    assert.strictEqual(result[0]._time, time, 'the original timestamp must remain available for ordering');
  });
} finally {
  global.Date = RealDate;
  Module._load = originalLoad;
}

console.log('chat session RFC3339 time regression passed');
