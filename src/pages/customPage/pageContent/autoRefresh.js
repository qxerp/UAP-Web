// Cleanup stops polling on route changes, editing and unmount.
export function startPageAutoRefresh(seconds, refresh, timers = window) {
  const interval = Number(seconds);
  if (!Number.isFinite(interval) || interval <= 0) return undefined;
  const timer = timers.setInterval(refresh, interval * 1000);
  return () => timers.clearInterval(timer);
}
