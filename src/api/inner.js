export default {
  /**
   * 获取位号值。因为 api 是放在公式表达式中的，公式计算只支持同步模式。所以请求也设置成同步模式
   * @param {Object} args 请求参数
   * @param {string} args.tagName 位号名
   * @param {string} args.time 时间
   * @param {Object} options 配置参数
   * @param {Boolean} options.silent 是否禁止错误弹层
   * @returns {Promise<Boolean, ErrorModel>}
   **/
  getTagValue: function (args, options = {
    ajaxOptions: {
      async: false
    }
  }) {
    return $.api('timing', 'getTagsData', args, options);
  },
};
