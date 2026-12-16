const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const { loadModule } = require('./raven-builder-go/load-module.cjs');
const { localizedReactText } = loadModule('src/util/localizedReactText.js');

test('localized sentence can reorder interactive React values without converting them to text', () => {
  const link = React.createElement('a', { href: '/history', key: 'history' }, 'History');
  const nodes = localizedReactText('See %1 in %0.', [link, '<records>']);
  assert.equal(nodes.find(node => node === link), link);
  assert.equal(ReactDOMServer.renderToStaticMarkup(React.createElement('div', null, nodes)), '<div>See &lt;records&gt; in <a href="/history">History</a>.</div>');
});

test('repeated, multi-digit, and unknown placeholders preserve their values', () => {
  const values = Array.from({ length: 11 }, (_, index) => index);
  assert.deepEqual(localizedReactText('%10 / %0 / %10 / %99', values), ['', 10, ' / ', 0, ' / ', 10, ' / ', '%99', '']);
});
