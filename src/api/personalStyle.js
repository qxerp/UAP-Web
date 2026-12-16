const DEFAULT_STATUS_OPTIONS = [
  {
    statusId: 'a0000000000000000000000000000030',
    icon: '🏖',
    remark: '请假',
    durationOption: 200,
  },
  {
    statusId: 'a0000000000000000000000000000050',
    icon: '😷',
    remark: '生病',
    durationOption: 100,
  },
  {
    statusId: 'a0000000000000000000000000000059',
    icon: '📅',
    remark: '会议中',
    durationOption: 10,
  },
  {
    statusId: 'a0000000000000000000000000000070',
    icon: '🚶',
    remark: '外出',
    durationOption: 10,
  },
];

const DURATION_MINUTES = {
  5: 30,
  10: 60,
  20: 120,
  30: 240,
};

const callMdyAPI = (...args) => {
  if (typeof window !== 'undefined' && typeof window.mdyAPI === 'function') {
    return window.mdyAPI(...args);
  }

  if (typeof mdyAPI === 'function') {
    try {
      return mdyAPI(...args);
    } catch (e) {
      return Promise.reject(e);
    }
  }

  return null;
};

const clone = data => JSON.parse(JSON.stringify(data));

const getCurrentAccountId = () => {
  if (typeof window === 'undefined') {
    return 'current';
  }

  const account = window.md && window.md.global && window.md.global.Account;
  return (account && account.accountId) || 'current';
};

const getStorageKey = () => `qxerp:personalStatus:${getCurrentAccountId()}`;

const formatDate = date => {
  const pad = value => String(value).padStart(2, '0');

  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('-') + ' ' + [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join(':');
};

const getEndTime = (durationOption, beginDate) => {
  const beginTime = beginDate || new Date();
  const duration = Number(durationOption);

  if (DURATION_MINUTES[duration]) {
    return new Date(beginTime.getTime() + DURATION_MINUTES[duration] * 60 * 1000);
  }

  if (duration === 100 || duration === 200) {
    const endTime = new Date(beginTime);
    endTime.setDate(endTime.getDate() + (duration === 200 ? 1 : 0));
    endTime.setHours(23, 59, 59, 0);
    return endTime;
  }

  return null;
};

const isExpired = status => {
  if (!status || !status.endTime) {
    return false;
  }

  return new Date(status.endTime.replace(/-/g, '/')).getTime() <= Date.now();
};

const normalizeStatus = status => {
  const beginDate = new Date();
  const endDate = getEndTime(status.durationOption, beginDate);

  return Object.assign({}, status, {
    beginTime: status.beginTime || formatDate(beginDate),
    endTime: status.endTime || (endDate ? formatDate(endDate) : ''),
  });
};

const getDefaultState = () => ({
  statusOptions: clone(DEFAULT_STATUS_OPTIONS),
  onStatusOption: null,
});

const writePersonalStatusState = state => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  window.localStorage.setItem(getStorageKey(), JSON.stringify(state));
};

const readPersonalStatusState = () => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return getDefaultState();
  }

  try {
    const storedState = JSON.parse(window.localStorage.getItem(getStorageKey()) || '{}');
    const customOptions = (storedState.statusOptions || []).filter(option =>
      !DEFAULT_STATUS_OPTIONS.some(defaultOption => defaultOption.statusId === option.statusId)
    );
    const state = Object.assign({}, getDefaultState(), storedState, {
      statusOptions: clone(DEFAULT_STATUS_OPTIONS).concat(customOptions),
    });

    if (isExpired(state.onStatusOption)) {
      state.onStatusOption = null;
      writePersonalStatusState(state);
    }

    return state;
  } catch (e) {
    return getDefaultState();
  }
};

const saveStatusOption = args => {
  const state = readPersonalStatusState();
  const statusId = args.statusId || `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const nextStatus = Object.assign({}, args, { statusId });
  const index = state.statusOptions.findIndex(status => status.statusId === statusId);

  if (index > -1) {
    state.statusOptions[index] = Object.assign({}, state.statusOptions[index], nextStatus);
  } else {
    state.statusOptions.push(nextStatus);
  }

  writePersonalStatusState(state);
  return { statusId };
};

const localPersonalStatusApi = {
  getAccountsPersonalStatus(args = {}) {
    const state = readPersonalStatusState();
    const accountId = getCurrentAccountId();
    const accountIds = args.accountIds || [];

    if (!state.onStatusOption || (accountIds.length && !accountIds.includes(accountId))) {
      return Promise.resolve([]);
    }

    return Promise.resolve([
      {
        accountId,
        onStatusOption: clone(state.onStatusOption),
      },
    ]);
  },
  getPersonalStatus() {
    return Promise.resolve(clone(readPersonalStatusState()));
  },
  setPersonalStatus(args = {}) {
    const state = readPersonalStatusState();
    const savedOption = state.statusOptions.find(status => status.statusId === args.statusId) || {};

    state.onStatusOption = normalizeStatus(Object.assign({}, savedOption, args));
    writePersonalStatusState(state);
    return Promise.resolve(true);
  },
  cancelPersonalStatus(args = {}) {
    const state = readPersonalStatusState();

    if (!args.statusId || (state.onStatusOption && state.onStatusOption.statusId === args.statusId)) {
      state.onStatusOption = null;
      writePersonalStatusState(state);
    }

    return Promise.resolve(true);
  },
  deletePersonalStatus(args = {}) {
    const state = readPersonalStatusState();
    const defaultStatusIds = DEFAULT_STATUS_OPTIONS.map(status => status.statusId);

    state.statusOptions = state.statusOptions.filter(status =>
      status.statusId !== args.statusId || defaultStatusIds.includes(status.statusId)
    );

    if (state.onStatusOption && state.onStatusOption.statusId === args.statusId) {
      state.onStatusOption = null;
    }

    writePersonalStatusState(state);
    return Promise.resolve(true);
  },
  addOrUpdateStatus(args = {}) {
    return Promise.resolve(saveStatusOption(args));
  },
};

const usePersonalStatusApi = (method, localMethod, args, options) => {
  const mdyRequest = callMdyAPI('PersonalStyle', method, args, options);

  if (mdyRequest) {
    return mdyRequest;
  }

  return localPersonalStatusApi[localMethod](args, options);
};

export default {
  getAccountsPersonalStatus: function (args, options = {}) {
    return usePersonalStatusApi('GetAccountsPersonalStatus', 'getAccountsPersonalStatus', args, options);
  },
  getPersonalStatus: function (args, options = {}) {
    return usePersonalStatusApi('GetPersonalStatus', 'getPersonalStatus', args, options);
  },
  setPersonalStatus: function (args, options = {}) {
    return usePersonalStatusApi('SetPersonalStatus', 'setPersonalStatus', args, options);
  },
  cancelPersonalStatus: function (args, options = {}) {
    return usePersonalStatusApi('CancelPersonalStatus', 'cancelPersonalStatus', args, options);
  },
  deletePersonalStatus: function (args, options = {}) {
    return usePersonalStatusApi('DeletePersonalStatus', 'deletePersonalStatus', args, options);
  },
  addOrUpdateStatus: function (args, options = {}) {
    return usePersonalStatusApi('AddOrUpdateStatus', 'addOrUpdateStatus', args, options);
  },
};
