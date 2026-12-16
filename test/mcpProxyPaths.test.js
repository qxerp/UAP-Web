const assert = require('assert');

const { isMCPProxyPath } = require('../CI/mcpProxyPaths');

[
  '/mcp',
  '/mcp?client=workbuddy',
  '/oauth/register',
  '/oauth/authorize?response_type=code',
  '/oauth/token',
  '/oauth/revoke',
  '/api/mcp/personal-tokens',
  '/api/mcp/personal-tokens?projectId=1',
  '/api/mcp/personal-tokens/token-id',
  '/.well-known/oauth-protected-resource',
  '/.well-known/oauth-protected-resource/mcp',
  '/.well-known/oauth-authorization-server',
].forEach(url => assert.strictEqual(isMCPProxyPath(url), true, `${url} should be proxied`));

[
  '/',
  '/dashboard',
  '/oauth',
  '/oauth/callback',
  '/.well-known/assetlinks.json',
  '/files/oauth/authorize.html',
  '/api/mcp/personal-tokens-other',
].forEach(url => assert.strictEqual(isMCPProxyPath(url), false, `${url} should stay in the frontend`));

console.log('MCP proxy path regression passed');
