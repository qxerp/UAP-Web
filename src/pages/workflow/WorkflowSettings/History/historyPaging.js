export const isHistoryReadOnly = item => !!(item && (item.archived || item.readOnly || item.disabled));

export const getSelectableHistoryItems = (items, disabled = false) =>
  disabled ? [] : (items || []).filter(item => !isHistoryReadOnly(item) && item.status !== 2);

function mergeItems(current, incoming) {
  const result = (current || []).slice();
  (incoming || []).forEach(item => {
    const id = item.id || item.workItemId;
    const index = id ? result.findIndex(existing => (existing.id || existing.workItemId) === id) : -1;
    if (index < 0) result.push(item);
    else result[index] = Object.assign({}, result[index], item);
  });
  return result;
}

// Activity pages can repeat a work to carry more of its approval participants.
// Merge by execution/work identity, never by flowNode ID (loops reuse nodes).
export function mergeHistoryPage(current, page) {
  if ((current.id || current.instanceId) !== (page.id || page.instanceId)) {
    throw new Error('history page belongs to another instance');
  }
  const works = (current.works || []).slice();
  (page.works || []).forEach(work => {
    const id = work.workId || work.id;
    const index = id ? works.findIndex(existing => (existing.workId || existing.id) === id) : -1;
    if (index < 0) {
      works.push(work);
    } else {
      works[index] = Object.assign({}, works[index], work, {
        workItems: mergeItems(works[index].workItems, work.workItems),
      });
    }
  });
  return Object.assign({}, current, page, { works });
}

export const isImportedHistoryId = id => /^lfh-[0-9a-f]{64}$/.test(String(id || ''));

export const shouldUseImportedHistory = item =>
  !!(item && item.sourceKind === 'flowable-history' && isHistoryReadOnly(item));
