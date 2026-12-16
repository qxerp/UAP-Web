const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const home = 'https://nocode.qxerp.com/auth/workwx?p=6736745982345248&url=%2Fapp%2F6736934513623072';

test('existing WeCom publishing page displays the application home and domain', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/pages/Admin/integration/platformIntegration/ding/dingSyncCourse/dingSyncCourse.jsx'), 'utf8');
  const method = source.slice(source.indexOf('  getAppInfo ='), source.indexOf('  getDetail ='));
  const Page = vm.runInNewContext('(class {' + method + '})', {
    Ajax: { getWorkWXSsoUrlInfo: async args => {
      assert.equal(args.projectId, '6736745982345248');
      assert.equal(args.apkId, '6736934513623072');
      return { item1: 'nocode.qxerp.com', item2: home, item3: 'agent', item4: '', item6: 'https://nocode.qxerp.com/auth/workwx' };
    } },
  });
  const page = new Page();
  page.state = {};
  page.setState = value => Object.assign(page.state, value);
  page.getDetail = appID => assert.equal(appID, '6736934513623072');
  page.getAppInfo(true, '6736745982345248', '6736934513623072');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(page.state.homeUrlN, home);
  assert.equal(page.state.domainName, 'nocode.qxerp.com');
});

test('existing WeCom entry retains the application through authorization and logged-in entry', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/pages/authWorkwx/index.js'), 'utf8')
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\s*/gm, '');
  for (const loggedIn of [true, false]) {
    const location = { origin: 'https://nocode.qxerp.com', host: 'nocode.qxerp.com', href: home };
    const query = Object.fromEntries(new URL(home).searchParams);
    vm.runInNewContext(source, {
      location, getRequest: () => query, checkLogin: () => loggedIn,
      browserIsMobile: () => false, formatOtherParam: () => '', addOtherParam: value => value,
      login: () => assert.fail('unexpected fallback'), __api_server__: { main: '/wwwapi/' },
      ajax: { post: options => {
        assert.equal(options.data.projectId, '6736745982345248');
        options.succees({ data: { corpId: 'corp', agentId: 'agent', state: 'state' } });
      } },
    });
    if (loggedIn) {
      assert.equal(location.href, '/app/6736934513623072');
    } else {
      const oauth = new URL(location.href);
      const callback = new URL(oauth.searchParams.get('redirect_uri'));
      assert.equal(callback.searchParams.get('url'), '/app/6736934513623072');
    }
  }
});


test('existing WeCom callback posts code/state and installs the native session before opening the application', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/pages/authWorkwx/index.js'), 'utf8')
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\s*/gm, '');
  const location = { origin: 'https://nocode.qxerp.com', href: home };
  let installed = '';
  vm.runInNewContext(source, {
    location, getRequest: () => ({ code: 'verified-code', state: 'verified-state', url: '/app/6736934513623072' }),
    checkLogin: () => false, browserIsMobile: () => false,
    __api_server__: { main: '/wwwapi/' }, preall() {}, setPssId: value => { installed = value; },
    login: () => assert.fail('unexpected login fallback'),
    ajax: { post: options => {
      assert.equal(options.url, '/wwwapi/Login/WorkWeiXinAppLoginByApp');
      assert.equal(options.data.code, 'verified-code');
      assert.equal(options.data.state, 'verified-state');
      options.succees({ data: { accountResult: 1, sessionId: 'native-session' } });
    } },
  });
  assert.equal(installed, 'native-session');
  assert.equal(location.href, '/app/6736934513623072');
});
