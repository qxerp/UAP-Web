export function observeChartSize(element, onSize) {
  let frame = null;
  let active = true;
  let previous = '';
  const measure = () => {
    frame = null;
    if (!active) return;
    const bounds = element.getBoundingClientRect();
    const width = Math.floor(bounds.width);
    const height = Math.floor(bounds.height);
    const key = `${width}:${height}`;
    if (width <= 0 || height <= 0) { previous = ''; return; }
    if (previous !== key) { previous = key; onSize({ width, height }); }
  };
  const schedule = () => { if (active && frame === null) frame = window.requestAnimationFrame(measure); };
  const observer = window.ResizeObserver ? new window.ResizeObserver(schedule) : null;
  if (observer) observer.observe(element);
  window.addEventListener('resize', schedule);
  schedule();
  return () => {
    active = false;
    if (observer) observer.disconnect();
    if (frame !== null) window.cancelAnimationFrame(frame);
    window.removeEventListener('resize', schedule);
  };
}
