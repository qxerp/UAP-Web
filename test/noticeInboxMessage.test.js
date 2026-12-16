const assert = require('assert');
const Module = require('module');
const path = require('path');
const React = require('react');
const ReactDOMServer = require('react-dom/server');

process.env.NODE_PATH = [path.resolve(__dirname, '..'), path.resolve(__dirname, '../src')].join(path.delimiter);
require('module').Module._initPaths();
require('babel-register')({
  babelrc: false,
  presets: [['env', { modules: 'commonjs' }], 'stage-2', 'react'],
});

global._l = text => text;
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === './wrappedComp' && parent && parent.filename.endsWith('/Inbox/components/inboxMessage.jsx')) {
    const component = name => () => React.createElement('span', null, name);
    return {
      SystemMessage: component('system-message'),
      PostReply: component('post-reply'),
      PostMention: component('post-mention'),
      CommonTopic: component('common-topic'),
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const InboxMessage = require('../src/pages/chat/components/Inbox/components/inboxMessage').default;
const html = ReactDOMServer.renderToStaticMarkup(React.createElement(InboxMessage, { inboxItem: { inboxType: '40' } }));
assert(html.includes('system-message'), `worksheet row event should use system message renderer, got ${html}`);

console.log('notice inbox message regression passed');
