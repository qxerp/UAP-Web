const assert = require('assert');
const fs = require('fs');
const path = require('path');

const appPath = path.resolve(__dirname, '../src/router/App.jsx');
const appSource = fs.readFileSync(appPath, 'utf8');
const guardedMountPattern = /!window\.isPublicApp\s*&&\s*<ZhuRongjiMemorial\s*\/>/g;

function assertAppMount(source) {
  const importMatches = source.match(/import ZhuRongjiMemorial from 'src\/components\/ZhuRongjiMemorial';/g) || [];
  const portalBranchStart = source.indexOf('if (md.global.Account.isPortal) {');
  const mainReturnMatch = /return\s*\(\s*<div id="wrapper" className=\{cx/.exec(source.slice(portalBranchStart));

  assert.strictEqual(importMatches.length, 1, 'App should import the memorial exactly once');
  assert.notStrictEqual(portalBranchStart, -1, 'App should retain the portal early-return branch');
  assert.ok(mainReturnMatch, 'App should retain the main non-portal wrapper return');

  const mainReturnStart = portalBranchStart + mainReturnMatch.index;
  const portalSegment = source.slice(portalBranchStart, mainReturnStart);
  const mainSegment = source.slice(mainReturnStart);
  const portalMounts = portalSegment.match(/ZhuRongjiMemorial/g) || [];
  const mainMounts = mainSegment.match(/<ZhuRongjiMemorial\s*\/>/g) || [];
  const guardedMainMounts = mainSegment.match(guardedMountPattern) || [];

  assert.strictEqual(portalMounts.length, 0, 'the portal branch must not reference or mount the memorial');
  assert.strictEqual(mainMounts.length, 1, 'the main non-portal return should mount the memorial exactly once');
  assert.strictEqual(guardedMainMounts.length, 1, 'the main memorial mount must exclude public pages');
  assert.ok(
    source.indexOf('<ZhuRongjiMemorial />') >= mainReturnStart,
    'the memorial mount must be inside the main non-portal return',
  );
}

const memorialModulePaths = [
  '../src/components/ZhuRongjiMemorial/index.jsx',
  '../src/components/ZhuRongjiMemorial/content.js',
  '../src/components/ZhuRongjiMemorial/sequenceDetector.js',
];
const allowedImports = specifier =>
  specifier === 'react' || specifier === 'react-dom' || specifier.startsWith('./');
const directSideEffectPatterns = [
  /\bfetch\s*\(/,
  /\bXMLHttpRequest\b/,
  /\bWebSocket\b/,
  /\bEventSource\b/,
  /\bsendBeacon\s*\(/,
  /\baxios\b/,
  /\bajax\s*\(/,
  /\blocalStorage\b/,
  /\bsessionStorage\b/,
  /\bIM\.socket\b/,
  /chat-ws/,
  /notice-ws/,
  /\bredux\b/,
];

function getImportSpecifiers(source) {
  const importStatements = source.match(/^\s*import\b[\s\S]*?;\s*$/gm) || [];
  return importStatements.map(statement => {
    const match =
      statement.match(/\bfrom\s+['"]([^'"]+)['"]/) || statement.match(/^\s*import\s+['"]([^'"]+)['"]/);
    assert.ok(match, `unable to parse import statement: ${statement.trim()}`);
    return match[1];
  });
}

function assertMemorialModuleIsolation(moduleSources) {
  moduleSources.forEach(({ modulePath, source }) => {
    getImportSpecifiers(source).forEach(specifier => {
      assert.ok(allowedImports(specifier), `${modulePath} imports disallowed dependency: ${specifier}`);
    });
    assert.ok(
      !directSideEffectPatterns.some(pattern => pattern.test(source)),
      `${modulePath} must not directly access network, storage, sockets, chat, notices, or Redux`,
    );
  });
}

assertAppMount(appSource);

const portalMountSource = appSource
  .replace('        {!window.isPublicApp && <ZhuRongjiMemorial />}\n', '')
  .replace('          <PortalPageHeaderRoute />', '          {!window.isPublicApp && <ZhuRongjiMemorial />}\n          <PortalPageHeaderRoute />');
assert.throws(() => assertAppMount(portalMountSource), /portal branch must not reference or mount/);

const memorialModuleSources = memorialModulePaths.map(modulePath => ({
  modulePath,
  source: fs.readFileSync(path.resolve(__dirname, modulePath), 'utf8'),
}));
assertMemorialModuleIsolation(memorialModuleSources);
assert.throws(
  () => assertMemorialModuleIsolation([
    { modulePath: 'content.js', source: "import axios from 'axios';\n" },
  ]),
  /imports disallowed dependency: axios/,
);
assert.throws(
  () => assertMemorialModuleIsolation([
    { modulePath: 'sequenceDetector.js', source: "window.localStorage.getItem('memorial');\n" },
  ]),
  /must not directly access network, storage, sockets, chat, notices, or Redux/,
);

console.log('Zhu Rongji memorial root mount passed');
