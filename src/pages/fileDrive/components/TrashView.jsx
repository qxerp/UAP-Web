import React, { Component } from 'react';
import Icon from 'ming-ui/components/Icon';
import { LoadDiv } from 'ming-ui';
import _ from 'lodash';

export default class TrashView extends Component {
  render() {
    const { items, onRestore, onPermanentDelete, onBack } = this.props;

    return (
      <div className="fileDriveList">
        <div className="fileDriveToolbar flexRow alignItemsCenter">
          <div className="flex">
            <span className="ThemeColor3 pointer" onClick={onBack}>
              <Icon icon="arrow-left-border" className="mRight5" />
              {_l('返回文件列表')}
            </span>
          </div>
          <span className="Gray_9e Font12">{_l('回收站中的文件30天后自动清除')}</span>
        </div>

        {items.length === 0 && (
          <div className="fileDriveEmpty">
            <Icon icon="delete" className="Font48 Gray_c" />
            <p className="Gray_9e">{_l('回收站为空')}</p>
          </div>
        )}

        {items.length > 0 && (
          <div className="fileDriveItems">
            {items.map((item, idx) => {
              const itemId = item.folderId || item.id;
              const itemName = item.folderName || item.fileName;
              return (
                <div key={itemId || idx} className="fileDriveItem flexRow alignItemsCenter">
                  <Icon icon={item.type === 0 ? 'folder' : 'description'} className="Font24 mRight10 Gray_9e" />
                  <div className="flex">
                    <span className="fileDriveItemName">{itemName}</span>
                  </div>
                  <div className="fileDriveItemActions">
                    <span className="ThemeColor3 Hand mRight15" onClick={() => onRestore(itemId)}>
                      <Icon icon="undo" className="mRight3" />{_l('恢复')}
                    </span>
                    <span className="Red Hand" onClick={() => onPermanentDelete(itemId)}>
                      <Icon icon="delete" className="mRight3" />{_l('永久删除')}
                    </span>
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
