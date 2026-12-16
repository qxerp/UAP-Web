const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const parser = require('@babel/parser');

const languages = ['en', 'ja', 'zh-Hant', 'vi', 'ms', 'ko'];
const catalogs = Object.fromEntries(languages.map(language => {
  const context = {};
  vm.runInNewContext(fs.readFileSync(`locale/${language}/mdTranslation.js`, 'utf8'), context);
  return [language, context.translations];
}));
const sourceFiles = [];
function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) collect(filename);
    else if (/\.(?:[jt]sx?|html)$/.test(filename)) sourceFiles.push(filename);
  }
}
collect('src');

const keys = new Map();
const raw = [];
const errors = [];
const dynamicKeys = [];
const chinese = /[\u3400-\u9fff]/;
function addKey(key, file, line) {
  if (!key) return;
  const entry = keys.get(key) || { key, locations: [] };
  entry.locations.push({ file, line });
  keys.set(key, entry);
}
function rawLabel(file, line, key, kind) {
  raw.push({ file, line, key: key.trim(), kind });
}
for (const file of sourceFiles) {
  const source = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.html')) {
    for (const match of source.matchAll(/_l\(\s*('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")/g)) {
      addKey(vm.runInNewContext(match[1].replace(/\r?\n\s*/g, ' ')), file, source.slice(0, match.index).split('\n').length);
    }
    for (const match of source.matchAll(/data-i18n="([^"]+)"/g)) {
      addKey(match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'), file, source.slice(0, match.index).split('\n').length);
    }
    const visible = source.replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<([a-z][a-z0-9]*)\b[^>]*\bdata-i18n="[^"]*"[^>]*>[^<]*<\/\1>/gi, '')
      .replace(/{{[\s\S]*?}}/g, '').replace(/<%[\s\S]*?%>/g, '');
    for (const match of visible.matchAll(/>([^<>]+)</g)) {
      if (chinese.test(match[1])) rawLabel(file, 0, match[1], 'html-text');
    }
    continue;
  }
  let ast;
  try {
    ast = parser.parse(source, {
      sourceType: 'unambiguous',
      plugins: ['jsx', 'typescript', 'decorators-legacy', 'classProperties', 'dynamicImport', 'exportDefaultFrom'],
    });
  } catch (error) {
    errors.push({ file, error: error.message });
    continue;
  }
  function visit(node, parent) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'CallExpression' && node.callee?.name === '_l') {
      const argument = node.arguments[0];
      if (argument?.type === 'StringLiteral') addKey(argument.value, file, argument.loc.start.line);
      else if (argument?.type === 'TemplateLiteral' && !argument.expressions.length) {
        addKey(argument.quasis[0].value.cooked, file, argument.loc.start.line);
      } else if (argument?.type === 'TemplateLiteral' && argument.quasis.some(part => chinese.test(part.value.cooked))) {
        dynamicKeys.push({ file, line: argument.loc.start.line });
      }
    }
    if (node.type === 'JSXText' && chinese.test(node.value)) rawLabel(file, node.loc.start.line, node.value, 'jsx');
    if (node.type === 'StringLiteral' && chinese.test(node.value) && parent?.type === 'JSXAttribute' &&
      ['title', 'placeholder', 'text', 'aria-label', 'label', 'alt', 'data-tip'].includes(parent.name?.name)) {
      rawLabel(file, node.loc.start.line, node.value, 'attribute');
    }
    for (const [key, value] of Object.entries(node)) {
      if (['loc', 'comments', 'tokens'].includes(key)) continue;
      if (Array.isArray(value)) value.forEach(child => visit(child, node));
      else if (value && typeof value === 'object') visit(value, node);
    }
  }
  visit(ast);
}
const missing = [...keys.values()].map(entry => ({
  ...entry,
  languages: languages.filter(language => !catalogs[language][entry.key]),
})).filter(entry => entry.languages.length);
const report = { files: sourceFiles.length, keys: keys.size, errors, missing, raw, dynamicKeys };
if (require.main === module) {
  const output = process.argv.find(argument => argument.startsWith('--output='));
  if (output) fs.writeFileSync(output.slice('--output='.length), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({
    files: sourceFiles.length, keys: keys.size, parseErrors: errors.length, missing: missing.length,
    raw: raw.length, dynamicKeys: dynamicKeys.length,
    perLanguage: Object.fromEntries(languages.map(language => [language, missing.filter(entry => entry.languages.includes(language)).length])),
  }, null, 2));
  if (process.argv.includes('--check') && (errors.length || missing.length || raw.length || dynamicKeys.length)) process.exitCode = 1;
}
module.exports = report;
