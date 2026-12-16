// Viewing a record or administering its workflow does not grant approval rights.
export const getWorksheetWorkflowActions = (data = {}, accountId) => {
  const item = data.workItem;
  const owner = item && (item.accountId || data.accountId);
  return {
    canHandle: !!(
      accountId && item && String(owner) === String(accountId) &&
      item.status === 'pending' && item.assigned === true && !item.hidden && !data.completed
    ),
    canManage: data.canManageCurrentWork === true && !data.completed,
  };
};
