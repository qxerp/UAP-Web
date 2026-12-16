const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const jsdom = require('jsdom');
const makeDocument = html => jsdom.jsdom(html, { url: 'https://example.test/public/view/id' });
const source = fs.readFileSync(path.join(__dirname, '../src/components/ShareCardMetadata/metadata.js'), 'utf8');
const modulePromise = import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

test('share metadata treats text as data, resolves images, and restores prior head state', async () => {
  const { applyShareCardMetadata } = await modulePromise;
  const doc = makeDocument('<head><meta name="description" content="before"></head>');
  const cleanup = applyShareCardMetadata({ title: '<img onerror=alert(1)>', description: 'Description', iconImagePath: '/card.png' }, doc);
  assert.equal(doc.querySelector('meta[property="og:title"]').content, '<img onerror=alert(1)>');
  assert.equal(doc.querySelector('meta[property="og:image"]').content, 'https://example.test/card.png');
  assert.equal(doc.querySelector('meta[name="description"]').content, 'Description');
  assert.equal(doc.querySelector('img'), null);
  cleanup();
  assert.equal(doc.querySelector('meta[property="og:title"]'), null);
  assert.equal(doc.querySelector('meta[name="description"]').content, 'before');
});

test('script image URLs are omitted and missing configuration leaves head untouched', async () => {
  const { applyShareCardMetadata } = await modulePromise;
  const doc = makeDocument('<head></head>');
  applyShareCardMetadata(undefined, doc)();
  assert.equal(doc.head.children.length, 0);
  const cleanup = applyShareCardMetadata({ title: 'Title', iconImagePath: 'javascript:alert(1)' }, doc);
  assert.equal(doc.querySelector('meta[property="og:image"]'), null);
  cleanup();
  assert.equal(doc.head.children.length, 0);
});
