const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const readSource = relativePath => fs.readFileSync(path.join(root, relativePath), 'utf8');

const displayRow = readSource('src/pages/widgetConfig/widgetDisplay/displayRow.jsx');
const widgetOperation = readSource('src/pages/widgetConfig/widgetDisplay/components/WidgetOperation.jsx');

assert.match(displayRow, /isWorksheetInheritanceEnabled/);
assert.match(
  displayRow,
  /\{isWorksheetInheritanceEnabled\(\) && <Components\.WidgetInherit \{\.\.\.props\} \/>\}/,
);
assert.doesNotMatch(displayRow, /\{\/\*\s*<Components\.WidgetInherit/);
assert.match(widgetOperation, /isWorksheetInheritanceEnabled/);
assert.match(widgetOperation, /\{isWorksheetInheritanceEnabled\(\) && inheritable !== true && canSetInherit\(data\) && \(/);
assert.match(widgetOperation, /\{isWorksheetInheritanceEnabled\(\) && inheritable === true && \(/);
assert.doesNotMatch(widgetOperation, /\{\/\*\s*\{inheritable !== true && canSetInherit\(data\)/);

console.log('worksheet inheritance entries follow the global switch');
