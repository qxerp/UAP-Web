const assert = require('assert');
const fs = require('fs');
const path = require('path');

const readSource = relativePath => fs.readFileSync(path.resolve(__dirname, '..', relativePath), 'utf8');
const dashboardSource = readSource('src/pages/AppHomepage/Dashboard/index.jsx');
const dashboardSettingSource = readSource('src/pages/AppHomepage/Dashboard/DashboardSetting.jsx');

assert.match(
  dashboardSettingSource,
  /_l\(['"]应用['"]\)[\s\S]*checked=\{displayApp\}[\s\S]*displayApp:\s*!displayApp/,
  'custom dashboard settings must expose a persisted application-area switch',
);
assert.match(
  dashboardSource,
  /displayApp\s*!==\s*false\s*&&\s*\(\s*<CardItem>[\s\S]*?<AppGrid/,
  'displayApp must gate the bottom AppGrid card',
);
assert.match(
  dashboardSource,
  /chartCollect\s*!==\s*false[\s\S]*<ChartFavorites[\s\S]*displayApp\s*!==\s*false/,
  'the application-area switch must not gate chart favorites or earlier dashboard sections',
);

console.log('dashboard application area contracts passed');
