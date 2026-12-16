const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { loadReactModule } = require('./raven-builder-go/render-module.cjs');

test('organization options translate at display time while retaining canonical values', () => {
  global._l = key => key;
  const options = loadReactModule('src/utils/organizationOptions.js');
  const original = JSON.stringify([options.scaleList, options.depList, options.rankList]);
  const context = {};
  vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js', 'utf8'), context);
  global._l = key => context.translations[key] || key;
  assert.equal(options.getOrganizationOptionLabel(options.scaleList[0]), '20 or fewer employees');
  assert.equal(options.getOrganizationOptionLabel(options.rankList[0]), 'President / General Manager / CEO');
  assert.equal(options.getOrganizationOptionLabel(options.depList[0]), 'Executive Office');
  assert.equal(options.getOrganizationOptionLabel('专业服务业（广告，咨询等）'), 'Professional services (advertising, consulting, etc.)');
  assert.equal(options.getOrganizationOptionLabel('非盈利组织，NGO，协会等 '), 'Nonprofits, NGOs and associations');
  assert.equal(options.getOrganizationOptionLabel('Custom Industry'), 'Custom Industry');
  assert.equal(JSON.stringify([options.scaleList, options.depList, options.rankList]), original);
});

for (const language of ['en', 'ja', 'zh-Hant', 'vi', 'ms', 'ko']) {
  test(`organization option labels have complete ${language} catalog coverage`, () => {
    const source = fs.readFileSync('src/utils/organizationOptions.js', 'utf8');
    const context = {};
    vm.runInNewContext(fs.readFileSync(`locale/${language}/mdTranslation.js`, 'utf8'), context);
    for (const match of source.matchAll(/_l\('([^']+)'\)/g)) assert.ok(context.translations[match[1]], `${language}: ${match[1]}`);
  });
}

test('create form keeps original IDs and canonical payloads when choosing translated options', async () => {
  const esbuild = require('esbuild');
  const Module = require('node:module');
  const path = require('node:path');
  const root = process.cwd();
  const result = await esbuild.build({
    entryPoints: ['src/pages/account/container/create.jsx'], bundle: true, platform: 'node', format: 'cjs', write: false,
    external: ['react', 'styled-components', 'lodash', 'classnames', 'xss'],
    plugins: [{ name: 'organization-form-surfaces', setup(build) {
      build.onResolve({ filter: /^(ming-ui|src\/api\/.*|src\/util(?:\/pssId)?|\.\.\/(?:util|config)|.*\.less)$/ }, args => ({ path: args.path, namespace: 'mock' }));
      build.onLoad({ filter: /.*/, namespace: 'mock' }, args => ({ contents: args.path === 'ming-ui'
        ? 'export function Dropdown(){return null;} export function RadioGroup(){return null;}'
        : args.path === '../util'
          ? 'export const inputFocusFn=()=>{}, inputBlurFn=()=>{}, setWarnningData=()=>({}), getDataByFilterXSS=x=>x;'
          : args.path === 'src/util' ? 'export const getRequest=()=>({}),mdAppResponse=()=>{};'
            : args.path === 'src/util/pssId' ? 'export const setPssId=()=>{};' : 'export default {};', loader: 'js' }));
    } }],
  });
  const mod = new Module(path.join(root, 'org-form-test.cjs'), module);
  mod.filename = path.join(root, 'org-form-test.cjs'); mod.paths = Module._nodeModulePaths(root);
  const catalog = {};
  vm.runInNewContext(fs.readFileSync('locale/en/mdTranslation.js', 'utf8'), catalog);
  global._l = key => catalog.translations[key] || key;
  global.md = { global: { Config: { IsLocal: true } } };
  try {
    mod._compile(result.outputFiles[0].text, mod.filename);
    let changed;
    const form = new mod.exports.default({ registerData: { company: {} }, onChangeData: value => { changed = value; } });
    form.state.industryList = [{ id: '1', name: '专业服务业（广告，咨询等）' }];
    form.setState = value => Object.assign(form.state, value);
    const dropdowns = [];
    function visit(node) {
      if (!node || typeof node !== 'object') return;
      if (node.props && Array.isArray(node.props.data)) dropdowns.push(node.props);
      const children = node.props && node.props.children;
      (Array.isArray(children) ? children.flat(Infinity) : [children]).forEach(visit);
    }
    visit(form.renderCon());
    assert.equal(dropdowns.length, 4);
    assert.equal(dropdowns[0].data[0].text, 'Professional services (advertising, consulting, etc.)');
    dropdowns[0].onChange('1'); assert.equal(changed.company.industry, '专业服务业（广告，咨询等）');
    dropdowns[1].onChange(1); assert.equal(changed.company.scaleId, 1); assert.equal(changed.company.scale, '20人以下');
    dropdowns[2].onChange(0); assert.equal(changed.company.jobType, '总裁/总经理/CEO');
    dropdowns[3].onChange(0); assert.equal(changed.company.departmentType, '总经办');
  } finally { delete global.md; }
});
