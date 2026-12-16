function deferredResolve(value) {
  const p = Promise.resolve(value);
  const wrap = promise => {
    promise.done = cb => wrap(promise.then(cb));
    promise.fail = cb => wrap(promise.catch(cb));
    promise.always = cb => wrap(promise.finally(cb));
    const origThen = promise.then.bind(promise);
    promise.then = (onFulfilled, onRejected) => wrap(origThen(onFulfilled, onRejected));
    const origCatch = promise.catch.bind(promise);
    promise.catch = onRejected => wrap(origCatch(onRejected));
    return promise;
  };
  return wrap(p);
}

const emptyResult = () => deferredResolve({ extensions: [] });

export default {
  manifest: emptyResult,
  list: emptyResult,
  syncMasterData: () => deferredResolve(false),
  getSuposConfig: () => deferredResolve({}),
  saveSuposConfig: () => deferredResolve(false),
  manageSuposBindings: () => deferredResolve({}),
};
