const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const less = require('less');
const { chromium } = require('playwright');
const { loadReactModule } = require('../test/raven-builder-go/render-module.cjs');

(async () => {
  const catalog = {};
  vm.runInNewContext(fs.readFileSync('locale/vi/mdTranslation.js', 'utf8'), catalog);
  global._l = (key, ...args) => (catalog.translations[key] || key).replace(/%([0-9]+)/g, (_, n) => args[n]);
  const Workspace = loadReactModule('src/components/Mingo/modules/RavenBuilderGo/components/PlanWorkspace.jsx').default;
  const html = renderToStaticMarkup(React.createElement(Workspace, { plan: { overview: { applicationName: 'Quản lý Marketing' }, customActions: [{ logicalKey: 'action' }] } }));
  const css = (await less.render(fs.readFileSync('src/components/Mingo/modules/RavenBuilderGo/style.less', 'utf8'))).css;
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_EXECUTABLE ? { executablePath: process.env.CHROME_EXECUTABLE } : {}) });
  try {
    const page = await browser.newPage();
    for (const width of [1200, 800, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await page.setContent(`<style>*{box-sizing:border-box}body{margin:0;font:14px Arial}.anticon{display:inline-block;width:14px}${css}</style><div class="ravenBuilderGo">${html}</div>`);
      const metrics = await page.locator('.ravenBuilderGo__sectionNav button').evaluateAll(buttons => buttons.map(button => {
        const icon = button.querySelector('.anticon');
        const label = button.querySelector('span:not(.anticon)');
        return { icon: icon.getBoundingClientRect().width, label: label.getBoundingClientRect().width, lineHeight: parseFloat(getComputedStyle(label).lineHeight), height: label.getBoundingClientRect().height };
      }));
      assert.ok(metrics.every(m => m.icon <= 20), `icons consume label space at ${width}: ${JSON.stringify(metrics)}`);
      if (width >= 768) assert.ok(metrics.every(m => m.label > 100), `labels are squeezed at ${width}: ${JSON.stringify(metrics)}`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `page overflows at ${width}`);
      console.log(`Vietnamese workspace layout passed at ${width}px`);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
