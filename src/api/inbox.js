export default {
  /**
  * 设置Inbox加星状态
  * @param {Object} args 请求参数
  * @param {string} args.inboxId 消息id
  * @param {} args.inboxFavorite
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   setInboxFavorite: function (args, options = {}) {

     return $.api('Inbox', 'SetInboxFavorite', args, options);
   },
  /**
  * 获取通知消息
  * @param {Object} args 请求参数
  * @param {integer} args.pageIndex 页码
  * @param {integer} args.pageSize 页大小
  * @param {string} args.eventType 事件类型 (workflow/app/system)
  * @param {number} args.projectId 项目ID
  * @param {integer} args.loadType 加载类型 (1=未读, 2=全部)
  * @param {string} args.inboxId 消息id
  * @param {boolean} args.clearUnread 是否清理未读数
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   getInboxMessage: function (args, options = {}) {

     return $.api('Inbox', 'GetInboxMessage', args, options);
   },
};
