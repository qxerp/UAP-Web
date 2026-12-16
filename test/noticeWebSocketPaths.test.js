const assert = require('assert');
const fs = require('fs');

const source = fs.readFileSync(
  require.resolve('../src/pages/chat/utils/noticeSocket.js'),
  'utf8',
);

assert.match(
  source,
  /port\s*===\s*['"]30001['"]\s*\|\|\s*port\s*===\s*['"]30002['"]/, 
  'enterprise dev port 30002 must use the backend notice websocket',
);

console.log('notice websocket dev path regression passed');
