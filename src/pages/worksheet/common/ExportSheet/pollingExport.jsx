import React from 'react';
import fileApi from 'src/api/file';
import { antNotification, Icon } from 'ming-ui';

class PollingRequestExcel {
  constructor() {
    this.tokenList = [];
    this.loading = false;
    this.timer = null;
  }

  addToken(token) {
    this.tokenList.push(token);
    this.request();
  }

  removeToken(token) {
    this.tokenList = this.tokenList.filter(t => t !== token);
  }

  resolveResult(dataList = []) {
    dataList.forEach(data => {
      const { code, token, msg } = data || {};
      const id = token;
      if (code === 0) {
        // 数据不存在
        this.removeToken(token);
      } else if (code === 1) {
        // 进行中；
      } else if (code === 2) {
        // 错误
        this.removeToken(token);
        alert(_l(msg || '导出失败！'), 2);
      } else if (code === 3) {
        // 已完成
        let action = 'success';
        this.removeToken(token);
        antNotification[action]({
          key: id,
          className: 'customNotification',
          closeIcon: <Icon icon="close" className="Font20 Gray_9d ThemeHoverColor3" />,
          duration: 30,
          message: _l('记录导出成功'),
          description: (
            <div
              dangerouslySetInnerHTML={{
                __html: msg,
              }}
            />
          ),
          onBtnClick: () => {
            antNotification.close(id);
          },
        });
      }
    });
  }

  request() {
    if (this.loading || this.timer) return;
    this.loading = true;

    fileApi
      .getExportStatus({ tokenList: this.tokenList })
      .then(res => {
        this.resolveResult(res);
      })
      .always(() => {
        this.loading = false;
        if (this.tokenList.length) {
          this.timer = setTimeout(() => {
            clearTimeout(this.timer);
            this.timer = null;
            this.request();
          }, 500);
        }
      });
  }
}

export const pollingRequestExcel = new PollingRequestExcel();
