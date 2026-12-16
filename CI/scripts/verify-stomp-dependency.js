const fs = require('fs');
const path = require('path');

function fail(message) {
  console.error(message);
  process.exit(1);
}

const projectRoot = path.resolve(__dirname, '..', '..');
const packageJsonPath = path.join(projectRoot, 'package.json');
const noticeSocketPath = path.join(projectRoot, 'src', 'pages', 'chat', 'utils', 'noticeSocket.js');

const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
const dependencyVersion = packageJson.dependencies && packageJson.dependencies['@stomp/stompjs'];

if (!dependencyVersion) {
  fail('Missing dependency declaration: @stomp/stompjs');
}

const socketSource = fs.readFileSync(noticeSocketPath, 'utf8');

if (!socketSource.includes("from '@stomp/stompjs'")) {
  fail('noticeSocket.js no longer imports @stomp/stompjs as expected');
}

try {
  const resolved = require.resolve('@stomp/stompjs', { paths: [projectRoot] });
  console.log(`@stomp/stompjs declared as ${dependencyVersion}`);
  console.log(`Resolved module path: ${resolved}`);
} catch (error) {
  fail(`Unable to resolve @stomp/stompjs from pd-openweb: ${error.message}`);
}
