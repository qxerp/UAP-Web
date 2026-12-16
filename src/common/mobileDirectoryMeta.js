// Only overlap a request the current top-level iCode directory is already opening.
export function primeDirectoryMeta(win, api, getSession, start) {
  const { location, navigator } = win;
  if (!/\bMyApp\/[\d.]+/.test(navigator.userAgent) || win.top !== win || !api ||
      location.search || location.hash || win.access_token || win.publicAppAuthorization ||
      !/^(?:\/nocode)?\/mobile\/app\/[A-Za-z0-9_-]+\/?$/.test(location.pathname)) return;
  if (new URL(api, location.href).origin !== location.origin) return;
  const token = getSession(), href = location.href;
  if (!token || token === 'null') return;
  let pending = start();
  return () => {
    const request = pending;
    pending = undefined;
    if (href === win.location.href && !win.access_token && !win.publicAppAuthorization && token === getSession()) return request;
  };
}
