const path = require('path');
const fs = require('fs');
const ejs = require('ejs');
const moment = require('moment');
const cheerio = require('cheerio');
const minify = require('html-minifier').minify;
const _ = require('lodash');
const { htmlTemplatesPath, getEntryName, getEntryFromHtml } = require('./utils');
const { apiServer, webpackPublicPath } = require('./publishConfig');
const { publicPathForEntry } = require('./publicPath');
const { adaptDeploymentHTML } = require('./deploymentAssetPaths');

const isProduction = process.env.NODE_ENV === 'production';

const buildPath = path.join(__dirname, '../build');
const htmlDestPath = path.join(__dirname, '../build/files');

function mkdir(dirPath) {
  dirPath = path.resolve(__dirname, dirPath);
  if (fs.existsSync(dirPath)) {
    return;
  } else {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function getPublicPath(type) {
  if (!isProduction) return webpackPublicPath;

  const path = _.isArray(webpackPublicPath)
    ? webpackPublicPath[_.random(0, webpackPublicPath.length - 1)]
    : webpackPublicPath;

  return publicPathForEntry(path, type);
}

function destHtml(filename, html, destination) {
  // In development the HTTP server still repairs incomplete webpack entry
  // lists before applying the prefix, so keep its saved HTML in raw form.
  if (isProduction) html = adaptDeploymentHTML(html);
  fs.writeFileSync(
    path.join(destination, filename),
    isProduction
      ? minify(html, {
          collapseWhitespace: true,
          minifyJS: { unused: 'keep_assign' },
        })
      : html,
  );
}

function generate({ destination = htmlDestPath } = {}) {
  mkdir(destination);
  fs.readdirSync(htmlTemplatesPath).forEach(filename => {
    let html = fs.readFileSync(path.join(htmlTemplatesPath, filename)).toString();
    const entry = getEntryFromHtml(filename);
    const apiMap = {
      main: isProduction ? apiServer : '/api/',
    };
    if (entry) {
      const moduleName = getEntryName(entry.src, filename);

      if (!isProduction) {
        apiMap.workflow = '/workflow_api';
        apiMap.report = '/report_api';
        apiMap.integration = '/integration_api';
        apiMap.datapipeline = '/data_pipeline_api';
      }
      html = ejs.compile(html)({
        apiServer: JSON.stringify(apiMap),
        releaseDate: moment().format('YYYY/MM/DD HH:mm:SS'),
        publicPath: getPublicPath(entry.type),
      });
      html = html.replace(
        '</head>',
        `<script>
          if (
            navigator.userAgent.toLowerCase().match(/(msie\\s|trident.*rv:)([\\w.]+)/) ||
            (navigator.userAgent.toLowerCase().match(/(chrome)\\/([\\w.]+)/) && parseInt(navigator.userAgent.toLowerCase().match(/(chrome)\\/([\\w.]+)/)[2]) < 50)
          ) {
            location.href = '/browserupgrade';
          }
          this.globalThis || (this.globalThis = this)
        </script>
        </head>`,
      );
      const $ = cheerio.load(html);
      let $entryScript = $('script')
        .filter((i, node) => $(node).attr('src') === entry.origin)
        .eq(0);

      if (!$entryScript[0]) {
        $entryScript = $('script')
          .filter((i, node) => /^webpack\[[^\]]+\]\?/.test($(node).attr('src') || ''))
          .eq(0);
      }

      if (!$entryScript[0]) {
        destHtml(filename, html, destination);
        return;
      }

      if (!isProduction) {
        const scripts = ['css', 'modules_a', 'modules_b', 'core', 'common', 'vendors', 'globals', moduleName]
          .filter(src => fs.existsSync(path.join(buildPath, `dist/pack/${src}.dev.js`)));
        // basic.css / iconfont live in the css entry. Without it the whole
        // app shell collapses (#container height 0) because .flexColumn/.flex
        // utilities never load.
        if (!scripts.includes('css')) {
          console.warn('[generate] css.dev.js missing under dist/pack; homepage layout will break');
        }
        const scriptsHtml = scripts
          .map(src => `<script src="${getPublicPath(entry.type) + src}.dev.js"></script>`)
          .join('');
        $entryScript.replaceWith(scriptsHtml);
        const output = $.html();
        const outputHasRuntime = /dist\/pack\/(css|modules_a|modules_b|core|common|vendors|globals)/.test(output);
        if (!outputHasRuntime) {
          const escapedOrigin = entry.origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          html = html.replace(
            new RegExp(`<script[^>]+src=["']${escapedOrigin}["'][^>]*><\\/script>`, 'i'),
            scriptsHtml,
          );
        } else {
          html = output;
        }
        if (scripts.includes('css') && !/dist\/pack\/css\.dev\.js/.test(html)) {
          html = html.replace(
            /<script src="[^"]*common\.dev\.js"><\/script>/i,
            m => `<script src="${getPublicPath(entry.type)}css.dev.js"></script>${m}`,
          );
        }
      } else {
        // 发布模式
        let manifestData;
        manifestData = JSON.parse(
          fs
            .readFileSync(path.join(buildPath, `dist/${entry.type === 'index' ? '' : `${entry.type}/`}manifest.json`))
            .toString(),
        );
        const baseEntry =
          entry.type !== 'index'
            ? ['vendors', 'globals']
            : ['modules_a', 'modules_b', 'core', 'common', 'vendors', 'globals'];
        const isWidgetContainer = moduleName.startsWith('widget-container');
        const scriptEntries = [...(!isWidgetContainer ? baseEntry : []), moduleName]
          .filter(key => !!manifestData[key] && manifestData[key].js);
        // Prefer css entry JS when present (style-loader / css-entry runtime).
        if (!isWidgetContainer && manifestData.css && manifestData.css.js) {
          scriptEntries.unshift('css');
        }
        $entryScript.replaceWith(
          scriptEntries
            .map(key => `<script src="${getPublicPath(entry.type) + manifestData[key].js}"></script>`)
            .join(''),
        );
        if (!isWidgetContainer) {
          $('head').append(
            ['css', ...baseEntry, moduleName]
              .filter(key => !!manifestData[key] && manifestData[key].css)
              .map(key => `<link rel="stylesheet" href="${getPublicPath(entry.type) + manifestData[key].css}" />`)
              .join(''),
          );
        }
        html = $.html();
      }
      destHtml(filename, html, destination);
    } else {
      html = ejs.compile(html)({
        apiServer: JSON.stringify(apiMap),
      });
      destHtml(filename, html, destination);
    }
  });
}
module.exports = generate;
