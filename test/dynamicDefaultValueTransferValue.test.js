const assert = require('assert');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'],
});

global._l = (...args) => args[0];

// 动态默认值写回时依赖该正则识别 $控件id$ 标签，识别失败会被当成静态文本直接显示成控件 id
const { FIELD_REG_EXP } = require('../src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/config');

const objectId = '5e047c2ab2bfdd0001e9b8f9'; // 24 位 ObjectId 控件（老工作表）
const uuid = '39104d23-d47a-4a43-9813-6aa8415460c0';
const id36 = 'a'.repeat(36);

const matchTags = value => {
  FIELD_REG_EXP.lastIndex = 0;
  return value.match(FIELD_REG_EXP) || [];
};

assert.deepStrictEqual(matchTags(`$${objectId}$`), [`$${objectId}$`]);
assert.deepStrictEqual(matchTags(`$${uuid}$`), [`$${uuid}$`]);
assert.deepStrictEqual(matchTags(`$${id36}$`), [`$${id36}$`]);
assert.deepStrictEqual(matchTags(`$${objectId}~${uuid}$`), [`$${objectId}~${uuid}$`]);
assert.deepStrictEqual(matchTags(`前缀$${objectId}$后缀`), [`$${objectId}$`]);
// 普通文本 / 系统关键字之外的常量不能被误判成字段
assert.deepStrictEqual(matchTags('普通文本'), []);
assert.deepStrictEqual(matchTags('$100$'), []);
assert.deepStrictEqual(matchTags(`$${objectId}`), []);

console.log('dynamic default value FIELD_REG_EXP regression passed');
