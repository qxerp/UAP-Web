export const SEQUENCE_TIMEOUT = 2000;

const SEQUENCE = ['z', 'r', 'j'];
const EDITABLE_SELECTOR = [
  'input',
  'textarea',
  'select',
  '[contenteditable]:not([contenteditable="false"])',
  '.mdEditorContent',
  '.ck-editor__editable',
].join(',');

export const createSequenceState = () => ({ index: 0, startedAt: 0 });

export function isEditableTarget(target) {
  let current = target;
  while (current && current.nodeType === 1) {
    const matches = current.matches || current.webkitMatchesSelector;
    if (typeof matches === 'function' && matches.call(current, EDITABLE_SELECTOR)) return true;
    current = current.parentElement;
  }
  return Boolean(target && typeof target.closest === 'function' && target.closest(EDITABLE_SELECTOR));
}

export function advanceSequence(state, event, now = Date.now()) {
  const reset = createSequenceState();
  if (!event || event.ctrlKey || event.altKey || event.metaKey || isEditableTarget(event.target)) {
    return { state: reset, triggered: false };
  }

  const key = String(event.key || '').toLowerCase();
  const expired = state.index > 0 && now - state.startedAt > SEQUENCE_TIMEOUT;
  const current = expired ? reset : state;

  if (key === SEQUENCE[current.index]) {
    if (current.index === SEQUENCE.length - 1) {
      return { state: reset, triggered: true };
    }
    return {
      state: { index: current.index + 1, startedAt: current.index === 0 ? now : current.startedAt },
      triggered: false,
    };
  }

  return key === SEQUENCE[0]
    ? { state: { index: 1, startedAt: now }, triggered: false }
    : { state: reset, triggered: false };
}
