// The chunk can arrive before global metadata; only the authorized router evaluates the page.
export function getPage() {
  return require('mobile/App');
}
