// Keep the newest invocation for each form/action; suppress repeated input and
// recursive field events caused by applying the same returned values.
const owners = new WeakMap();
const getOwner = owner => {
  if (!owners.has(owner)) owners.set(owner, { actions: new Map(), listeners: new Set(), disposed: false });
  return owners.get(owner);
};

export const getPbcActionState = owner => {
  const actions = owners.has(owner) ? [...owners.get(owner).actions.values()] : [];
  return { pending: actions.some(action => action.pending), failed: actions.some(action => action.failed) };
};
const notify = owner => getOwner(owner).listeners.forEach(listener => listener(getPbcActionState(owner)));

export const subscribePbcActions = (owner, listener) => {
  const state = getOwner(owner);
  state.disposed = false;
  state.listeners.add(listener);
  listener(getPbcActionState(owner));
  return () => state.listeners.delete(listener);
};

export const disposePbcActions = owner => {
  const state = getOwner(owner);
  state.disposed = true;
  state.actions.clear();
  state.listeners.clear();
};

export const runPbcAction = async (owner, key, signature, request, apply) => {
  const { actions, disposed } = getOwner(owner);
  if (disposed) return;
  const previous = actions.get(key);
  if (previous && previous.signature === signature && !previous.failed) return;
  const invocation = { signature, request, apply, pending: true, failed: false };
  actions.set(key, invocation);
  notify(owner);
  try {
    const result = await request();
    if (actions.get(key) === invocation) {
      if (result !== undefined) await apply(result);
      else invocation.failed = true;
    }
  } catch (error) {
    if (actions.get(key) === invocation) invocation.failed = true;
    throw error;
  } finally {
    if (actions.get(key) === invocation) {
      invocation.pending = false;
      notify(owner);
    }
  }
};

export const retryPbcActions = owner => Promise.allSettled(
  [...getOwner(owner).actions.entries()]
    .filter(([, action]) => action.failed)
    .map(([key, action]) => runPbcAction(owner, key, action.signature, action.request, action.apply)),
);
