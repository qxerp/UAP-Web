const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Module = require('module');
const jsdom = require('jsdom');

const document = jsdom.jsdom('<!doctype html><html><body><button id="origin">origin</button><div id="root"></div></body></html>');
global.window = document.defaultView;
global.document = document;
global.navigator = window.navigator;
global._l = text => text;
global.HTMLElement = window.HTMLElement;
global.KeyboardEvent = window.KeyboardEvent;
global.Event = window.Event;
global.MouseEvent = window.MouseEvent;
global.requestAnimationFrame = callback => callback();
window.requestAnimationFrame = global.requestAnimationFrame;
global.cancelAnimationFrame = () => {};
window.cancelAnimationFrame = global.cancelAnimationFrame;
window.closeFns = {};
window.closeindex = 0;

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });
require.extensions['.less'] = () => {};
require.extensions['.jpg'] = (module, filename) => {
  module.exports = filename;
};

const React = require('react');
const ReactDOM = require('react-dom');
const ZhuRongjiMemorial = require('../src/components/ZhuRongjiMemorial').default;
const {
  ACHIEVEMENTS,
  BIOGRAPHY,
  QUOTATIONS,
  SOURCES,
} = require('../src/components/ZhuRongjiMemorial/content');

const root = document.getElementById('root');
const origin = document.getElementById('origin');
document.body.style.overflow = 'auto';
origin.focus();
ReactDOM.render(React.createElement(ZhuRongjiMemorial), root);
let escapedToLaterWindowListener = 0;
const handleLaterWindowKeyDown = event => {
  if (event.key === 'Escape') escapedToLaterWindowListener += 1;
};
window.addEventListener('keydown', handleLaterWindowKeyDown);

function press(key, target = window, options = {}) {
  const event = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
  target.dispatchEvent(event);
  return event;
}

press('z');
press('r');
press('j');

const dialog = document.querySelector('.zhuRongjiMemorial');
assert.ok(dialog, 'correct sequence should render the memorial');
assert.strictEqual(dialog.getAttribute('role'), 'dialog');
assert.strictEqual(dialog.getAttribute('aria-modal'), 'true');
assert.strictEqual(dialog.getAttribute('aria-labelledby'), 'zhuRongjiMemorialTitle');
assert.strictEqual(document.querySelectorAll('.zhuRongjiMemorial').length, 1);
assert.ok(dialog.textContent.includes('朱镕基同志'));
assert.ok(dialog.textContent.includes('1928 年 10 月—2026 年 8 月 12 日'));
assert.ok(!dialog.textContent.includes('1928 年 10 月 23 日'));
assert.ok(dialog.textContent.includes('新华社发'));
assert.strictEqual(ACHIEVEMENTS.length, 6);
assert.ok(ACHIEVEMENTS.some(item => item.detail === '推进金融改革并规范证券市场发展。'));
assert.ok(!dialog.textContent.includes('整顿金融秩序'));
assert.ok(BIOGRAPHY.includes('2026 年 8 月 12 日 11 时 06 分'));
assert.ok(QUOTATIONS.every(item => item.context && item.year && item.sourceId));
assert.ok(SOURCES.every(item => /^https:\/\//.test(item.url)));
assert.ok(!dialog.textContent.includes('我不求升官，也不怕丢官'));
assert.strictEqual(document.body.style.overflow, 'hidden');

press('z');
press('r');
press('j');
assert.strictEqual(document.querySelectorAll('.zhuRongjiMemorial').length, 1);

const portrait = dialog.querySelector('img');
portrait.dispatchEvent(new window.Event('error', { bubbles: true }));
assert.ok(document.querySelector('[data-testid="memorial-portrait-fallback"]'));

const closeButton = document.querySelector('[data-testid="memorial-close"]');
const scrollBody = dialog.querySelector('[data-testid="memorial-scroll-body"]');
assert.ok(scrollBody, 'memorial should have a dedicated scroll body');
assert.strictEqual(closeButton.parentNode, dialog, 'close button should stay outside the scrolling content');
assert.strictEqual(scrollBody.contains(closeButton), false);
const memorialStyles = fs.readFileSync(
  path.resolve(__dirname, '../src/components/ZhuRongjiMemorial/index.less'),
  'utf8',
);
assert.ok(
  /@media \(max-width: 719px\)[\s\S]*?\.zhuRongjiMemorialBody\s*\{[^}]*overflow-y:\s*auto;/m.test(memorialStyles),
  'mobile layout should scroll the inner body so the close button remains visible',
);
assert.strictEqual(document.activeElement, closeButton);
origin.focus();
const escapedForwardTab = press('Tab', origin);
assert.strictEqual(escapedForwardTab.defaultPrevented, true);
assert.strictEqual(document.activeElement, closeButton);
origin.focus();
const escapedBackwardTab = press('Tab', origin, { shiftKey: true });
assert.strictEqual(escapedBackwardTab.defaultPrevented, true);
const sourceLinks = document.querySelectorAll('.zhuRongjiMemorialContent footer a');
assert.strictEqual(document.activeElement, sourceLinks[sourceLinks.length - 1]);
closeButton.focus();
press('Tab', closeButton, { shiftKey: true });
assert.strictEqual(document.activeElement, sourceLinks[sourceLinks.length - 1]);
press('Tab', document.activeElement);
assert.strictEqual(document.activeElement, closeButton);
closeButton.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
assert.strictEqual(document.querySelector('.zhuRongjiMemorial'), null);
assert.strictEqual(document.activeElement, origin);
assert.strictEqual(document.body.style.overflow, 'auto');

press('z');
press('r');
press('j');
document
  .querySelector('[data-testid="memorial-overlay"]')
  .dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
assert.strictEqual(document.querySelector('.zhuRongjiMemorial'), null);
assert.strictEqual(document.body.style.overflow, 'auto');

press('z');
press('r');
press('j');
press('Escape', document.activeElement);
assert.strictEqual(document.querySelector('.zhuRongjiMemorial'), null);
assert.strictEqual(escapedToLaterWindowListener, 0);
assert.strictEqual(document.body.style.overflow, 'auto');

press('z');
press('r');
press('j');
assert.strictEqual(document.body.style.overflow, 'hidden');
ReactDOM.unmountComponentAtNode(root);
assert.strictEqual(document.body.style.overflow, 'auto');
window.removeEventListener('keydown', handleLaterWindowKeyDown);
console.log('Zhu Rongji memorial dialog passed');
window.close();
process.exit(0);
