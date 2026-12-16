const webpack = require('webpack');
const path = require('path');
const config = require('./webpack.common.config');
const config1 = require('./webpack.config');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = {
  resolve: Object.assign({}, config.resolve, {
    alias: Object.assign({}, config.resolve.alias, { uuid: 'src/util/uuid' }),
  }),
  plugins: [
    new webpack.DefinePlugin({
      isBuildFunction: true,
    }),
    new MiniCssExtractPlugin({
      filename: '[contenthash].css',
      ignoreOrder: true,
    }),
  ],
  entry: path.join(
    __dirname,
    '../src/pages/widgetConfig/widgetSetting/components/FunctionEditorDialog/Func/releaseEntry.js',
  ),
  module: config1.module,
  mode: 'production',
  output: {
    filename: 'ncfunction.bundle.js',
    path: path.join(__dirname, '../build/dist'),
    library: 'NCFunction',
    libraryTarget: 'var',
  },
};
