const MomentLocalesPlugin = require('moment-locales-webpack-plugin');

module.exports = () => new MomentLocalesPlugin({
  localesToKeep: ['es-us', 'zh-cn', 'zh-tw', 'ja', 'ko', 'vi', 'ms'],
});
