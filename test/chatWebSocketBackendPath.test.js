const assert = require('assert');
const fs = require('fs');

const source = fs.readFileSync(
  require.resolve('../src/socket/chatAdapter.js'),
  'utf8',
);

assert.match(
  source,
  /apiServer.*chat-ws|port\s*===\s*['"]30001['"]\s*\|\|\s*port\s*===\s*['"]30002['"]/, 
  'enterprise chat websocket must target the backend instead of port 30002',
);

console.log('chat websocket backend path regression passed');
