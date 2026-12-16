import GroupController from 'src/api/group';
import ChatController from 'src/api/chat';
import UserController from 'src/api/user';
import CommonAjax from 'src/api/addressBook';
import Constant from './constant';
import chatConfig from './config';
import CommonAjaxInvitation from 'src/api/invitation';
import PostController from 'src/api/post';
import deploymentAssetPath from 'src/util/deploymentAsset';
import { getPssId } from 'src/util/pssId';
import { normalizeChatAttachments } from './attachments';
import { normalizeChatResponse } from 'src/socket/chatAttachments';

const getHttpServer = () =>
  deploymentAssetPath(_.get(window, 'config.HTTP_SERVER') || _.get(window, '__api_server__.main') || '/wwwapi/').replace(/\/$/, '');

const getChatAuthHeaders = () => {
  const pssId = getPssId();
  const clientId = window.clientId || sessionStorage.getItem('clientId');
  const headers = {
    'X-Requested-With': 'XMLHttpRequest',
    Authorization: pssId || '',
    AccountId: _.get(window, 'md.global.Account.accountId') || '',
  };

  if (clientId) {
    headers.clientId = clientId;
  }

  return headers;
};

const chatGet = (url, data, options = {}) => {
  return $.ajax({
    url: getHttpServer() + url,
    data,
    type: 'get',
    dataType: 'json',
    cache: false,
    headers: getChatAuthHeaders(),
    dataFilter: (raw, type) => type === 'json' ? JSON.stringify(normalizeChatResponse(JSON.parse(raw))) : raw,
    xhrFields: {
      withCredentials: true,
    },
    ...options,
  }).then(result => Array.isArray(result) ? result.map(normalizeChatAttachments) : result);
};

/**
 * 获取会话列表
 * @param {*} param
 */
export const chatSessionList = (param) => {
  return chatGet(
    '/chat_list',
    $.extend(param, {
      pss_id: getPssId(),
    }),
  );
};

/**
 * 获取当前的会话信息，包含个人和群组
 * @param {*} param
 */
export const chatSessionItem = (param) => {
  const timeout = 3000;
  const ajaxOptions = {
    timeout,
  };
  if (param.type == Constant.SESSIONTYPE_GROUP) {
    return ChatController.getGroupInfo({
      groupId: param.value,
    }, {
      ajaxOptions,
    });
  } else if (param.type == Constant.SESSIONTYPE_USER) {
    if (param.value === 'file-transfer') {
      return UserController.getAccountBaseInfo({ accountId: param.value }, { ajaxOptions });
    }
    const request = $.ajax({
      url: deploymentAssetPath('/api/chat/peer'), type: 'POST', contentType: 'application/json', dataType: 'json',
      data: JSON.stringify({ peerAccountId: String(param.value) }), headers: getChatAuthHeaders(),
      xhrFields: { withCredentials: true }, timeout,
    });
    const result = request.then(response => response && response.data ? response.data : response);
    result.abort = () => request.abort();
    return result;
  }
};

/**
 * 获取消息
 * @param {*} conf
 */
export const getMessage = (conf) => {
  const param = {};
  param.sincetime = conf.sincetime || '';
  param.page = conf.page || 1;
  // param.num = (conf.num ? conf.num : ) || chatConfig.MSG_LENGTH_MORE;
  param.num = conf.num ? conf.num + chatConfig.MSG_LENGTH_MORE : chatConfig.MSG_LENGTH_MORE;
  param.pss_id = getPssId();
  param.keyword = conf.keyword || '';
  param.direction = conf.direction || '';
  if (conf.type === Constant.SESSIONTYPE_GROUP) {
    param.groupid = conf.id;
    return chatGet('/group_messages', param, {
      timeout: 5000,
    });
  } else if (conf.type === Constant.SESSIONTYPE_USER) {
    param.accountid = conf.id;
    return chatGet('/messages', param, {
      timeout: 5000,
    });
  }
};

/**
 * 获取某一个消息的上下文
 * @param {*} conf
 */
export const getMessageById = (conf) => {
  const param = {};
  let url = '';
  if (conf.type === Constant.SESSIONTYPE_GROUP) {
    param.groupid = conf.id || '';
    url = '/group_messages_byid';
  } else if (conf.type === Constant.SESSIONTYPE_USER) {
    param.accountId = conf.id || '';
    url = '/messages_byid';
  }
  param.pss_id = getPssId();
  param.msgid = conf.msgid || '';
  param.size = conf.size || 21;
  return chatGet(url, param);
};

/**
 * 获取消息流中的文件
 * @param {*} conf
 */
export const getImageContext = (conf) => {
  const param = {};
  let url = '';
  if (conf.isGroup) {
    param.groupid = conf.id || 0;
    url = '/group_files_byid';
  } else {
    param.accountid = conf.id || 0;
    url = '/user_files_byid';
  }
  param.pss_id = getPssId();
  param.msgid = conf.msgid || '';
  param.size = conf.size || 20;
  param.type = conf.type || 0; // 0：表示全部上下文图片消息；1：表示上文图片消息；2：表示下文图片消息

  return chatGet(url, param).done((res) => {
    if (!$.isArray(res)) {
      res = [];
    }
    return res;
  });
};

/**
 * 获取动态列表
 * @param {*} param
 */
export const getFeed = (param) => {
  param.postType = -1;
  param.fType = param.fType ? param.fType : 'feed';
  param.lType = param.lType ? param.lType : 'group';
  param._ = new Date().getTime();

  return PostController.getPostListByLegacyPara(param);
};

/**
 * 获取文件列表
 * @param {*} param
 */
export const getFileList = (param) => {
  param.fileType = param.fileType || -1;
  if (param.groupId) {
    return ChatController.getGroupFileList(param);
  } else {
    return ChatController.getUserFileList(param);
  }
};

/**
 * 获取搜索数
 * @param {*} param
 */
export const getCountByTabName = (param) => {
  if (param.groupId) {
    param.loadTabType = 7;
    return ChatController.getGroupCountByTabName(param);
  } else {
    param.loadTabType = 6;
    return ChatController.getUserCountByTabName(param);
  }
};

export const getAllAddressbookByKeywords = (keyword) => {
  return CommonAjax.getAllChatAddressbookByKeywords({
    keywords: keyword,
  });
};

/**
 * 获取群组的详细信息
 * @param {*} groupid
 */
export const fetchDetail = (groupid) => {
  return new Promise((resolve, reject) => {
    GroupController.getGroupInfo({
      groupId: groupid,
    }).done((res) => {
      const users = [];
      for (let i = 0; i < res.groupUsers.length; i++) {
        const user = res.groupUsers[i];
        if (user !== null) {
          users.push(user);
        }
      }
      res.users = users;
      resolve(res);
    }).fail(reject);
  });
};

/**
 * 添加群组成员
 * @param {*} param
 */
export const addMembers = (param) => {
  return new Promise((resolve, reject) => {
    const obj = {
      sourceId: param.groupId,
      fromType: 1,
    };
    if (param.accountIds) {
      obj.accountIds = param.accountIds;
    }
    if (param.accounts) {
      obj.accounts = param.accounts;
    }
    CommonAjaxInvitation.inviteUser(obj)
      .done((data) => {
        resolve(data);
      })
      .fail((xhr) => {
        reject(xhr);
      });
  });
};

/**
 * 创建群组
 * @param {*} param
 */
export const createGroup = (param) => {
  return new Promise((resolve, reject) => {
    GroupController.addGroup({
      groupName: param.groupname,
      accountIds: JSON.stringify(param.useridlist),
    })
      .done((res) => {
        if (res.msg == 1) {
          resolve(res.data);
        } else {
          reject(res.msg);
        }
      })
      .fail((xhr) => {
        reject(xhr);
      });
  });
};

/**
 * 创建讨论组
 * @param {*} param
 */
export const createDiscussion = (param) => {
  return new Promise((resolve, reject) => {
    GroupController.addDiscussionGroup({
      accountIds: param.accountIds,
    })
      .done((res) => {
        resolve(res);
      })
      .fail((xhr) => {
        reject(xhr);
      });
  });
};

/**
 * 获取视频信息
 * @param {*} url
 */
export const getVideoInfo = (url) => {
  return new Promise((resolve, reject) => {
    $.ajax({
      url,
    }).done(result => {
      resolve(result);
    });
  });
}
