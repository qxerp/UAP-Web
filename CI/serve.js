const http = require('http');
const net = require('net');
const path = require('path');
const open = require('open');
const boxen = require('boxen');
const handler = require('serve-handler');
const _ = require('lodash');
const fs = require('fs');
const proxy = require('proxy-middleware');
const gutil = require('gulp-util');
const utils = require('./utils');
const { isMCPProxyPath } = require('./mcpProxyPaths');
const { isFilePreviewProxyPath } = require('./filePreviewProxyPaths');
const { isChatWebSocketPath } = require('./chatWebSocketPaths');
const { adaptDeploymentHTML } = require('./deploymentAssetPaths');
const { apiServer } = require('./publishConfig');
const normalizeProxyTarget = target => (target && /^https?:\/\/.*/.test(target) ? target : 'http://localhost:8881');
var apiProxyMiddleware = proxy(normalizeProxyTarget(process.env.API_SERVER));
var workflowProxy = proxy(normalizeProxyTarget(process.env.WORKFLOW_API_SERVER || process.env.API_SERVER));
var filePreviewProxy = proxy(normalizeProxyTarget(process.env.FILE_PREVIEW_SERVER || 'http://localhost:8012'));
var tmpProxy = proxy('http://192.168.14.40:9522');

const statusData = {};

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function injectEntryScriptsIfNeeded(reqPath, html) {
  if (!/\/files\/.+\.html$/i.test(reqPath)) return html;

  const filename = reqPath.replace(/^\/files\//, '');
  // Static HTML (including error pages) has no webpack entry template.
  if (!fs.existsSync(path.join(utils.htmlTemplatesPath, filename))) return html;
  const entry = utils.getEntryFromHtml(filename);
  if (!entry) return html;

  const moduleName = utils.getEntryName(entry.src, filename);
  // A shared chunk alone cannot start the app. Wait for its entry before
  // repairing HTML generated while the development compiler was starting.
  if (!fs.existsSync(path.join(__dirname, '../build', `dist/pack/${moduleName}.dev.js`))) return html;
  const scriptFiles = ['css', 'modules_a', 'modules_b', 'core', 'common', 'vendors', 'globals', moduleName];
  if (scriptFiles.some(src => !fs.existsSync(path.join(__dirname, '../build', `dist/pack/${src}.dev.js`)))) return html;
  const expectedSources = scriptFiles.map(src => `/dist/pack/${src}.dev.js`);
  const managedNames = scriptFiles.map(escapeRegExp).join('|');
  const chunkSuffix = '(?:\\.dev\\.js|\\.[a-f0-9]+\\.entry\\.js)';
  const managedPattern = new RegExp(`<script\\b[^>]*src=["'](/dist/pack/(?:${managedNames})${chunkSuffix})["'][^>]*><\\/script>`, 'gi');
  const presentSources = [];
  let match;
  while ((match = managedPattern.exec(html))) presentSources.push(match[1]);
  if (JSON.stringify(presentSources) === JSON.stringify(expectedSources)) return html;

  const scriptsHtml = expectedSources.map(src => `<script src="${src}"></script>`).join('');
  const escapedOrigin = escapeRegExp(entry.origin);
  const replacePattern = new RegExp(`<script\\b[^>]*src=["'](?:${escapedOrigin}|/dist/pack/(?:${managedNames})${chunkSuffix})["'][^>]*><\\/script>`, 'gi');
  let inserted = false;
  const repaired = html.replace(replacePattern, () => {
    if (inserted) return '';
    inserted = true;
    return scriptsHtml;
  });
  if (inserted) return repaired;
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${scriptsHtml}</body>`);
  return `${html}${scriptsHtml}`;
}

function logObj(obj) {
  console.log(
    boxen(
      Object.keys(obj)
        .map(key => `${gutil.colors.yellow(key)}: ${gutil.colors.green(obj[key])}`)
        .join('\n'),
      { padding: { top: 1, bottom: 1, left: 2, right: 2 } },
    ),
  );
  console.log('\n');
}

function getLanIp() {
  var networkInterfaces = require('os').networkInterfaces();
  var matches = [];

  Object.keys(networkInterfaces).forEach(function (item) {
    networkInterfaces[item].forEach(function (address) {
      if (address.internal === false && address.family === 'IPv4') {
        matches.push(address.address);
      }
    });
  });

  return matches;
}

function checkPort(port) {
  return new Promise((resolve, reject) => {
    var server = net.createServer();
    server.once('error', function (err) {
      if (err.code === 'EADDRINUSE') {
        resolve(false);
      }
    });
    server.once('listening', function () {
      resolve(true);
      server.close();
    });
    server.listen(port);
  });
}

// 获取可用端口
function getConfiguredPort() {
  const cliPortIdx = process.argv.findIndex(item => item === '--port');
  const cliPort = cliPortIdx > -1 ? Number(process.argv[cliPortIdx + 1]) : NaN;
  if (Number.isInteger(cliPort) && cliPort > 0) {
    return cliPort;
  }
  const envPort = Number(process.env.FE_PORT);
  if (Number.isInteger(envPort) && envPort > 0) {
    return envPort;
  }
  return 30001;
}

async function getValuedPort(port) {
  port = port || 30001;
  const available = await checkPort(port);
  if (available) {
    return port;
  } else {
    return getValuedPort(port + 1);
  }
}

const middlewareList = [
  function (req, res, next) {
    // Normalize the browser's deployment prefix before choosing a proxy
    // or static-file handler. The browser keeps its original address.
    const prefix = (req.url.match(/^\/(nocode|x-nocode)(?=\/|\?|$)/) || [])[0] || '';
    req.url = req.url.slice(prefix.length) || '/';
    if (req.url[0] === '?') req.url = '/' + req.url;
    let rewrites = utils.parseNginxRewriteConf([
      path.join(__dirname, '../docker/rewrite.setting'),
      path.join(__dirname, '../docker/nocode.rewrite.setting'),
      path.join(__dirname, '../docker/portal.rewrite.setting'),
    ]);
    rewrites = rewrites.concat({
      match: '^/demo',
      redirect: '/index.html',
      ignoreCase: true,
    });
    if (req.url === '/') {
      res.writeHead(301, { Location: prefix + '/dashboard' });
      res.end();
    }
    // Keep MCP discovery, OAuth and transport on the frontend origin so
    // browser authorization reuses the existing QXERP login cookie.
    else if (isMCPProxyPath(req.url)) {
      apiProxyMiddleware(req, res, next);
    }
    // Word/Excel online preview is served by kkFileView. Without this route,
    // the SPA fallback renders the dashboard inside the print preview iframe.
    else if (isFilePreviewProxyPath(req.url)) {
      filePreviewProxy(req, res, next);
    }
    // Workflow APIs -> Go service by default; set WORKFLOW_API_SERVER to compare Java behavior.
    else if (req.url && req.url.startsWith('/workflow_api/')) {
      req.url = req.url.replace('/workflow_api/', '/wwwapi/workflow/');
      workflowProxy(req, res, next);
    } else if (req.url && req.url.startsWith('/api/workflow/')) {
      workflowProxy(req, res, next);
    } else if (req.url && req.url.startsWith('/wwwapi/workflow/')) {
      workflowProxy(req, res, next);
    }
    else if (req.url && req.url.startsWith('/wwwapi/')) {
      apiProxyMiddleware(req, res, next);
    }
    // All other APIs → Go service (port 8881)
    else if (req.url && req.url.startsWith('/api/v1/')) {
      apiProxyMiddleware(req, res, next);
    }
    else if (req.url && req.url.startsWith('/api/worksheet/')) {
      req.url = req.url.replace('/api/', '/wwwapi/');
      apiProxyMiddleware(req, res, next);
    } else if (req.url && req.url.startsWith('/api/inbox/')) {
      apiProxyMiddleware(req, res, next);
    } else if (req.url && req.url.startsWith('/api/')) {
      req.url = req.url.replace('/api/', '/wwwapi/');
      apiProxyMiddleware(req, res, next);
    // } else if (req.url && req.url.startsWith('/nocode/wwwapi/package/appFile/import')) { // 单独代理某一个接口
    //   console.log('req.url', req.url);
    //   // 代理接口请求到 api 服务器
    //   req.url = req.url.replace('/nocode/', '/');
    //   tmpProxy(req, res, next);
    } else if (req.url && req.url.startsWith('/nocode/') && req.url.includes('districtDataConfigFile')) {
      // 本地静态资源
      req.url = req.url.replace('/nocode/districtDataConfigFile/', '/files/staticfiles/districtDataConfigFile/');
      next();
    } else if (req.url && req.url.startsWith('/nocode/') && !req.url.includes('customIcon')) {
      // 代理接口请求到 api 服务器
      req.url = req.url.replace('/nocode/', '/');
      apiProxyMiddleware(req, res, next);
    } else if (req.url && req.url.startsWith('/nocode/') && req.url.includes('customIcon')) {
      // 本地静态资源
      req.url = req.url.replace('/nocode/file/pub/customIcon/', '/files/staticfiles/file/pub/customIcon/');
      next();
    }  else if (req.url && req.url.startsWith('/file/') && req.url.includes('customIcon')) {
      // 本地静态资源
      req.url = req.url.replace('/file/pub/customIcon/', '/files/staticfiles/file/pub/customIcon/');
      next();
    } else if (req.url && req.url.startsWith('/file/upload')) {
      apiProxyMiddleware(req, res, next);
    } else if (req.url && req.url.startsWith('/wwwapi/file/upload')) {
      apiProxyMiddleware(req, res, next);
    } else if (req.url && req.url.startsWith('/file/')) {
      req.url = req.url.replace(/\?imageView2\/.*$/, '');
      apiProxyMiddleware(req, res, next);
    } else if (req.url && req.url.toLowerCase().startsWith('/wwwapi/exportexcel/')) {
      apiProxyMiddleware(req, res, next);
    } else if (req.url && req.url.toLowerCase().startsWith('/wwwapi/import/')) {
      apiProxyMiddleware(req, res, next);
    }else if (req.url && req.url.startsWith('/wwwapi/package/')) {
      // 代理导出请求到 api 服务器
      apiProxyMiddleware(req, res, next);
    } else if (req.url && req.url.startsWith('/report_api/')) {
      // 代理接口请求到 图表 api 服务器
      req.url = req.url.replace('/report_api/', '/report/');
      apiProxyMiddleware(req, res, next);
    } else if (req.url && req.url.startsWith('/integration_api/')) {
      // 代理接口请求到 集成 api 服务器
      req.url = req.url.replace('/integration_api/', '/wwwapi/integration/');
      apiProxyMiddleware(req, res, next);
    } else if (req.url && req.url.startsWith('/data_pipeline_api/')) {
      // 代理接口请求到 数据库集成 api 服务器
      req.url = req.url.replace('/data_pipeline_api/', '/datapipeline/');
      apiProxyMiddleware(req, res, next);
    } else if (req.url && (req.url.startsWith('/dist/') || req.url.startsWith('/pdf/'))) {
      // 访问静态文件
      next();
    } else if (req.url && req.url.startsWith('/__')) {
      // 访问静态文件
      const url = new URL(`http://md.md${req.url}`);
      const filePath = path.join(
        __dirname,
        url.pathname[3] === '/' ? '../' : '../CI/devServe',
        url.pathname.slice(3) + (/\./.test(url.pathname) ? '' : '.html'),
      );
      const rs = fs.createReadStream(filePath);
      rs.on('error', () => {
        console.log('can not find ' + url.pathname + ' ' + filePath);
        res.statusCode = 404;
        res.end('404');
      });
      rs.pipe(res);
    } else if (req.url && req.url === '/_branch') {
      res.end(require('child_process').execSync(`git branch | grep ^\*`).toString().trim());
    } else if (_.findIndex(rewrites, rule => new RegExp(rule.match, rule.ignoreCase ? 'i' : '').test(req.url)) > -1) {
      // 根据配置的 nginx rewrite 重定向请求
      const matchedIndex = _.findIndex(rewrites, rule =>
        new RegExp(rule.match, rule.ignoreCase ? 'i' : '').test(req.url),
      );
      const match = rewrites[matchedIndex].match;
      const redirect = rewrites[matchedIndex].redirect;
      const ignoreCase = rewrites[matchedIndex].ignoreCase;
      if (redirect.indexOf('$') > 0) {
        req.url = req.url.replace(new RegExp(match, ignoreCase ? 'ig' : ''), redirect);
      } else {
        req.url = redirect;
      }
      req.url = '/files' + req.url;
      next();
    } else if (
      req.method === 'GET' &&
      req.headers.accept &&
      req.headers.accept.includes('text/html') &&
      !path.extname(new URL(`http://md.md${req.url}`).pathname)
    ) {
      // React Router handles application routes in the browser. Falling back
      // here keeps direct visits and refreshes (for example /app/:ids) from
      // being treated as missing static files by the development server.
      req.url = '/index.html';
      next();
    } else {
      // 404
      res.statusCode = 404;
      res.end('404');
    }
  },
  function (req, res, next) {
    // 控制页面 TODO
    if (req.url === '/--dashboard') {
      res.end('dashboard-' + statusData.localUrl);
    } else {
      next();
    }
  },
  function (req, res, next) {
    // 跨域处理
    res.setHeader('Access-Control-Allow-Origin', '*');
    // 禁止缓存
    res.setHeader('Cache-Control', 'public,max-age=0');
    next();
  },
];

async function serve({ done = () => {}, needOpen = true } = {}) {
  var port = await getValuedPort(getConfiguredPort());
  var server = http.createServer(function (req, res) {
    const stack = middlewareList.slice(0);
    function exec(cb = () => {}) {
      if (stack.length) {
        const handle = stack.pop();
        handle(req, res, () => {
          exec(cb);
        });
      } else {
        cb();
      }
    }
    exec(() => {
      // 静态文件服务实现
      const url = new URL(`http://md.md${req.url}`);
      const pathname = url.pathname;
      if (/.[html|htm]$/.test(pathname)) {
        // 添加本地样式
        let text;
        try {
          text = fs.readFileSync(path.join(__dirname, '../build', pathname)).toString();
          if (!text.includes('qxerpAssetPath')) text = injectEntryScriptsIfNeeded(pathname, text);
          if (!/\/dist\/pack\/css\.dev\.js/.test(text)) {
            text = text.replace(
              /<script src="\/dist\/pack\/common\.dev\.js"><\/script>/i,
              '<script src="/dist/pack/common.dev.js"></script><script src="/dist/pack/css.dev.js"></script>',
            );
          }
          if (!text.includes('qxerpAssetPath')) text = adaptDeploymentHTML(text);
        } catch (err) {
          console.log('can not find ' + pathname, path.join(__dirname, '../build', pathname));
          res.statusCode = 404;
          text = '404';
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(text);
      } else {
        handler(req, res, {
          public: path.join(__dirname, '../build'),
        });
      }
    });
  });

  server.on('upgrade', (req, socket, head) => {
    req.url = req.url.replace(/^\/(nocode|x-nocode)(?=\/)/, '');
    if (!isChatWebSocketPath(req.url)) {
      socket.destroy();
      return;
    }
    const target = new URL(normalizeProxyTarget(process.env.API_SERVER));
    const upstream = net.connect(Number(target.port) || 80, target.hostname, () => {
      const headers = { ...req.headers, host: target.host };
      const headerLines = Object.keys(headers).map(key => `${key}: ${headers[key]}`).join('\r\n');
      upstream.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n${headerLines}\r\n\r\n`);
      if (head && head.length) upstream.write(head);
      socket.pipe(upstream).pipe(socket);
    });
    upstream.on('error', () => socket.destroy());
  });

  server.listen(port, err => {
    if (!err) {
      const lanIps = getLanIp();
      const localUrl = `http://localhost:${port}`;
      statusData.localUrl = localUrl;
      console.log('\n启动成功! 🎉 🎉 🎉\n');
      logObj({
        地址: localUrl,
        局域网地址: `http://${lanIps[0]}:${port}`,
        'api 服务器': apiServer,
      });
      if (needOpen) {
        open(localUrl + '/dashboard');
      }
      done();
    } else {
      console.log('\nstart failed ! 💣💀💣', err);
    }
  });
}
module.exports = serve;
// serve({ needOpen: false });

module.exports.injectEntryScriptsIfNeeded = injectEntryScriptsIfNeeded;
