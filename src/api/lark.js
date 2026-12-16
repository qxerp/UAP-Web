// Lark integration uses organization-scoped, administrator-authorized endpoints.
const scope = args => {
  const projectId = Number(args.projectId);
  if (!Number.isSafeInteger(projectId) || projectId <= 0) throw new Error('Invalid organization ID');
  return { ...args, projectId };
};
export default {
  getDeliveryHistory: args => $.api('lark', 'getDeliveryHistory', scope(args)),
  getConfig: args => $.api('lark', 'getConfig', scope(args)),
  saveConfig: args => $.api('lark', 'saveConfig', scope(args)),
  bindAccount: args => $.api('lark', 'bindAccount', scope(args)),
  sync: args => $.api('lark', 'sync', scope(args)),
  getSyncHistory: args => $.api('lark', 'getSyncHistory', scope(args)),
  testNotification: args => $.api('lark', 'testNotification', scope(args)),
};
