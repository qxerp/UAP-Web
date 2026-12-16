const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { gettextToI18next } = require('i18next-conv');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');
const ApplicationCard = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/ApplicationCard.jsx').default;
const plan = { overview: { applicationName: 'Marketing' } };

for (const language of ['vi', 'ms', 'en']) {
  const ctx = {};
  vm.runInNewContext(fs.readFileSync(`locale/${language}/mdTranslation.js`, 'utf8'), ctx);
  for (const [state, open, verified] of [['PLAN_READY', false, false], ['PLAN_READY', true, false], ['PARTIAL_SUCCESS', false, false], ['SUCCEEDED', false, false], ['SUCCEEDED', false, true], ['CORE_BUILDING', false, false]]) {
    test(`${language} Raven card ${state}/${open}/${verified} renders translated fixed copy`, () => {
      const prior = global._l;
      global._l = (key, ...args) => (ctx.translations[key] || key).replace(/%([0-9]+)/g, (_, n) => args[n]);
      try {
        const html = renderToStaticMarkup(React.createElement(ApplicationCard, { plan, open, state: { state, currentPlanVersion: 1, activeJob: { status: state, verification: { verified, findings: [] } } } }));
        assert.doesNotMatch(html, /[\u3400-\u9fff]/);
        if (state === 'PLAN_READY' && !open) {
          if (language === 'vi') assert.match(html, /Mở trình tạo ứng dụng/);
          if (language === 'ms') assert.match(html, /Buka pembina aplikasi/);
        }
      } finally { global._l = prior; }
    });
  }
  test(`${language} card PO translations survive rebuilding runtime catalogs`, async () => {
    const built = JSON.parse(await gettextToI18next(language, fs.readFileSync(`locale/${language}/mdTranslation.po`, 'utf8')));
    for (const file of ['ApplicationCard', 'AcceptanceSummary']) {
      const source = fs.readFileSync(`src/components/Mingo/modules/RavenBuilderGo/components/${file}.jsx`, 'utf8');
      for (const [, key] of source.matchAll(/_l\('([^']+)'/g)) assert.equal(built[key], ctx.translations[key], `${language}: ${key}`);
    }
  });
}
