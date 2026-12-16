import React, { Component } from 'react';
import Icon from 'ming-ui/components/Icon';
import { LoadDiv } from 'ming-ui';
import deploymentAssetPath from 'src/util/deploymentAsset';
import ajax from 'src/api/fileDrive';
import _ from 'lodash';

export default class FileList extends Component {
  constructor(props) {
    super(props);
    this.state = {
      selectedIds: [],
      renamingId: null,
      newName: '',
      contextMenuId: null,
    };
  }

  handleClickItem = item => {
    if (item.type === 0) {
      // 文件夹 → 打开
      this.props.onOpenFolder(item.folderId || item.id);
    } else {
      // 文件 → 预览或下载
      window.open(deploymentAssetPath(`/api/FileDrive/HandlePreview?fileId=${item.folderId || item.id}`), '_blank');
    }
  };

  handleRename = (item, newName) => {
    if (!newName || newName === item.folderName || newName === item.fileName) {
      this.setState({ renamingId: null });
      return;
    }
    ajax.updateFolder({ folderId: item.folderId || item.id, folderName: newName }).then(() => {
      this.setState({ renamingId: null });
      this.props.onRefresh();
    });
  };

  handleDelete = item => {
    ajax.deleteFolder({ folderId: item.folderId || item.id }).then(() => {
      this.props.onRefresh();
    });
  };

  handleDownload = item => {
    if (item.type !== 1) return;
    window.open(deploymentAssetPath(`/api/FileDrive/HandleDownload?fileId=${item.folderId || item.id}`), '_blank');
  };

  formatSize = bytes => {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + 'B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB';
    return (bytes / (1024 * 1024)).toFixed(1) + 'MB';
  };

  renderItemIcon = item => {
    if (item.type === 0) return <Icon icon="folder" className="Font24 mRight10 ThemeColor3" />;
    const ext = (item.fileExt || '').toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp'].includes(ext)) return <Icon icon="image" className="Font24 mRight10" />;
    if (['.doc', '.docx'].includes(ext)) return <Icon icon="description" className="Font24 mRight10" />;
    if (['.xls', '.xlsx', '.csv'].includes(ext)) return <Icon icon="grid" className="Font24 mRight10" />;
    if (['.pdf'].includes(ext)) return <Icon icon="picture_pdf" className="Font24 mRight10" />;
    if (['.zip', '.rar', '.7z', '.tar', '.gz'].includes(ext)) return <Icon icon="folder-zip" className="Font24 mRight10" />;
    return <Icon icon="description" className="Font24 mRight10" />;
  };

  render() {
    const { items, isLoading, currentPath, searchKeyword, onSearch, onUpload } = this.props;
    const { selectedIds, renamingId } = this.state;

    if (isLoading) {
      return <LoadDiv className="pTop30" />;
    }

    return (
      <div className="fileDriveList">
        {/* 工具栏 */}
        <div className="fileDriveToolbar flexRow alignItemsCenter">
          <div className="fileDriveBreadcrumb flex">
            {currentPath && currentPath.map((p, i) => (
              <span key={p.id} className="fileDriveBreadcrumbItem ThemeColor3">
                {i > 0 && <Icon icon="arrow-right-border" className="Font12 mLeft5 mRight5" />}
                <span onClick={() => this.props.onOpenFolder(p.id)}>{p.name}</span>
              </span>
            ))}
          </div>
          <div className="fileDriveSearch">
            <input
              className="ThemeBorderColor3"
              type="text"
              placeholder={_l('搜索文件...')}
              value={searchKeyword}
              onChange={e => onSearch(e.target.value)}
            />
          </div>
          <div className="mLeft10">
            <span className="fileDriveToolbarBtn ThemeHoverBGColor7" onClick={onUpload}>
              <Icon icon="add" /> {_l('上传')}
            </span>
          </div>
        </div>

        {/* 无数据 */}
        {items.length === 0 && (
          <div className="fileDriveEmpty">
            <Icon icon="folder" className="Font48 Gray_c" />
            <p className="Gray_9e">{_l('暂无文件')}</p>
          </div>
        )}

        {/* 列表 */}
        {items.length > 0 && (
          <div className="fileDriveItems">
            {items.map((item, idx) => {
              const itemId = item.folderId || item.id;
              const itemName = item.folderName || item.fileName;
              return (
                <div
                  key={itemId || idx}
                  className="fileDriveItem flexRow alignItemsCenter"
                  onClick={() => this.handleClickItem(item)}
                  onContextMenu={e => { e.preventDefault(); this.setState({ contextMenuId: itemId }); }}
                >
                  {this.renderItemIcon(item)}
                  <div className="flex">
                    {renamingId === itemId ? (
                      <input
                        className="fileDriveRenameInput"
                        defaultValue={itemName}
                        autoFocus
                        onBlur={e => this.handleRename(item, e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && this.handleRename(item, e.target.value)}
                      />
                    ) : (
                      <span
                        className="fileDriveItemName"
                        onDoubleClick={() => this.setState({ renamingId: itemId, newName: itemName })}
                      >
                        {itemName}
                      </span>
                    )}
                    <span className="Gray_9e Font12">{this.formatSize(item.fileSize)}</span>
                  </div>
                  <div className="fileDriveItemActions">
                    {item.type === 1 && (
                      <Icon icon="download" className="Gray_9e Hand mRight10" data-tip={_l('下载')} onClick={e => { e.stopPropagation(); this.handleDownload(item); }} />
                    )}
                    <Icon icon="delete" className="Gray_9e Hand mRight10" data-tip={_l('删除')} onClick={e => { e.stopPropagation(); this.handleDelete(item); }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
}
