const assert = require('assert');
const fs = require('fs');
const path = require('path');

const readSource = relativePath => fs.readFileSync(path.resolve(__dirname, '..', relativePath), 'utf8');
const componentSource = readSource('src/pages/AppHomepage/Dashboard/ChartFavorites/index.jsx');
const dashboardSource = readSource('src/pages/AppHomepage/Dashboard/index.jsx');
const dashboardSettingSource = readSource('src/pages/AppHomepage/Dashboard/DashboardSetting.jsx');
const chartCardSource = readSource('src/pages/Statistics/Card/Card.jsx');
const moreOverlaySource = readSource('src/pages/Statistics/Card/MoreOverlay.jsx');

assert.match(
  componentSource,
  /from ['"]src\/pages\/Statistics\/Card['"]/,
  'ChartFavorites must import the public ChartCard module',
);
assert.doesNotMatch(
  componentSource,
  /Statistics\/Card\/Card/,
  'ChartFavorites must never import the private Card/Card implementation',
);
assert.doesNotMatch(componentSource, /\.slice\(\s*0\s*,\s*8\s*\)/, 'the dashboard must not truncate favorites');
assert.match(componentSource, /rootMargin:\s*['"]240px 0px['"]/, 'lazy loading must use a 240px observer margin');
assert.match(componentSource, /rowHeight=\{320\}/, 'each grid row must retain a 320px chart height');
assert.match(componentSource, /breakpoints=\{\{ lg: 900, sm: 0 \}\}/, 'the responsive grid must collapse below 900px');
assert.match(componentSource, /cols=\{\{ lg: 2, sm: 1 \}\}/, 'the grid must use two desktop columns and one narrow column');
assert.match(componentSource, /draggableHandle="\.chartFavoriteDragHandle"/, 'chart dragging must be restricted to the handle');
assert.match(
  componentSource,
  /favoriteApi\.getAllFavorites\(\{\s*type:\s*2,\s*projectId\s*\}\)/,
  'ChartFavorites must request chart favorites for the current project',
);
assert.doesNotMatch(componentSource, /\bscope\b/, 'ChartFavorites must not send or depend on an organization scope');
assert.match(
  componentSource,
  /\[projectId,\s*refreshKey\]/,
  'ChartFavorites must reload when the current project changes',
);
assert.match(
  dashboardSource,
  /chartCollect\s*!==\s*false\s*&&\s*!isExternal/,
  'the desktop dashboard must mount chart favorites only when enabled and non-external',
);
assert.doesNotMatch(dashboardSource, /chartCollectScope/, 'the dashboard must not pass or save chartCollectScope');
assert.doesNotMatch(dashboardSettingSource, /chartCollectScope/, 'personal dashboard settings must not expose chartCollectScope');
assert.match(
  dashboardSettingSource,
  /_l\(['"]应用['"]\)[\s\S]*displayApp/,
  'personal dashboard settings must expose the bottom application-area switch',
);
assert.match(
  dashboardSource,
  /displayApp\s*!==\s*false\s*&&\s*\([\s\S]*<AppGrid/,
  'the application switch must gate only the bottom AppGrid area',
);
assert.doesNotMatch(
  dashboardSettingSource,
  /_l\(['"]当前组织['"]\)|_l\(['"]所有已加入组织['"]\)/,
  'personal dashboard settings must keep only the chart favorite on/off switch',
);
assert.match(
  chartCardSource,
  /onLoadError\(error\)/,
  'the public ChartCard must forward load failures so permission responses can remove the slot',
);
assert.match(
  moreOverlaySource,
  /componentWillReceiveProps[\s\S]*favoriteController\.reconcile\(nextIdentity\)/,
  'MoreOverlay must reconcile favorite state when its chart identity changes',
);
assert.match(
  moreOverlaySource,
  /favoriteController\.reconcile\(nextIdentity,\s*nextProps\.favorite\s*===\s*true\)/,
  'MoreOverlay must reconcile authoritative favorite props even while a same-identity request is pending',
);
assert.match(
  moreOverlaySource,
  /componentWillUnmount\(\)\s*{\s*this\.favoriteController\.dispose\(\)/,
  'MoreOverlay must dispose pending favorite requests when unmounted',
);
assert.doesNotMatch(
  moreOverlaySource,
  /account\.projects/,
  'chart favorite visibility must follow accessible applications instead of the current organization list',
);

console.log('chart favorites module boundary passed');
