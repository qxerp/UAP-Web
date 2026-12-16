export default {
  /**
  * 获取职位列表
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络Id
  * @param {integer} args.pageIndex 页码
  * @param {integer} args.pageSize 页大小
  * @param {string} args.keywords 关键词
  * @param {} args.sortField
  * @param {} args.sortType
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   getJobs: function (args, options = {}) {

     return $.api('job', 'list', args, options).then(res => {
      return {
        ...res,
        list: res.list ? res.list.map(item => ({ ...item, jobId: String(item.jobId) })) : []
      };
     });
   },
  /**
  * 添加职位
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络Id
  * @param {string} args.jobName 职位名称
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   addJob: function (args, options = {}) {

     return $.api('job', 'add', args, options);
   },
  /**
  * 修改职位名称
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络Id
  * @param {string} args.jobId 职位id
  * @param {string} args.jobName 职位名称
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   editJobName: function (args, options = {}) {

     return $.api('job', 'edit', args, options);
   },
  /**
  * 删除职位
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络Id
  * @param {array} args.idList 职位Id
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   deleteJobs: function (args, options = {}) {

     return $.api('job', 'delete', args, options);
   },
  /**
  * 导入职位
  * @param {Object} args 请求参数
  * @param {string} args.ticket 验证码返票据
  * @param {string} args.randStr 票据随机字符串
  * @param {} args.captchaType
  * @param {string} args.projectId 网络id
  * @param {string} args.fileName 文件名
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   importJobList: function (args, options = {}) {

     return $.api('Job', 'ImportJobList', args, options);
   },
  /**
  * 获取 职位成员列表
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络Id
  * @param {string} args.jobId 职位id
  * @param {string} args.keywords 关键词
  * @param {integer} args.pageIndex 页码
  * @param {integer} args.pageSize 页大小
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   pagedJobAccounts: function (args, options = {}) {

     return $.api('jobUser', 'list', args, options);
   },
  /**
  * 添加用户
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络Id
  * @param {string} args.jobId 职位id
  * @param {array} args.accountIds 账号Id
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   addJobUser: function (args, options = {}) {

     return $.api('jobUser', 'add', args, options);
   },
  /**
  * 删除用户
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络Id
  * @param {string} args.accountId 账号Id
  * @param {string} args.jobId
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   deleteJobUser: function (args, options = {}) {

     return $.api('Job', 'DeleteJobUser', args, options);
   },
  /**
  * 删除用户
  * @param {Object} args 请求参数
  * @param {string} args.projectId 网络Id
  * @param {array} args.accountIds 账号Id
  * @param {string} args.jobId
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   deleteJobUsers: function (args, options = {}) {

     return $.api('jobUser', 'delete', args, options);
   },
};
