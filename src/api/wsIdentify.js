export default {
  /**
  * 获取配置
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络id
  * @param {integer} args.pageIndex 页数（从1开始）
  * @param {integer} args.pageSize 每页显示数
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   getConfigsForProject: function (args, options = {}) {
     return $.api('wsIdentify', 'page', args, options);
   },
  /**
  * 添加配置
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络id
  * @param {integer} args.wsId 工作表id
  * @param {integer} args.identifyControlId 字段id
  * @param {integer} args.contentControlId 字段id
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
  add: function (args, options = {}) {
    return $.api('wsIdentify', 'add', args, options);
  },
  /**
  * 更新配置
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络id
  * @param {integer} args.id 配置id
  * @param {integer} args.wsId 工作表id
  * @param {integer} args.identifyControlId 字段id
  * @param {integer} args.contentControlId 字段id
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
  update: function (args, options = {}) {
    return $.api('wsIdentify', 'update', args, options);
  },
  /**
  * 删除配置
  * @param {Object} args 请求参数
  * @param {integer} args.id 配置id
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
  delete: function (args, options = {}) {
    return $.api('wsIdentify', 'delete', args, options);
  },
};
