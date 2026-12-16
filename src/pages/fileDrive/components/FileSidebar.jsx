import React, { Component } from 'react';
import Icon from 'ming-ui/components/Icon';
import _ from 'lodash';

export default class FileSidebar extends Component {
  render() {
    const { currentFolder, isTrashView, onSelectFolder, onOpenTrash, onUpload } = this.props;

    return (
      <div className="fileDriveSidebar">
        <div className="fileDriveSidebarHeader">
          <span className="fileDriveTitle">{_l('云盘')}</span>
        </div>

        <div className="fileDriveSidebarActions">
          <span className="fileDriveActionBtn ThemeBGColor3 ThemeHoverBGColor2" onClick={onUpload}>
            <Icon icon="task-add-member-circle" className="mRight5" />
            {_l('上传文件')}
          </span>
        </div>

        <div className="fileDriveSidebarNav">
          <div
            className={currentFolder === null && !isTrashView ? 'fileDriveNavItem active' : 'fileDriveNavItem'}
            onClick={() => onSelectFolder('')}
          >
            <Icon icon="folder" className="mRight5" />
            {_l('全部文件')}
          </div>

          <div
            className={isTrashView ? 'fileDriveNavItem active' : 'fileDriveNavItem'}
            onClick={onOpenTrash}
          >
            <Icon icon="delete" className="mRight5" />
            {_l('回收站')}
          </div>
        </div>
      </div>
    );
  }
}
