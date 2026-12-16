const oauthPaths = new Set(['/oauth/register', '/oauth/authorize', '/oauth/token', '/oauth/revoke']);
const metadataPaths = new Set([
  '/.well-known/oauth-protected-resource',
  '/.well-known/oauth-protected-resource/mcp',
  '/.well-known/oauth-authorization-server',
]);

function isMCPProxyPath(url = '') {
  const pathname = url.split('?', 1)[0];
  return (
    pathname === '/mcp' ||
    pathname === '/api/mcp/personal-tokens' ||
    pathname.startsWith('/api/mcp/personal-tokens/') ||
    oauthPaths.has(pathname) ||
    metadataPaths.has(pathname)
  );
}

module.exports = { isMCPProxyPath };
