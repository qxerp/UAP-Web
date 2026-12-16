const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const path = require('path');
const source = fs.readFileSync(path.join(__dirname, '../../src/socket/customNotice/index.js'), 'utf8');
const start = source.indexOf("$('body').on('click', 'a'");
const code = source.slice(start, source.indexOf("socket.on('custom'", start));
let handler;
const context = { $: value => ({
  on(event, selector, callback) { handler = callback; },
  closest(selector) { return selector === '.customNotification' ? { length: 1 } : { attr: key => value[key] }; },
  attr: key => value[key],
}) };
vm.runInNewContext(code, context);
for (const attrs of [
  { download: '', rel: 'external', href: '/file/download?fileName=MixedCase.xlsx' },
  { download: 'MixedCase.xlsx', href: '/file/download?fileName=MixedCase.xlsx' },
  { rel: 'external', href: '/wwwapi/package/appFile/export/download?sourceId=abc' },
]) {
  let prevented = false;
  handler.call(attrs, { target: attrs, preventDefault() { prevented = true; } });
  assert.strictEqual(prevented, false, `notification swallowed download ${attrs.href}`);
}
console.log('Notification download links preserve native browser behavior');
