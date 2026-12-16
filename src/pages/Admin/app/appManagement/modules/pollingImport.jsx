import React from 'react';
import { antNotification } from 'ming-ui';
import _ from 'lodash';
import { navigateTo } from 'src/router/navigateTo';
import { emitter } from '../index';
import { getPssId } from 'src/util/pssId';

const TYPES = {
  1: _l('应用结构'),
  2: _l('工作表'),
  3: _l('角色'),
  4: _l('工作流'),
  5: _l('文件处理'),
};

class PollingRequestApp {
  constructor() {
    this.sourceId = '';
    this.loading = false;
    this.timer = null;
    this.callback = _.noop;
  }

  setSourceId(sourceId, callback) {
    this.sourceId = sourceId;
    this.callback = callback;
    this.request();
  }

  resolveResult({ state, type, apps = [], id, index, totalIndex } = {}) {
    let message = '';
    let description = '';
    let action = '';
    let duration = null;
    if (state === 4) {
      description = _l('这可能需要一段时间，现在您可以进行其他操作，导入完成后通知您');
      action = 'info';
      message = _l('正在导入%0... ( %1/%2 )', TYPES[type], index, totalIndex);
    } else if (state === 5) {
      const appNames = apps.map(item => item.name).join('、');
      message = _l('导入成功');
      description = _l('成功导入%0个应用：%1。', apps.length, appNames);
      action = 'success';
      duration = 5;
      emitter.emit('updateState');
      this.callback(apps);
      this.sourceId = '';
    } else {
      message = _l('导入失败');
      description = _l('%0导入异常，请重新导入', TYPES[type]);
      action = 'error';
      duration = 5;
      this.sourceId = '';
    }

    antNotification[action]({
      key: id,
      duration,
      message,
      description,
      loading: state === 4,
      btnText: state === 5 && apps.length === 1 ? _l('打开应用') : '',
      onBtnClick: () => {
        navigateTo(`/app/${_.get(apps[0], 'appId')}`);
        antNotification.close(id);
      },
    });
  }

  request() {
    if (this.loading || this.timer) return;
    this.loading = true;

    $.ajax({
      type: 'GET',
      url: `${md.global.Config.AppFileServer}/appFile/import/status`,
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
