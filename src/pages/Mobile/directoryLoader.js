const loadCode = () => import(/* webpackChunkName: "mobile-app" */ './directoryModule');

export function warmDirectory(pathname, load = loadCode) {
  if (/^(?:\/nocode)?\/mobile\/app\/[A-Za-z0-9_-]+\/?$/.test(pathname)) {
    // A transient download failure must not prevent the router from retrying normally.
    load().catch(() => {});
  }
}

export const loadDirectory = () => loadCode().then(module => module.getPage());
