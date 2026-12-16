// Embedded detail views use the actual container, not the 1600px dialog cap.
export function detailSidebarWidth(width, savedWidth) {
  const saved = Number(savedWidth);
  const preferred = Number.isFinite(saved) && saved >= 320 ? saved : 360;
  return Math.min(Math.max(320, preferred), 480, Math.max(0, width - 450));
}
