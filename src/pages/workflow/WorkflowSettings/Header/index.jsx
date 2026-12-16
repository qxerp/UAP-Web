import React, { Component } from 'react';
import { connect } from 'react-redux';
import './index.less';
import cx from 'classnames';
import { Tooltip } from 'antd';
import WorkflowInfo from './WorkflowInfo';
import { updateProcess } from '../../redux/actions';
import process from '../../api/process';
import { Icon } from 'ming-ui';
import Confirm from 'ming-ui/components/Dialog/Confirm';
import { APP_TYPE } from '../enum';
import { getAppFeaturesPath } from 'src/util';
import Actions from './Actions';

const TABS_OPTS = [
  { tabIndex: 1, name: _l('流程') },
  { tabIndex: 3, name: _l('配置') },
  { tabIndex: 2, name: _l('历史') },
];

class Header extends Component {
  static defaultProps = {
    tabIndex: 1,
    switchTabs: () => {},
  };

  constructor(props) {
    super(props);
    this.state = {
      visible: false,
      publishErrorVisible: false,
      errorInfo: {},
      isProgressing: false,
      data: {},
      showApprovalFields: false,
      showApprovalDetail: false,
    };
  }
  /**
   * 修改流程基本信息
   */
  updateProcess = opts => {
    const { flowInfo } = this.props;

    this.props.dispatch(updateProcess(flowInfo.companyId, flowInfo.id, opts.name, opts.explain));
    this.setState({ visible: false });
  };

  /**
   * 返回
   */
  back = () => {
    const { workflowDetail, flowInfo } = this.props;
    let { onBack } = this.props;
    const { startEventId, flowNodeMap } = workflowDetail;
    const noSelectWorksheet =
      startEventId &&
      (flowNodeMap[startEventId].appType === APP_TYPE.SHEET || flowNodeMap[startEventId].appType === APP_TYPE.DATE) &&
      !flowNodeMap[startEventId].appId;

    if (!onBack) {
      onBack = () => {
        location.href = `${window.subPath || ''}/app/${flowInfo.relationId}/workflow${
          location.hash ? '?' + location.hash.replace('#', '') : ''
        }${(location.hash ? '&' : '?') + getAppFeaturesPath()}`;
      };
    }

    if (noSelectWorksheet) {
      Confirm({
        className: 'leaveWorkflowConfirm',
        title: _l('是否放弃保存工作流？'),
        description: _l('未设置触发方式的工作流将不会被保存'),
        okText: _l('放弃保存'),
        onOk: () => onBack(flowInfo.enabled),
      });
    } else {
      onBack(flowInfo.enabled);
    }
  };

  /**
   * 恢复
   */
  handleRestoreVisible = () => {
    const { flowInfo } = this.props;

    Confirm({
      title: _l('确定恢复到当前版本吗？'),
      description: _l('执行此操作后，流程将回滚到当前版本。您未发布的流程修改将会被清除，此操作无法撤回'),
      okText: _l('确定恢复'),
      onOk: () => {
        process.goBack({ processId: flowInfo.id }).then(() => {
          location.href = `${window.subPath || ''}/workflowedit/${flowInfo.parentId}`;
        });
      },
    });
  };

  render() {
    const { visible } = this.state;
    const { tabIndex, switchTabs, flowInfo } = this.props;

    return (
      <div className={cx('workflowSettingsHeader flexRow', { workflowReleaseHeader: flowInfo.parentId })}>
        <i className="icon-backspace Font20 ThemeColor3 workflowReturn" onClick={this.back} />
        <div className="flex relative w100 h100">
          <div className="flexColumn workflowHeaderDesc">
            <div className="Font17 ellipsis pointer" onClick={() => this.setState({ visible: true })}>
              {flowInfo.name}
            </div>
            <Tooltip placement="bottomLeft" title={flowInfo.explain || _l('添加流程说明...')}>
              <div className="Gray_9e ellipsis pointer Font12" onClick={() => this.setState({ visible: true })}>
                {flowInfo.explain || _l('添加流程说明...')}
              </div>
            </Tooltip>
          </div>
        </div>

        {TABS_OPTS.filter(item => flowInfo.startAppType !== APP_TYPE.APPROVAL_START || item.tabIndex !== 3).map(
          (item, i) => {
            return (
              <div
                key={i}
                className={cx('Font16 ThemeColor3 ThemeBorderColor3 workflowHeaderTab', {
                  active: tabIndex === item.tabIndex,
                  mRight60: TABS_OPTS.length - 1 === i,
                })}
                onClick={() => switchTabs(item.tabIndex)}
              >
                {item.name}
              </div>
            );
          },
        )}

        <div className="flex flexRow" style={{ justifyContent: 'flex-end' }}>
          {flowInfo.parentId ? (
            <div className="workflowReleaseBtnBox">
              <div className="workflowReleaseBtn">
                {_l('历史版本')}
                <span className="mLeft5">{createTimeSpan(flowInfo.lastPublishDate)}</span>
                <span data-tip={_l('恢复')}>
                  <Icon
                    className="Font18 mLeft10 White ThemeHoverColor3 pointer"
                    icon="restore2"
                    onClick={this.handleRestoreVisible}
                  />
                </span>
              </div>
            </div>
          ) : (
            <Actions
              switchTabs={switchTabs}
              toHistory={() => {
                switchTabs(2);
              }}
            />
          )}
        </div>

        {visible && (
          <WorkflowInfo
            onCancel={() => this.setState({ visible: false })}
            onOk={this.updateProcess}
            flowName={flowInfo.name}
            explain={flowInfo.explain}
          />
        )}
      </div>
    );
  }
}

export default connect(state => state.workflow)(Header);
