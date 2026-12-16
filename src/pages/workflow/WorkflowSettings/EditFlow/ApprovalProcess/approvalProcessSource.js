export function hydrateApprovalStartSource(processNode = {}, source = {}) {
  const { flowNodeMap = {}, startEventId } = processNode;
  const start = flowNodeMap[startEventId];
  if (!start || start.appName || !source.appName || !source.appId || start.appId !== source.appId) {
    return flowNodeMap;
  }
  return { ...flowNodeMap, [startEventId]: { ...start, appName: source.appName } };
}
