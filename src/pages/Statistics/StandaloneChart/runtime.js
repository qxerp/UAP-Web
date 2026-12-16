let ready;
export function loadChartRuntime() {
  // Avoid unmounting a cold chart before its own asynchronous library import
  // completes when an iframe is resized or a pending request is superseded.
  if (!ready) ready = import('@antv/g2plot').catch(error => { ready = null; throw error; });
  return ready;
}
