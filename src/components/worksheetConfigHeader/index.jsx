import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { Tabs } from 'ming-ui';
import { navigateTo } from 'src/router/navigateTo';
import './index.less';
import { toEditWidgetPage } from '../../pages/widgetConfig/util';
import WidgetAiRecommend from 'src/pages/widgetConfig/Header/WidgetAiRecommend';

/**
 * 控件配置地址
 * /worksheet/field/edit
 * ?projectId={projectId} 网络 id
 * &sourceName={sourceName} 工作表名称
 * &appId={appId}
 * &sourceId={sourceId} 工作表 id
 * &fromURL={fromURL} 返回 url
 * &templateId={templateId} 模板 id
 */

export default class WorksheetConfigHeader extends Component {
  static propTypes = {
    appId: PropTypes.string,
    worksheetId: PropTypes.string,
    statusText: PropTypes.string,
    worksheetName: PropTypes.string,
    onBack: PropTypes.func,
  };

  static defaultProps = {
    onBack: () => {},
  };

  constructor(props) {
    super(props);
    if (location.href.includes('field/edit')) {
      // 编辑页的参数较多需要保存下来,以便后续切换页面
      this.editPageUrl = location.href;
    }
  }

  currentModuleName = location.pathname.replace(/.*\/worksheet/, '/worksheet').split('/')[2];

  handleRedirect(modulename) {
    // TODO: 跳转逻辑待细化
    const { worksheetId, onBack } = this.props;
    const urlSet = {
      form: `/worksheet/form/edit/${worksheetId}`,
      formSet: `/worksheet/formSet/edit/${worksheetId}`,
      formApprovalSet: `/worksheet/formApprovalSet/edit/${worksheetId}`,
    };
    if (modulename === this.currentModuleName) {
      return;
    }
    if (this.currentModuleName === 'field') {
      onBack({
        redirectfn: () => {
          navigateTo(urlSet[modulename] || '');
        },
        desp: _l('当前表单有尚未保存的修改，是否需要保存表单设计并继续？'),
      });
    } else {
      if (modulename === 'field') {
        if (this.editPageUrl) {
          navigateTo(this.editPageUrl);
        } else {
          toEditWidgetPage({ sourceId: worksheetId }, false);
        }
      } else {
        navigateTo(urlSet[modulename] || '');
      }
    }
  }

  render() {
    const { worksheetName, onBack, showAiBtn, children } = this.props;
    return (
      <div className="worksheetConfigHeader">
        <div className="customHeadBox">
          <div className="editDetailWrap">
            <span className="goback pointer" onClick={onBack}>
              <i className="ming Icon icon icon-knowledge-return" />
            </span>
            <div onClick={onBack} className="worksheetConfigTitle overflow_ellipsis pointer">
              <span className="bold">{_l('正在编辑表单：')}</span>
              <span>{worksheetName}</span>
            </div>
          </div>
          <Tabs
            className="tabs"
            active={this.currentModuleName}
            tabs={[
              { value: 'field', text: _l('编辑字段') },
              { value: 'formApprovalSet', text: _l('审批流设置') },
              { value: 'formSet', text: _l('表单设置') },
              { value: 'form', text: _l('公开发布') },
            ]}
            onChange={tab => {
              this.handleRedirect(tab.value);
            }}
          />
          <div className="worksheetConfigActions">
            {showAiBtn && <WidgetAiRecommend {...this.props} />}
            {children}
          </div>
        </div>
      </div>
    );
  }
}
