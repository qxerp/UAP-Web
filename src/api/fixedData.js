const getHostKeys = () => [
  {
    section: _l('聊天'),
    description: _l('常用聊天与协作入口'),
    shortcuts: [
      { action: _l('会话列表'), 'shortcut-win': 'W', 'shortcut-mac': 'W' },
      { action: _l('发起群聊'), 'shortcut-win': 'Q', 'shortcut-mac': 'Q' },
      { action: _l('通讯录'), 'shortcut-win': 'E', 'shortcut-mac': 'E' },
      { action: 'Mingo', 'shortcut-win': 'M', 'shortcut-mac': 'M' },
    ],
  },
  {
    section: _l('全局'),
    description: _l('全局搜索与帮助入口'),
    shortcuts: [
      { action: _l('全局搜索'), 'shortcut-win': 'F', 'shortcut-mac': 'F' },
      { action: _l('键盘快捷键'), 'shortcut-win': 'K', 'shortcut-mac': 'K' },
    ],
  },
];

export default {
  /**
  * 加载省份信息
  * @param {Object} args 请求参数
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   loadProvince: function (args, options = {}) {

     return $.api('FixedData', 'LoadProvince', args, options);
   },
  /**
  * 加载键盘快捷键
  * @param {Object} args 请求参数
  * @param {string} args.langType 语言类型
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Array, ErrorModel>}
  **/
   loadHostKeys: function (args, options = {}) {

     return $.Deferred().resolve(getHostKeys(args, options));
   },
  /**
  * 加载城市或地区
  * @param {Object} args 请求参数
  * @param {string} args.id 地区id
  * @param {string} args.textSplit 分割字符
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   loadCityCountyById: function (args, options = {}) {

     return $.api('FixedData', 'LoadCityCountyById', args, options);
   },
  /**
  * 加载城市
  * @param {Object} args 请求参数
  * @param {string} args.parentId 上级ID
  * @param {string} args.keywords 关键词
  * @param {integer} args.layer 层级 0：不限制
  * @param {string} args.textSplit 分割字符
  * @param {boolean} args.isLast 是否最后一级
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   getCitysByParentID: function (args, options = {}) {

     return $.api('fixedData', 'getCitysByParentID', args, options);
   },
  /**
  * 加载行业信息
  * @param {Object} args 请求参数
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   loadIndustry: function (args, options = {}) {

     return $.api('fixedData', 'loadIndustry', args, options).then((res) => ({ industries: res ? res.map(item => ({ ...item, id: String(item.id) })) : [] }));
   },
  /**
  * 校验敏感词
  * @param {Object} args 请求参数
  * @param {Object} options 配置参数
  * @param {Boolean} options.silent 是否禁止错误弹层
  * @returns {Promise<Boolean, ErrorModel>}
  **/
   checkSensitive: function (args, options = {}) {
    //  options.ajaxOptions = Object.assign({}, options.ajaxOptions, { type: 'GET' });
    //  return $.api('FixedData', 'CheckSensitive', args, options);
    return $.Deferred().resolve();
   },
};
