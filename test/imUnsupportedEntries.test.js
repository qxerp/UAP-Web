const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const addressBook = fs.readFileSync(path.join(root, 'src/pages/chat/lib/addressBook/constants.js'), 'utf8');
const sendToolbar = fs.readFileSync(path.join(root, 'src/pages/chat/components/SendToolbar/index.js'), 'utf8');
const cardToolbar = fs.readFileSync(path.join(root, 'src/pages/chat/components/CardToolbar/index.js'), 'utf8');
const mainToolbar = fs.readFileSync(path.join(root, 'src/pages/chat/containers/ChatList/Toolbar/index.jsx'), 'utf8');
const chatAdapter = fs.readFileSync(path.join(root, 'src/socket/chatAdapter.js'), 'utf8');
const socketIndex = fs.readFileSync(path.join(root, 'src/socket/index.js'), 'utf8');

const sidebar = addressBook.slice(addressBook.indexOf('export const SIDER_BAR_LIST'), addressBook.indexOf('export const SEARCH_GROUP_TYPES'));
assert.strictEqual(sidebar.includes('TYPES.NEW_FRIENDS'), false);
assert.strictEqual(sidebar.includes('TYPES.FRIENDS'), false);
const render = sendToolbar.slice(sendToolbar.lastIndexOf('render()'));
assert.strictEqual(render.includes('icon-chat-shake'), false);
assert.match(cardToolbar, /get toolItems\(\) \{\s*return \[\];\s*\}/);
assert.match(mainToolbar, /socketState === 2/);
assert.strictEqual(mainToolbar.includes('{false && ('), false);
assert.match(chatAdapter, /error\.status = response\.status/);
assert.match(chatAdapter, /this\.unavailable = true/);
assert.match(chatAdapter, /error\.status === 404/);
assert.match(socketIndex, /!window\.IM\.socket\.unavailable/);

console.log('unsupported IM entries regression passed');
