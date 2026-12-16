/** Wrap jQuery Deferred to native Promise for .catch() compatibility */
function wrapApi(...args) {
  return new Promise((resolve, reject) => {
    $.api(...args).then(resolve, reject);
  });
}

/** Get auth headers like $.api does (for raw fetch calls) */
function getBuilderLanguage() {
  const globalConfig = (window.md && window.md.global) || {};
  const cookie = document.cookie.match(/(?:^|;\s*)i18n_langtag=([^;]*)/);
  let selected = '';
  try {
    selected = cookie ? decodeURIComponent(cookie[1]) : '';
  } catch (e) {
    selected = '';
  }
  const language = selected || (globalConfig.Config && globalConfig.Config.DefaultLang) ||
    (globalConfig.Account && (globalConfig.Account.language || globalConfig.Account.lang)) || 'zh-Hans';
  return /^[a-zA-Z]{2,8}(?:[-_][a-zA-Z0-9]{1,8})*$/.test(language) ? language.replace(/_/g, '-') : 'zh-Hans';
}

function getAuthHeaders(projectId) {
  const pssId = (() => {
    const cookieMatch = document.cookie.match(/(^| )x_pss_id=([^;]*)(;|$)/);
    if (cookieMatch) return decodeURIComponent(cookieMatch[2]);
    return window.localStorage.getItem('x_pss_id') || '';
  })();
  return {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    'Accept-Language': getBuilderLanguage(),
    Authorization: pssId ? `${pssId}` : '',
    AccountId: (window.md && window.md.global && window.md.global.Account && window.md.global.Account.accountId) || '',
    ...(projectId ? { 'X-Project-Id': String(projectId) } : {}),
  };
}

function getBuilderUrl(path) {
  const serverPath = (window.__api_server__ && window.__api_server__.main) || '/wwwapi/';
  return `${serverPath.replace(/\/$/, '')}/Mingo/Builder/${String(path || '').replace(/^\//, '')}`;
}

function builderRequest({ method = 'GET', path, body, headers = {}, signal, projectId }) {
  return fetch(getBuilderUrl(path), {
    method,
    headers: { ...getAuthHeaders(projectId), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'include',
    signal,
  }).then(async response => {
    try {
      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      const timeout = [408, 504, 524].includes(response.status);
      const failure = new Error(timeout
        ? `AI Builder request timed out (HTTP ${response.status})`
        : `Invalid AI Builder response (HTTP ${response.status})`);
      failure.status = response.status;
      failure.code = timeout ? 'BUILDER_GATEWAY_TIMEOUT' : 'BUILDER_INVALID_RESPONSE';
      throw failure;
    }
  });
}

function parseBuilderEventFrame(frame) {
  let eventType = 'message';
  let eventId = '';
  const data = [];
  frame.split('\n').forEach(rawLine => {
    const line = rawLine.replace(/\r$/, '');
    if (line.startsWith('event:')) eventType = line.slice(6).trim();
    else if (line.startsWith('id:')) eventId = line.slice(3).trim();
    else if (line.startsWith('data:')) data.push(line.slice(5).trimStart());
  });
  return { eventType, eventId, data: data.join('\n') };
}

function builderEvents({ sessionId, lastEventId = '', onEvent, onError, onClose, projectId }) {
  const controller = new AbortController();
  const headers = { ...getAuthHeaders(projectId), Accept: 'text/event-stream' };
  if (lastEventId) headers['Last-Event-ID'] = lastEventId;
  let finished = false;
  let activeReader = null;
  let readerCancelled = false;

  const finish = details => {
    if (finished) return;
    finished = true;
    if (onClose) onClose(details);
  };
  const fail = error => {
    if (error && error.name === 'AbortError') return;
    if (onError) onError(error);
  };
  const cancelReader = () => {
    if (readerCancelled || !activeReader || !activeReader.cancel) return Promise.resolve();
    readerCancelled = true;
    return Promise.resolve(activeReader.cancel());
  };

  fetch(getBuilderUrl(`Sessions/${encodeURIComponent(sessionId)}/Events`), {
    method: 'GET',
    headers,
    credentials: 'include',
    signal: controller.signal,
  })
    .then(async response => {
      if (!response.ok || !response.body) {
        let envelope;
        try {
          envelope = await response.json();
        } catch (error) {
          envelope = null;
        }
        const requestError = new Error((envelope && envelope.msg) || `HTTP ${response.status}`);
        requestError.code = envelope && envelope.code;
        requestError.data = envelope && envelope.data;
        requestError.status = response.status;
        fail(requestError);
        finish({ terminal: false });
        return;
      }

      const reader = response.body.getReader();
      activeReader = reader;
      const decoder = new TextDecoder();
      let buffer = '';
      const pump = () =>
        reader.read().then(async ({ value, done }) => {
          if (done) {
            finish({ terminal: false });
            return;
          }
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
          const frames = buffer.split('\n\n');
          buffer = frames.pop();
          for (const rawFrame of frames) {
            const frame = parseBuilderEventFrame(rawFrame);
            if (frame.data) {
              if (frame.eventType === 'close') {
                await cancelReader();
                finish({ terminal: true });
                controller.abort();
                return;
              }
              try {
                const event = JSON.parse(frame.data);
                if (!event.eventId && frame.eventId) event.eventId = frame.eventId;
                event.eventType = frame.eventType;
                if (onEvent && (await onEvent(event)) === false) {
                  await cancelReader();
                  finish({ terminal: false, rejected: true });
                  controller.abort();
                  return;
                }
              } catch (error) {
                fail(error);
                await cancelReader();
                finish({ terminal: false, rejected: true });
                controller.abort();
                return;
              }
            }
          }
          return pump();
        });
      return pump();
    })
    .catch(error => {
      fail(error);
      finish({ terminal: false });
    });

  return () => {
    cancelReader();
    controller.abort();
  };
}

export default {
  profileAttachments: (args, options = {}) => wrapApi('Mingo', 'ProfileAttachments', args, options),
  builderRequest,
  builderEvents,
  /**
   * 获取语言识别临时token
   * @param {Object} args 请求参数
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  getFederationToken: function (args, options = {}) {
    return $.api('Mingo', 'GetFederationToken', args, options);
  },
  /**
   * SSE 流式 HelpBot 问答 (event: token / suggestions / error)
   * @param {Object} args
   * @param {string} args.chatId
   * @param {Array<{role, content}>} args.messages
   * @param {Function} args.onToken      (token) => void
   * @param {Function} args.onSuggestions (list) => void
   * @param {Function} args.onError      (msg) => void
   * @param {Function} args.onClose      () => void
   * @returns {Function} 取消订阅
   */
  readHelpGuide(args) {
    return wrapApi('Mingo', 'ReadHelpGuide', args);
  },
  helpChat: function ({ chatId, messages, appId, projectId, guide, helpOnly, botType = 'help', onSource, onToken, onSuggestions, onHandoff, onError, onClose }) {
    const serverPath = (window.__api_server__ && window.__api_server__.main) || '/wwwapi/';
    const url = serverPath + 'Mingo/HelpChat';
    const ctrl = new AbortController();
    const decodeData = raw => {
      const data = String(raw || '').trim();
      if (!data) return '';
      if (
        (data.startsWith('"') && data.endsWith('"')) ||
        (data.startsWith('{') && data.endsWith('}')) ||
        (data.startsWith('[') && data.endsWith(']'))
      ) {
        try {
          return JSON.parse(data);
        } catch (e) {
          return data.replace(/\\n/g, '\n');
        }
      }
      return data.replace(/\\n/g, '\n');
    };
    fetch(url, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ chatId, botType, messages, appId, projectId, guide, helpOnly }),
      credentials: 'include',
      signal: ctrl.signal,
    }).then(res => {
      if (!res.ok || !res.body) {
        onError && onError('HTTP ' + res.status);
        onClose && onClose();
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let currentEvent = 'message';
      const pump = () => reader.read().then(({ value, done }) => {
        if (done) { onClose && onClose(); return; }
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop();
        for (const frame of frames) {
          let data = '';
          for (const line of frame.split('\n')) {
            if (line.startsWith('event:')) currentEvent = line.slice(6).trim();
            else if (line.startsWith('data:')) data += line.slice(5).trimStart();
          }
          if (!data) continue;
          const decoded = decodeData(data);
          if (currentEvent === 'token') onToken && onToken(typeof decoded === 'string' ? decoded : String(decoded));
          else if (currentEvent === 'source') onSource && onSource(decoded);
          else if (currentEvent === 'suggestions') onSuggestions && onSuggestions(decoded);
          else if (currentEvent === 'handoff') onHandoff && onHandoff(decoded);
          else if (currentEvent === 'error') onError && onError(typeof decoded === 'string' ? decoded : data);
        }
        pump();
      }).catch(err => {
        if (err.name !== 'AbortError') onError && onError(err.message);
        onClose && onClose();
      });
      pump();
    }).catch(err => {
      if (err.name !== 'AbortError') onError && onError(err.message);
      onClose && onClose();
    });
    return () => ctrl.abort();
  },
  /**
   * 提交 AI 消息反馈 (赞/踩/取消)
   * @param {Object} args
   * @param {string} args.chatId
   * @param {number} args.messageIndex
   * @param {'like'|'dislike'|'cancel'} args.type
   */
  feedback: function (args, options = {}) {
    return wrapApi('Mingo', 'Feedback', args, options);
  },
  /**
   * 获取聊天历史记录
   * @param {Object} args 请求参数
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  getHistoryRecord: function (args, options = {}) {
    options.ajaxOptions = Object.assign({}, options.ajaxOptions, { type: 'GET' });
    args = Object.assign({ botType: 'help' }, args || {});
    return wrapApi('Mingo', 'GetHistoryRecord', args, options);
  },
  /**
   * 获取单个聊天历史记录
   * @param {Object} args 请求参数
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  getChat: function (args, options = {}) {
    options.ajaxOptions = Object.assign({}, options.ajaxOptions, { type: 'GET' });
    args = Object.assign({ botType: 'help' }, args || {});
    return wrapApi('Mingo', 'GetChat', args, options);
  },
  /**
   * 保存聊天记录
   * @param {Object} args 请求参数
   * @param {string} args.chatId 对话ID
   * @param {string} args.title 对话标题
   * @param {string} args.updateTime 更新时间
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  saveRecord: function (args, options = {}) {
    args = Object.assign({ botType: 'help' }, args || {});
    return wrapApi('Mingo', 'SaveRecord', args, options);
  },
  /**
   * 删除聊天记录
   * @param {Object} args 请求参数
   * @param {string} args.chatId 对话ID
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  deleteRecord: function (args, options = {}) {
    args = Object.assign({ botType: 'help' }, args || {});
    return wrapApi('Mingo', 'DeleteRecord', args, options);
  },
  /**
   * 获取AI智能推荐的工作表
   * @param {Object} args 请求参数
   * @param {string} args.appId Appid
   * @param {boolean} args.isReload 是否重新加载
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  getRecommendedSheets: function (args, options = {}) {
    return $.api('Mingo', 'GetRecommendedSheets', args, options);
  },
  /**
   * 获取AI智能推荐的工作表名称和图标
   * @param {Object} args 请求参数
   * @param {string} args.appId Appid
   * @param {string} args.requirements 用户输入需求
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  getRecommendedSheetSummaries: function (args, options = {}) {
    return $.api('Mingo', 'GetRecommendedSheetSummaries', args, options);
  },
  /**
   * AI创建示例数据 推荐创建方向
   * @param {Object} args 请求参数
   * @param {string} args.appId Appid
   * @param {string} args.worksheetId WorksheetId
   * @param {} args.langType
   * @param {boolean} args.isReload 是否重新加载
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  getRecommendedDirections: function (args, options = {}) {
    return $.api('Mingo', 'GetRecommendedDirections', args, options);
  },
  /**
   * 识别内容创建记录 H5使用
   * @param {Object} args 请求参数
   * @param {string} args.projectId 组织id
   * @param {string} args.worksheetId WorksheetId
   * @param {} args.langType
   * @param {array} args.messageList 用户输入对话
   * @param {boolean} args.isSmartFill 是否使用智能填充
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  generateRecordByMobile: function (args, options = {}) {
    return $.api('Mingo', 'GenerateRecordByMobile', args, options);
  },
  /**
   * AI生成应用或工作表描述
   * @param {Object} args 请求参数
   * @param {string} args.appId Appid
   * @param {string} args.worksheetId 工作表Id
   * @param {string} args.name 应用或者工作表名称
   * @param {integer} args.type 1 是应用  2工作表的
   * @param {} args.langType
   * @param {string} args.desc 上次填写的描述
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  generateAppOrWorksheetDescription: function (args, options = {}) {
    return $.api('Mingo', 'GenerateAppOrWorksheetDescription', args, options);
  },
  /**
   * AI创建对话机器人
   * @param {Object} args 请求参数
   * @param {string} args.appId Appid
   * @param {string} args.robotDescription 机器人的描述
   * @param {integer} args.type 1 生成推荐描述，2生成机器人信息 3生成机器人提示词
   * @param {} args.langType
   * @param {boolean} args.isReload 是否重新加载
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  generateChatRobotInfo: function (args, options = {}) {
    return $.api('Mingo', 'GenerateChatRobotInfo', args, options);
  },
};
