export const DEFAULT_HELP_URL = 'https://www.qxerp.com/help.html';
const legacyHelpHosts = ['help.nocode.com', 'help.mingdao.com'];

export const isHelpHidden = (settings = {}) => ![false, 0, 'false', '0'].includes(settings && settings.hideHelpTip);

const isSafeUrl = value => {
  if (!/^https?:\/\//i.test(value) && !/^\/(?!\/)/.test(value)) return false;
  try {
    const url = new URL(value, 'https://relative-help.invalid');
    return ['http:', 'https:'].includes(url.protocol) && !value.startsWith('//');
  } catch (error) {
    return false;
  }
};

export const resolveHelpUrl = (href, configuredBase) => {
  const value = typeof href === 'string' ? href.trim() : '';
  if (!value || !isSafeUrl(value)) return '';
  const source = new URL(value, 'https://relative-help.invalid');
  const isDefaultHelp = source.hostname === 'www.qxerp.com' && source.pathname === '/help.html';
  if (!legacyHelpHosts.includes(source.hostname) && !isDefaultHelp) return value;
  if (configuredBase) {
    const base = String(configuredBase).trim();
    if (!isSafeUrl(base)) return '';
    // A standalone manual is a complete destination, not an article base path.
    if (isDefaultHelp || /\.html?$/i.test(new URL(base, 'https://relative-help.invalid').pathname)) return base;
    return `${base.replace(/\/+$/, '')}${source.pathname}${source.search}${source.hash}`;
  }
  return DEFAULT_HELP_URL;
};

export const applyHelpSettings = settings => {
  if (!settings || !Object.prototype.hasOwnProperty.call(settings, 'hideHelpTip')) return;
  md.global.SysSettings = { ...md.global.SysSettings, hideHelpTip: isHelpHidden(settings) };
  window.dispatchEvent(new window.Event('help-visibility-changed'));
};
