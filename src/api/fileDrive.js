export default {
  /**
   * 创建文件夹
   * @param {Object} args
   * @param {string} args.folderName 文件夹名
   * @param {string} args.parentId 上级文件夹ID
   */
  createFolder: function (args, options = {}) {
    return $.api('FileDrive', 'CreateFolder', args, options);
  },
  /**
   * 获取文件夹列表
   * @param {Object} args
   * @param {string} args.parentId 上级文件夹ID
   * @param {string} args.projectId 项目ID
   */
  listFolder: function (args, options = {}) {
    return $.api('FileDrive', 'ListFolder', args, options);
  },
  /**
   * 更新文件夹
   * @param {Object} args
   * @param {string} args.folderId 文件夹ID
   * @param {string} args.folderName 新名称
   * @param {string} args.parentId 新的上级ID
   */
  updateFolder: function (args, options = {}) {
    return $.api('FileDrive', 'UpdateFolder', args, options);
  },
  /**
   * 删除文件夹
   * @param {Object} args
   * @param {string} args.folderId
   */
  deleteFolder: function (args, options = {}) {
    return $.api('FileDrive', 'DeleteFolder', args, options);
  },
  /**
   * 获取文件夹详情
   */
  getFolderDetail: function (args, options = {}) {
    return $.api('FileDrive', 'GetFolderDetail', args, options);
  },
  /**
   * 获取文件列表（混合文件夹+文件）
   * @param {Object} args
   * @param {string} args.parentId
   * @param {string} args.projectId
   */
  getFileList: function (args, options = {}) {
    return $.api('FileDrive', 'GetFileList', args, options);
  },
  /**
   * 获取文件列表（带分页信息）
   */
  getFileListView: function (args, options = {}) {
    return $.api('FileDrive', 'GetFileListView', args, options);
  },
  /**
   * 本地文件上传
   * @param {FormData} formData multipart/form-data
   */
  localUpload: function (formData, options = {}) {
    // 保持 FormData 走原生 multipart；requestApi 会跳过 JSON 序列化。
    return $.api('FileDrive', 'LocalUpload', formData, Object.assign({}, options, {
      ajaxOptions: Object.assign({}, options.ajaxOptions, { processData: false, contentType: false }),
    }));
  },
  /**
   * 远程 URL 上传
   */
  uploadByURL: function (args, options = {}) {
    return $.api('FileDrive', 'UploadByURL', args, options);
  },
  /**
   * 下载文件
   * @param {Object} args
   * @param {string} args.fileId
   */
  handleDownload: function (args, options = {}) {
    return $.api('FileDrive', 'HandleDownload', args, options);
  },
  /**
   * 预览文件
   * @param {Object} args
   * @param {string} args.fileId
   */
  handlePreview: function (args, options = {}) {
    return $.api('FileDrive', 'HandlePreview', args, options);
  },
  /**
   * 搜索文件
   * @param {Object} args
   * @param {string} args.keyword 搜索关键词
   * @param {string} args.projectId
   */
  searchFiles: function (args, options = {}) {
    return $.api('FileDrive', 'SearchFiles', args, options);
  },
  /**
   * 回收站列表
   */
  listTrash: function (args, options = {}) {
    return $.api('FileDrive', 'ListTrash', args, options);
  },
  /**
   * 恢复软删除
   * @param {Object} args
   * @param {string} args.fileId
   */
  restoreFile: function (args, options = {}) {
    return $.api('FileDrive', 'RestoreFile', args, options);
  },
  /**
   * 永久删除
   * @param {Object} args
   * @param {string} args.fileId
   */
  permanentDelete: function (args, options = {}) {
    return $.api('FileDrive', 'PermanentDelete', args, options);
  },
  /**
   * 批量移动
   * @param {Object} args
   * @param {string[]} args.ids 要移动的ID列表
   * @param {string} args.parentId 目标文件夹ID
   */
  moveItems: function (args, options = {}) {
    return $.api('FileDrive', 'MoveItems', args, options);
  },
};
