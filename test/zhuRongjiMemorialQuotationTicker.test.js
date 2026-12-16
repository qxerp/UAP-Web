const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Module = require('module');
const jsdom = require('jsdom');

const document = jsdom.jsdom('<!doctype html><html><body><div id="root"></div></body></html>');
global.window = document.defaultView;
global.document = document;
global.navigator = window.navigator;
global._l = text => text;

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
Module._initPaths();
require('babel-register')({ babelrc: false, presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'] });
require.extensions['.less'] = () => {};

const React = require('react');
const ReactDOM = require('react-dom');
const QuotationTicker = require('../src/components/ZhuRongjiMemorial/QuotationTicker').default;
const { QUOTATIONS } = require('../src/components/ZhuRongjiMemorial/content');

const APPROVED_QUOTATIONS = [
  {
    text: '不管前面是地雷阵还是万丈深渊，我都将一往无前，义无反顾。',
    context: '新一届国务院总理记者招待会',
    year: '1998',
    sourceId: 'press-remarks',
  },
  {
    text: '牢记自己是人民公仆，全心全意为人民服务。',
    context: '新一届国务院第一次全体会议',
    year: '1998',
    sourceId: 'press-remarks',
  },
  {
    text: '为政清廉，办事高效，做问心无愧的人民公仆。',
    context: '《朱镕基上海讲话实录》',
    year: '1987—1991',
    sourceId: 'shanghai-records',
  },
  {
    text: '他是一个清官，不是贪官……朱镕基还是办了一点实事。',
    context: '九届全国人大三次会议记者招待会',
    year: '2000',
    sourceId: 'press-remarks',
  },
  {
    text: '人命关天……竟搞出这样的豆腐渣工程。',
    context: '江西九江抗洪抢险现场',
    year: '1998',
    sourceId: 'press-remarks',
  },
];

const getAtRuleBlock = (styles, header) => {
  const headerStart = styles.indexOf(header);
  const openingBrace = styles.indexOf('{', headerStart);
  let depth = 1;
  let index = openingBrace + 1;

  assert.notStrictEqual(headerStart, -1, `Missing ${header}`);
  assert.notStrictEqual(openingBrace, -1, `Missing opening brace for ${header}`);
  while (depth && index < styles.length) {
    if (styles[index] === '{') depth += 1;
    if (styles[index] === '}') depth -= 1;
    index += 1;
  }
  assert.strictEqual(depth, 0, `Missing closing brace for ${header}`);
  return styles.slice(openingBrace + 1, index - 1);
};

const getRuleBody = (styles, selectors) => {
  const rulePattern = /([^{}]+)\{([^{}]*)\}/g;
  let match = rulePattern.exec(styles);

  while (match) {
    const ruleSelectors = match[1].split(',').map(selector => selector.trim());
    if (ruleSelectors.length === selectors.length && ruleSelectors.every((selector, index) => selector === selectors[index])) {
      return match[2];
    }
    match = rulePattern.exec(styles);
  }
  assert.fail(`Missing CSS rule for ${selectors.join(', ')}`);
};

const assertDeclaration = (ruleBody, declaration) => {
  assert.ok(
    ruleBody.split(';').some(item => item.trim() === declaration),
    `Missing declaration ${declaration}`,
  );
};

const getRenderedQuotations = group =>
  Array.from(group.querySelectorAll('blockquote')).map(quote => ({
    text: quote.querySelector('p').textContent,
    citation: quote.querySelector('cite').textContent,
  }));

ReactDOM.render(React.createElement(QuotationTicker, { quotations: QUOTATIONS }), document.getElementById('root'));

const viewport = document.querySelector('[data-testid="memorial-quotation-viewport"]');
const track = document.querySelector('[data-testid="memorial-quotation-track"]');
const groups = document.querySelectorAll('.zhuRongjiMemorialQuotationGroup');
assert.ok(viewport);
assert.ok(track);
assert.strictEqual(viewport.getAttribute('tabindex'), '0');
assert.ok(viewport.getAttribute('aria-label').includes('聚焦或悬停可暂停'));
assert.strictEqual(groups.length, 2);
assert.strictEqual(groups[0].hasAttribute('aria-hidden'), false);
assert.strictEqual(groups[1].getAttribute('aria-hidden'), 'true');
assert.strictEqual(QUOTATIONS.length, 5);
assert.deepStrictEqual(QUOTATIONS, APPROVED_QUOTATIONS);
assert.strictEqual(groups[0].querySelectorAll('blockquote').length, 5);
assert.strictEqual(groups[1].querySelectorAll('blockquote').length, 5);
const expectedRenderedQuotations = APPROVED_QUOTATIONS.map(item => ({
  text: `“${item.text}”`,
  citation: `${item.year} · ${item.context}`,
}));
assert.deepStrictEqual(getRenderedQuotations(groups[0]), expectedRenderedQuotations);
assert.deepStrictEqual(getRenderedQuotations(groups[1]), expectedRenderedQuotations);
assert.deepStrictEqual(getRenderedQuotations(groups[1]), getRenderedQuotations(groups[0]));

const styles = fs.readFileSync(
  path.resolve(__dirname, '../src/components/ZhuRongjiMemorial/index.less'),
  'utf8',
);
const viewportRule = getRuleBody(styles, ['.zhuRongjiMemorialQuotationViewport']);
const trackRule = getRuleBody(styles, ['.zhuRongjiMemorialQuotationTrack']);
const pausedTrackRule = getRuleBody(styles, [
  '.zhuRongjiMemorialQuotationViewport:hover .zhuRongjiMemorialQuotationTrack',
  '.zhuRongjiMemorialQuotationViewport:focus-within .zhuRongjiMemorialQuotationTrack',
  '.zhuRongjiMemorialQuotationViewport:active .zhuRongjiMemorialQuotationTrack',
]);
const reducedMotionStyles = getAtRuleBlock(styles, '@media (prefers-reduced-motion: reduce)');
const reducedMotionTrackRule = getRuleBody(reducedMotionStyles, ['.zhuRongjiMemorialQuotationTrack']);
const hiddenDuplicateRule = getRuleBody(reducedMotionStyles, ['.zhuRongjiMemorialQuotationGroup[aria-hidden=\'true\']']);
const quotationKeyframes = getAtRuleBlock(styles, '@keyframes zhuRongjiMemorialQuotationScroll');
const quotationKeyframesFromRule = getRuleBody(quotationKeyframes, ['from']);
const quotationKeyframesToRule = getRuleBody(quotationKeyframes, ['to']);

assertDeclaration(viewportRule, 'height: 230px');
assertDeclaration(viewportRule, 'overflow-x: hidden');
assertDeclaration(viewportRule, 'overflow-y: auto');
assertDeclaration(viewportRule, 'mask-image: linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)');
assertDeclaration(viewportRule, '-webkit-mask-image: linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)');
assertDeclaration(trackRule, 'animation: zhuRongjiMemorialQuotationScroll 35s linear infinite');
assertDeclaration(pausedTrackRule, 'animation-play-state: paused');
assertDeclaration(reducedMotionTrackRule, 'animation: none');
assertDeclaration(reducedMotionTrackRule, 'transform: none');
assertDeclaration(hiddenDuplicateRule, 'display: none');
assertDeclaration(quotationKeyframesFromRule, 'transform: translateY(0)');
assertDeclaration(quotationKeyframesToRule, 'transform: translateY(-50%)');

ReactDOM.unmountComponentAtNode(document.getElementById('root'));
window.close();
console.log('Zhu Rongji memorial quotation ticker passed');
process.exit(0);
