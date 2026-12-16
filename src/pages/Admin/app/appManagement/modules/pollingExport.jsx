import React from 'react';
import { antNotification, Icon } from 'ming-ui';
import { uniqueId } from 'lodash';
import { getPssId } from 'src/util/pssId';
import { handleAppPackageDownload } from 'src/util/appPackageDownload';

class PollingRequestApp {
  constructor() {
    this.sourceId = '';
    this.loading = false;
    this.timer = null;
    this.callback = null;
  }

  setSourceId(sourceId, callback) {
    this.sourceId = sourceId;
    this.callback = callback;
    this.request();
  }

  resolveResult(data = {}) {
    const { code, msg } = data || {};
    if (code === 0) {
      // 数据不存在
      this.sourceId = '';
    } else if (code === 1) {
      // 进行中；
    } else if (code === 2) {
      // 错误
      this.sourceId = '';
      alert(_l(msg || '导出失败！'), 2);
    } else if (code === 3) {
      // 已完成
      let action = 'success';
      this.sourceId = '';
      if (this.callback) {
        this.callback();
        this.callback = null;
      }
      const id = uniqueId();
      antNotification[action]({
        key: id,
        className: 'customNotification',
        closeIcon: <Icon icon="close" className="Font20 Gray_9d ThemeHoverColor3" />,
        duration: 30,
        message: _l('应用导出成功'),
        description: (
          <div
            onClick={handleAppPackageDownload}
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
  }

  request() {
    if (this.loading || this.timer) return;
    this.loading = true;

    $.ajax({
      type: 'GET',
      url: `${md.global.Config.AppFileServer}/appFile/export/status`,
      data: { sourceId: this.sourceId },
      headers: {
        'Authorization': getPssId()
      }
    })
      .done(({ data }) => {
        this.resolveResult(data);
      })
      .always(() => {
        this.loading = false;
        if (this.sourceId) {
          this.timer = setTimeout(() => {
            clearTimeout(this.timer);
            this.timer = null;
            this.request(this.sourceId);
          }, 500);
        }
      });
  }
}

export const pollingRequestApp = new PollingRequestApp();
