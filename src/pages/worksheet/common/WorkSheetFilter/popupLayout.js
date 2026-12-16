// #rightSidebar uses z-index: 100; filter popups must stack above it.
export const FILTER_POPUP_Z_INDEX = 110;
export const RIGHT_SIDEBAR_WIDTH = 52;

export function hasRightSidebar() {
  if (typeof document === 'undefined') {
    return false;
  }
  const wrapper = document.getElementById('wrapper');
  return !!(wrapper && wrapper.classList.contains('hasRightSidebar'));
}

/** Align filter popup under the trigger; keep clear of the fixed right sidebar. */
export function getFilterPopupAlign(baseOffsetX = 162) {
  const offsetX = hasRightSidebar() ? Math.max(0, baseOffsetX - RIGHT_SIDEBAR_WIDTH) : baseOffsetX;
  return {
    points: ['tr', 'br'],
    offset: [offsetX, 6],
    overflow: {
      adjustX: true,
      adjustY: true,
    },
  };
}
