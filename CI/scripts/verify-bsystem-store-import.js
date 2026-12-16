const fs = require('fs');
const path = require('path');

function fail(message) {
  console.error(message);
  process.exit(1);
}

const projectRoot = path.resolve(__dirname, '..', '..');
const targetFile = path.join(projectRoot, 'src', 'pages', 'chat', 'utils', 'noticeSocket.js');
const source = fs.readFileSync(targetFile, 'utf8');

const expectedImport = "import store from 'src/redux/configureStore';";

if (!source.includes(expectedImport)) {
  fail(`Expected noticeSocket.js to contain: ${expectedImport}`);
}

console.log('noticeSocket store import matches expected root Redux entry');
