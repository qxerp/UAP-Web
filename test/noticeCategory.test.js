const assert = require('assert');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const { getNoticeCategory } = require('../src/pages/chat/utils/noticeCategory');

assert.strictEqual(getNoticeCategory({ source: { module: 'app' } }), 'worksheet');
assert.strictEqual(getNoticeCategory({ sourceModule: 'worksheet' }), 'worksheet');
assert.strictEqual(getNoticeCategory({ inboxType: '43' }), 'worksheet');
assert.strictEqual(getNoticeCategory({ eventType: 'system' }), 'system');
assert.strictEqual(getNoticeCategory({ inboxType: '47' }), 'workflow');
assert.strictEqual(getNoticeCategory({ noticeType: 'NOTICE' }), 'workflow');
assert.strictEqual(getNoticeCategory({ payload: { noticeType: 'NOTICE' } }), 'workflow');
assert.strictEqual(getNoticeCategory({}), null);

console.log('notice category regression passed');
