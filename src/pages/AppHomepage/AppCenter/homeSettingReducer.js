export const UPDATE_HOME_SETTING_OPTIMISTIC = 'UPDATE_HOME_SETTING_OPTIMISTIC';
export const UPDATE_HOME_SETTING_SUCCESS = 'UPDATE_HOME_SETTING_SUCCESS';
export const UPDATE_HOME_SETTING_FAILURE = 'UPDATE_HOME_SETTING_FAILURE';
export const REPLACE_HOME_SETTING_BASELINE = 'REPLACE_HOME_SETTING_BASELINE';

export const isDisplayAppEnabled = setting => !setting || setting.displayApp !== false;

export const normalizeHomeSetting = setting => {
  const homeSetting = { ...(setting || {}) };
  delete homeSetting.chartCollectScope;
  return homeSetting;
};

export const createHomeSettingSaveQueue = save => {
  const projectQueues = {};

  const getProjectQueue = projectId => {
    if (!projectQueues[projectId]) {
      projectQueues[projectId] = {
        confirmed: {},
        pending: [],
        running: false,
      };
    }
    return projectQueues[projectId];
  };

  const drain = projectId => {
    const queue = getProjectQueue(projectId);
    if (queue.running || !queue.pending.length) return;
    queue.running = true;
    const task = queue.pending.shift();
    const values = normalizeHomeSetting({ ...queue.confirmed, ...task.values });
    const request = save(projectId, values);
    let settled = false;
    const settle = success => {
      if (settled) return;
      settled = true;
      if (success) queue.confirmed = values;
      queue.running = false;
      (success ? task.onSuccess : task.onFailure)();
      drain(projectId);
    };
    request.then(data => settle(data === true || (data && typeof data === 'object')));
    if (request.fail) request.fail(() => settle(false));
  };

  return {
    syncConfirmed(projectId, confirmed) {
      const queue = getProjectQueue(projectId);
      if (!queue.running && !queue.pending.length) queue.confirmed = normalizeHomeSetting(confirmed);
    },
    enqueue(projectId, task) {
      const queue = getProjectQueue(projectId);
      queue.pending.push(task);
      drain(projectId);
    },
  };
};

const mergeHomeSetting = (state, values) => ({
  ...state,
  origin: {
    ...state.origin,
    homeSetting: normalizeHomeSetting({
      ...((state.origin && state.origin.homeSetting) || {}),
      ...values,
    }),
  },
});

const settleLatestFields = (state, values = {}, versions = {}) => {
  const currentVersions = state.homeSettingRequestVersions || {};
  const nextVersions = { ...currentVersions };
  const latestValues = {};

  Object.keys(values).forEach(key => {
    if (currentVersions[key] !== versions[key]) return;
    latestValues[key] = values[key];
    delete nextVersions[key];
  });

  return {
    ...mergeHomeSetting(state, latestValues),
    confirmedHomeSetting: normalizeHomeSetting({
      ...(state.confirmedHomeSetting || {}),
      ...latestValues,
    }),
    homeSettingRequestVersions: nextVersions,
  };
};

export const reduceHomeSettingRequest = (state, action) => {
  switch (action.type) {
    case REPLACE_HOME_SETTING_BASELINE: {
      const homeSetting = normalizeHomeSetting(action.value);
      return {
        ...state,
        origin: { ...state.origin, homeSetting },
        confirmedHomeSetting: homeSetting,
        homeSettingRequestVersions: {},
      };
    }
    case UPDATE_HOME_SETTING_OPTIMISTIC:
      return {
        ...mergeHomeSetting(state, action.values),
        confirmedHomeSetting: normalizeHomeSetting(state.confirmedHomeSetting),
        homeSettingRequestVersions: {
          ...(state.homeSettingRequestVersions || {}),
          ...action.versions,
        },
      };
    case UPDATE_HOME_SETTING_SUCCESS:
      return {
        ...settleLatestFields(state, action.values, action.versions),
        confirmedHomeSetting: normalizeHomeSetting({
          ...(state.confirmedHomeSetting || {}),
          ...action.values,
        }),
      };
    case UPDATE_HOME_SETTING_FAILURE:
      return {
        ...settleLatestFields(state, action.previousValues, action.versions),
        confirmedHomeSetting: normalizeHomeSetting(state.confirmedHomeSetting),
      };
    default:
      return state;
  }
};
