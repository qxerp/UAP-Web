const prefix = subPath => (subPath || '').replace(/\/$/, '');

export function buildChartEmbedUrl({ origin, subPath, appId, reportId, pageId }) {
  if (!appId || !reportId) return '';
  const base = `${origin}${prefix(subPath)}/embed/chart/${encodeURIComponent(appId)}/${encodeURIComponent(reportId)}`;
  return pageId ? `${base}?pageId=${encodeURIComponent(pageId)}` : base;
}

export function publicChartUrl(path, origin, subPath) {
  if (!/^\/public\/chart\/[A-Za-z0-9_-]+$/.test(path || '')) throw new Error('Invalid chart share URL');
  return `${origin}${prefix(subPath)}${path}`;
}

export function buildChartIframeCode(url, { height = 480 } = {}) {
  const escaped = String(url).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const size = Number.isFinite(height) && height > 0 ? Math.round(height) : 480;
  return `<iframe src="${escaped}" width="100%" height="${size}" style="border:0;display:block" title="${_l('统计图表').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}" referrerpolicy="no-referrer" loading="lazy"></iframe>`;
}

export function parseChartIdentity(url) {
  const internal = url.pathname.match(/\/embed\/chart\/([^/]+)\/([^/]+)\/?$/);
  if (internal) return { appId: decodeURIComponent(internal[1]), reportId: decodeURIComponent(internal[2]), pageId: url.searchParams.get('pageId') || '' };
  const shared = url.pathname.match(/\/public\/chart\/([A-Za-z0-9_-]+)\/?$/);
  return shared ? { shareId: shared[1] } : {};
}
