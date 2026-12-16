import { Base64 } from 'js-base64';

const OFFICE_PREVIEW_EXTS = ['doc', 'docx', 'dot', 'dotx', 'xls', 'xlsx', 'xlsm', 'ppt', 'pptx', 'pps', 'ppsx'];

export function isKkFileViewExt(ext) {
  const normalized = String(ext || '')
    .replace(/^\./, '')
    .toLowerCase();
  return OFFICE_PREVIEW_EXTS.indexOf(normalized) !== -1;
}

export function getFilePreviewSourceUrl(url, currentHostname) {
  const hostname = currentHostname || (typeof window !== 'undefined' && window.location && window.location.hostname) || '';
  if (!['localhost', '127.0.0.1'].includes(hostname)) {
    return url;
  }
  return String(url || '').replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)(:\d+)?\//i, '$1host.docker.internal$3/');
}

function withFullFileName(url, fileName, ext) {
  const pathPart = String(url || '').split('?')[0];
  if (/\.[a-z0-9]+$/i.test(pathPart)) {
    return url;
  }
  const cleanExt = String(ext || '').replace(/^\./, '');
  let fullName = fileName || '';
  if (cleanExt && fullName && !fullName.toLowerCase().endsWith('.' + cleanExt.toLowerCase())) {
    fullName = `${fullName}.${cleanExt}`;
  } else if (!fullName && cleanExt) {
    fullName = `file.${cleanExt}`;
  }
  if (!fullName) {
    return url;
  }
  return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'fullfilename=' + encodeURIComponent(fullName);
}

export function resolveAttachmentPreviewSource(attachment = {}) {
  const node = attachment.sourceNode || {};
  const origin = node.origin || attachment.origin || {};
  return (
    node.fileRealPath ||
    node.url ||
    origin.url ||
    attachment.viewUrl ||
    node.viewUrl ||
    node.downloadUrl ||
    node.path ||
    attachment.path ||
    ''
  );
}

export function buildKkFileViewUrl(sourceUrl, options = {}) {
  const {
    fileName = '',
    ext = '',
    filePreviewApi = '/preview/onlinePreview',
    origin = typeof location !== 'undefined' ? location.origin : '',
    hostname = typeof location !== 'undefined' ? location.hostname : '',
    encode = value => Base64.encode(value),
  } = options;
  let url = String(sourceUrl || '').trim();
  if (!url) {
    return '';
  }
  if (!/^https?:\/\//i.test(url)) {
    const base = String(origin || '').replace(/\/$/, '');
    url = `${base}${url.startsWith('/') ? url : `/${url}`}`;
  }
  url = getFilePreviewSourceUrl(url, hostname);
  url = withFullFileName(url, fileName, ext);
  return `${filePreviewApi}?url=${encodeURIComponent(encode(url))}`;
}
