const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Run the real SSO entry/callback modules with a fake DingTalk transport.
// Authentication itself is external; this checks the application target survives it.
function runSSO(file, url, loggedIn, mobile) {
  const parsed = new URL(url);
  const location = { origin: parsed.origin, host: parsed.host, href: url };
  const requests = [];
  const window = { location, nativeAlert: message => assert.fail(message) };
  const context = {
    location, window, localStorage: { getItem: () => null },
    __api_server__: { main: '/wwwapi/' }, _l: value => value,
    getRequest: () => Object.fromEntries(parsed.searchParams),
    browserIsMobile: () => mobile, checkLogin: () => loggedIn,
    formatOtherParam: () => '', addOtherParam: ret => ret,
    replenishRet: ret => ret, login: () => assert.fail('unexpected login failure'),
    preall() {}, setPssId() {},
    dd: { ready: callback => callback(), error() {}, runtime: { permission: {
      requestAuthCode: options => {
        assert.equal(options.corpId, 'test-corp');
        options.onSuccess({ code: 'test-code' });
      },
    } } },
    ajax: { post: options => {
      requests.push({ url: options.url, data: options.data });
      options.succees(options.url.endsWith('GetDingDingCorpInfo')
        ? { data: { corpId: 'test-corp', state: 'test-state', clientWorkingPattern: 0 } }
        : { data: { accountResult: 1, sessionId: 'test-session' } });
    } },
  };
  const source = fs.readFileSync(path.join(__dirname, '../src/pages/sso', file), 'utf8')
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\s*/gm, '');
  vm.runInNewContext(source, context, { filename: file });
  return { target: typeof window.location === 'string' ? window.location : location.href, requests };
}

for (const scenario of [
  { name: 'desktop', mobile: false, slide: false, target: '/app/5352502144680000' },
  { name: 'mobile', mobile: true, slide: false, target: '/mobile/app/5352502144680000#hideTabBar' },
  { name: 'PC slide', mobile: false, slide: true, target: '/mobile/app/5352502144680000#hideTabBar' },
]) {
  test(`DingTalk app publishing preserves target through ${scenario.name} SSO`, () => {
    const entry = `https://nocode.qxerp.com/sso/sso?p=11111111111&i=5352502144680000${scenario.slide ? '&pc_slide=true' : ''}`;
    assert.equal(runSSO('index.js', entry, true, scenario.mobile).target, scenario.target);
    const first = runSSO('index.js', entry, false, scenario.mobile);
    assert.equal(first.requests[0].data.projectId, '11111111111');
    const callback = new URL(first.target, 'https://nocode.qxerp.com');
    assert.equal(callback.pathname, '/sso/dingding');
    assert.equal(callback.searchParams.get('i'), '5352502144680000');
    assert.equal(callback.searchParams.get('code'), 'test-code');
    const last = runSSO('dingding/index.js', callback.href, false, scenario.mobile);
    assert.equal(last.requests[0].data.apkId, '5352502144680000');
    assert.equal(last.target, scenario.target);
  });
}

test('published SSO entry exists in the deployed rewrite configuration', () => {
 const rewrite = fs.readFileSync(path.join(__dirname, '../docker/nocode.rewrite.setting'), 'utf8');
 assert.match(rewrite, /\^\/nocode\/sso\/sso\s+\/sso-sso\.html/);
});
