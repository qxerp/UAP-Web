const assert = require('assert');
const path = require('path');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2'] });

const reducer = require('../src/pages/chat/redux/reducers/notice').default;

let state = reducer(undefined, { type: '@@INIT' });
state = reducer(state, { type: 'NOTICE_SET_CATEGORY_COUNTS', counts: { system: 2, app: 3, workflow: 4 } });
assert.deepStrictEqual(state.unreadByCategory, { system: 2, app: 3, workflow: 4 });
state = reducer(state, { type: 'NOTICE_NEW_MESSAGE', event: { eventId: 'app-1', eventType: 'app' } });
assert.deepStrictEqual(state.unreadByCategory, { system: 2, app: 4, workflow: 4 });
state = reducer(state, { type: 'NOTICE_CLEAR_CATEGORY_UNREAD', category: 'worksheet' });
assert.deepStrictEqual(state.unreadByCategory, { system: 2, app: 0, workflow: 4 });
state = reducer(state, { type: 'NOTICE_NEW_MESSAGE', event: { eventId: 'unknown-1' } });
assert.deepStrictEqual(state.unreadByCategory, { system: 2, app: 0, workflow: 4 });

console.log('notice category reducer regression passed');
