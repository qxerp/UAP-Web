import React, { Component } from 'react';
import cx from 'classnames';
import { CreateNode, NodeOperate } from '../components';
import { getFeatureStatus, buriedUpgradeVersionDialog } from 'src/util';
import { VersionProductType } from 'src/util/enum';
import _ from 'lodash';

export default class Api extends Component {
  constructor(props) {
    super(props);
  }

  isApiFeatureEnabled() {
    const companyId = _.get(this.props, 'flowInfo.companyId', this.props.companyId);

    return getFeatureStatus(companyId, VersionProductType.apiIntergrationNode) === '1';
  }

  /**
   * 渲染内容
   */
  renderContent() {
    const { item } = this.props;

    if (!item.appId) {
      return <div className="pLeft8 pRight8 blue">{_l('设置此节点')}</div>;
    }

    if (item.appId && !item.appName) {
      return (
        <div className="pLeft8 pRight8 yellow">
          <i className="icon-workflow_error Font18 mRight5" />
          {_l('API已删除')}
        </div>
      );
    }

    return (
      <div className="pLeft8 pRight8 flexRow" style={{ alignItems: 'center' }}>
        <div className="ellipsis">
          <span className="Gray_9e">{_l('调用API')}：</span>
          {item.appName}
        </div>
        <i className="mLeft5 icon-task-new-detail Font12 ThemeColor3 ThemeHoverColor2" onMouseDown={this.openApi} />
        <div className="flex" />
      </div>
    );
  }

  openApi = evt => {
    if (!this.isApiFeatureEnabled()) {
      buriedUpgradeVersionDialog(_.get(this.props, 'flowInfo.companyId', this.props.companyId), VersionProductType.apiIntergrationNode);
      return;
    }

    const { item } = this.props;

    evt.stopPropagation();
    window.open(`${window.subPath || ''}/integrationApi/${item.appId}`);
  };

  render() {
    const { processId, item, disabled, selectNodeId, openDetail, isSimple } = this.props;
    const hasApiFeature = this.isApiFeatureEnabled();
    const isDisabled = disabled || !hasApiFeature;

    return (
      <div className="flexColumn">
        <section className="workflowBox" data-id={item.id}>
          <div
            className={cx(
              'workflowItem',
              { workflowItemDisabled: isDisabled },
              { errorShadow: item.appId && !item.appName },
              { active: selectNodeId === item.id },
            )}
            onMouseDown={() => !isDisabled && openDetail(processId, item.id, item.typeId)}
          >
            <div className="workflowAvatars flexRow">
              <i className={cx('workflowAvatar icon-api', item.appId ? 'BGBlueAsh' : 'BGGray')} />
            </div>
            <NodeOperate nodeClassName="BGBlueAsh" {...this.props} />
            <div className="workflowContent Font13">
              {isSimple ? <span className="pLeft8 pRight8 Gray_9e">{_l('加载中...')}</span> : this.renderContent()}
            </div>
          </div>
          <CreateNode {...this.props} />
        </section>
      </div>
    );
  }
}
