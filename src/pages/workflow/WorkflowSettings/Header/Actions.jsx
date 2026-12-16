import React, { Component, Fragment } from 'react';
import { connect } from 'react-redux';
import './index.less';
import { Popover } from 'antd';
import { updatePublishState } from '../../redux/actions';
import process from '../../api/process';
import Switch from '../../components/Switch';
import { Button, Icon, Checkbox } from 'ming-ui';
import DialogBase from 'ming-ui/components/Dialog/DialogBase';
import Confirm from 'ming-ui/components/Dialog/Confirm';
import PublishErrorDialog from '../../components/PublishErrorDialog';
import { APP_TYPE, NODE_TYPE } from '../enum';
import { selectRecord } from 'src/components/recordCardListDialog';
import sheetAjax from 'src/api/worksheet';
import systemFieldsPNG from './images/systemFields.png';
import flowPNG from './images/flow.png';
import _ from 'lodash';
import moment from 'moment';
import copy from 'copy-to-clipboard';
import {
  formatWorkflowExecutionErrorForCopy,
  normalizeWorkflowExecutionError,
} from './workflowExecutionError';
import { localizedReactText } from 'src/util/localizedReactText';

class Actions extends Component {
  static defaultProps = {};

  constructor(props) {
    super(props);
    this.state = {
      showPublishDialog: false,
      publishErrorVisible: false,
      errorInfo: {},
      isProgressing: false,
      executionError: null,
      data: {},
      showApprovalFields: false,
      showApprovalDetail: false,
    };
  }

  /**
   * 开启关闭流程
   */
  switchStatus = () => {
    const { flowInfo } = this.props;
    this.publishOrCloseFlow(!flowInfo.enabled);
  };

  /**
   * 发布或关闭工作流
   */
  publishOrCloseFlow = (isPublish = true) => {
    const { flowInfo, worksheetInfo } = this.props;
    const unpublished = !flowInfo.lastPublishDate;

    this.props.dispatch(updatePublishState({ pending: true }));

    process
      .publish({ isPublish, processId: flowInfo.id })
      .then(result => {
        // 关闭
        if (!isPublish) {
          this.props.dispatch(updatePublishState({ pending: false, enabled: false }));
        } else {
          if (result.isPublish) {
            this.props.dispatch(
              updatePublishState({
                pending: false,
                enabled: true,
                publish: true,
                lastPublishDate: moment().format('YYYY-MM-DD HH:mm:ss'),
                publishStatus: 2,
                startAppId: result.process.startNode.appId,
              }),
            );

            // 未发布
            if (unpublished) {
              if (worksheetInfo && result.apps.length === 0) {
                // 从审批流发布的情况
                result.apps.push({
                  name: worksheetInfo.name,
                  id: worksheetInfo.worksheetId,
                });
              }
              setTimeout(() => {
                this.setState({ showPublishDialog: true, data: result });
              }, 300);
            }
          } else {
            this.props.dispatch(updatePublishState({ pending: false }));
            this.setState({ publishErrorVisible: true, errorInfo: result });
          }
        }
      })
      .fail(state => {
        this.props.dispatch(updatePublishState({ state, pending: false }));
      });
  };
  /**
   * 渲染执行按钮
   */
  renderActionBtn() {
    const { isProgressing } = this.state;
    const { flowInfo } = this.props;
    const TEXT = {
      [APP_TYPE.LOOP]: {
        tip: _l('立即触发一条流程，执行时间即为系统的当前时间'),
      },
      default: {
        tip: _l('手动选择一条数据源，立即触发一条流程'),
      },
    };
    const btnText = TEXT[flowInfo.startAppType === APP_TYPE.LOOP ? APP_TYPE.LOOP : 'default'];

    if (
      flowInfo.publishStatus === 2 &&
      flowInfo.enabled &&
      _.includes(
        [APP_TYPE.SHEET, APP_TYPE.LOOP, APP_TYPE.DATE, APP_TYPE.CUSTOM_ACTION, APP_TYPE.APPROVAL_START],
        flowInfo.startAppType,
      )
    ) {
      return (
        <span
          className="workflowAction ThemeHoverColor3 ThemeHoverBorderColor3 workflowDetailTipsWidth"
          data-tip={btnText.tip}
          onClick={this.action}
        >
          {isProgressing ? _l('执行中...') : _l('立即执行%03000')}
        </span>
      );
    }

    return null;
  }

  /**
   * 立即执行
   */
  action = () => {
    const { flowInfo, tabIndex, workflowDetail } = this.props;
    const { isProgressing } = this.state;
    const actionProcess = sourceId => {
      const { flowNodeMap } = workflowDetail;
      let showSendModeDialog = this.hasTodoNode(flowNodeMap);
      const execFunc = (debugEvents = []) => {
        this.setState({ isProgressing: true });

        process
          .startProcessById(
            { processId: flowInfo.id, sourceId, debugEvents },
            { silent: true, preserveServerError: true },
          )
          .then(result => {
            if (result) {
              alert(_l('执行成功'));
            }
          })
          .fail(error => {
            this.setState({ executionError: normalizeWorkflowExecutionError(error) });
          })
          .always(() => {
            this.setState({ isProgressing: false });
            // 手动刷新一下历史数据
            if (tabIndex === 2) {
              document.getElementById('historyRefresh') && document.getElementById('historyRefresh').click();
            }
          });
      };

      // 检测审批流中的待办节点
      Object.keys(flowNodeMap).forEach(key => {
        if (flowNodeMap[key].typeId === NODE_TYPE.APPROVAL_PROCESS) {
          if (this.hasTodoNode(flowNodeMap[key].processNode.flowNodeMap)) {
            showSendModeDialog = true;
          }
        }
      });

      if (showSendModeDialog) {
        Confirm({
          width: 560,
          className: 'actionProcessDialog',
          title: _l('待办、通知发送方式'),
          description: (
            <div>
              <p className="Gray">
                {_l('点击【发给我自己测试】时，实际执行人不收到消息，由我作为节点的执行人进行测试。')}
              </p>
              <p>
                •
                <span className="mLeft5">
                  {/* {_l('包含待办节点（审批、填写、抄送），通知节点（站内消息、短信、邮件）。')} */}
                  {_l('包含待办节点（审批、填写、抄送）。')}
                </span>
              </p>
              {/* <p>
                •<span className="mLeft5">{_l('短信、邮件将发送给我的账号绑定的手机、邮箱测试。')}</span>
              </p> */}
              {/* <p>
                •
                <span className="mLeft5">
                  {_l(
                    '暂时仅主流程中的节点支持此功能。引用的子流程、PBP中的节点仍为实际执行人，可 单独去测试这些节点。',
                  )}
                </span>
              </p> */}
            </div>
          ),
          okText: _l('发给实际执行人'),
          cancelText: _l('发给我自己测试'),
          cancelType: 'primary',
          onlyClose: true,
          onOk: execFunc,
          onCancel: () => {
            execFunc([1, 2, 3]);
          },
        });
      } else {
        execFunc();
      }
    };

    if (isProgressing) return false;

    if (
      _.includes(
        [APP_TYPE.SHEET, APP_TYPE.DATE, APP_TYPE.CUSTOM_ACTION, APP_TYPE.APPROVAL_START],
        flowInfo.startAppType,
      )
    ) {
      selectRecord({
        canSelectAll: false,
        pageSize: 25,
        multiple: false,
        singleConfirm: true,
        relateSheetId: flowInfo.startAppId,
        onText: _l('开始测试'),
        onOk: selectedRecords => {
          actionProcess(selectedRecords[0].rowid);
        },
      });
    } else {
      actionProcess();
    }
  };

  locateExecutionErrorNode = () => {
    const { executionError } = this.state;
    if (!executionError || !executionError.nodeId) return;

    this.setState({ executionError: null });
    this.props.switchTabs(1);
    setTimeout(() => {
      const node = $('.workflowBox[data-id]')
        .filter((index, item) => $(item).attr('data-id') === executionError.nodeId)
        .get(0);
      if (!node) {
        alert(_l('未能定位失败节点，请根据节点名称手动检查'), 2);
        return;
      }
      node.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      $(node).find('.workflowItem').first().trigger('mousedown');
    }, 100);
  };

  renderExecutionErrorDialog() {
    const { executionError } = this.state;
    if (!executionError) return null;

    return (
      <DialogBase visible width={600}>
        <div className="workflowExecutionErrorDialog">
          <div className="workflowExecutionErrorIcon">
            <Icon icon="error1" />
          </div>
          <div className="Font20 bold">{_l('流程执行失败')}</div>
          <div className="Gray_75 mTop8">{_l('请根据以下信息调整流程配置后重新执行')}</div>

          <div className="workflowExecutionErrorContent">
            {!!executionError.nodeName && (
              <div className="workflowExecutionErrorRow">
                <span>{_l('失败节点')}</span>
                <b>{executionError.nodeName}</b>
              </div>
            )}
            <div className="workflowExecutionErrorRow">
              <span>{_l('错误原因')}</span>
              <b className="Red">{executionError.reason}</b>
            </div>
            <div className="workflowExecutionErrorSuggestion">
              <div className="bold mBottom6">{_l('修改建议')}</div>
              <div>{executionError.suggestion}</div>
            </div>
            <details className="workflowExecutionErrorDetail">
              <summary>{_l('查看错误详情')}</summary>
              <div className="mTop8">{_l('错误码')}：{executionError.code}</div>
              {!!executionError.nodeId && <div>{_l('节点 ID')}：{executionError.nodeId}</div>}
              {!!executionError.detail && <div>{executionError.detail}</div>}
            </details>
          </div>

          <div className="workflowExecutionErrorActions">
            <Button type="link" onClick={() => this.setState({ executionError: null })}>
              {_l('关闭')}
            </Button>
            <Button
              type="link"
              onClick={() => {
                copy(formatWorkflowExecutionErrorForCopy(executionError));
                alert(_l('错误详情已复制'));
              }}
            >
              {_l('复制错误详情')}
            </Button>
            {!!executionError.nodeId && (
              <Button onClick={this.locateExecutionErrorNode}>{_l('定位并修改节点')}</Button>
            )}
          </div>
        </div>
      </DialogBase>
    );
  }

  /**
   * 渲染发布成功弹层
   */
  renderPublishDialog() {
    const { showPublishDialog, data, showApprovalFields, showApprovalDetail } = this.state;
    const { toHistory } = this.props;

    if (!showPublishDialog) return null;

    return (
      <DialogBase visible width={640}>
        <div className="publishSuccessDialog">
          <div className="publishSuccessImg" />

          {!data.apps.length ? (
            <Fragment>
              <div className="Font20 mTop35">{_l('太棒了！流程已自动化运行')}</div>
              <div className="Font14 mTop25 Gray_75">{_l('你再一次为大家节省时间提升了工作效率！')}</div>
              <div className="Font14 mTop15 Gray_75">
                {localizedReactText(_l('一段时间后，你就可以在%0中看到进入流程的数据和详细的运行状态了'), [
                  <span key="history" className="mLeft5 mRight5 ThemeColor3 ThemeHoverColor2 pointer publishDialogOpenHistory" onClick={() => {
                    this.setState({ showPublishDialog: false });
                    if (_.isFunction(toHistory)) toHistory();
                  }}>
                    {_l('历史')}
                  </span>,
                ])}
              </div>
              <Button size="large" onClick={() => this.setState({ showPublishDialog: false })} className="mTop40">
                {_l('我知道了')}
              </Button>
            </Fragment>
          ) : (
            <Fragment>
              <div className="Font20 mTop35">{_l('流程已成功发布！')}</div>
              <div className="Font14 mTop25 bold">
                {_l('是否为%0开启审批功能项', data.apps.map(item => `“${item.name}”`).join('、'))}
              </div>

              <div className="mTop30 flexRow w100 alignItemsCenter justifyContentCenter">
                <Checkbox
                  className="mRight5"
                  checked={showApprovalFields}
                  text={_l('在视图上显示审批系统字段')}
                  onClick={checked => this.setState({ showApprovalFields: !checked })}
                />
                {/* <Popover
                  title={null}
                  arrowPointAtCenter={true}
                  placement="bottomLeft"
                  content={<img width={500} src={systemFieldsPNG} />}
                >
                  <Icon type="workflow_help" className="Font16 Gray_9e" />
                </Popover> */}
              </div>
              <div className="mTop15 flexRow w100 alignItemsCenter justifyContentCenter">
                <Checkbox
                  className="mRight5"
                  checked={showApprovalDetail}
                  text={_l('打开记录时显示审批流转详情')}
                  onClick={checked => this.setState({ showApprovalDetail: !checked })}
                />
                {/* <Popover
                  title={null}
                  arrowPointAtCenter={true}
                  placement="bottomLeft"
                  content={<img width={500} src={flowPNG} />}
                >
                  <Icon type="workflow_help" className="Font16 Gray_9e" />
                </Popover> */}
              </div>
              <Button
                size="large"
                onClick={() => {
                  const switchList = [];

                  if (showApprovalFields) {
                    switchList.push({ state: true, type: 40, roleType: 0 });
                  }

                  if (showApprovalDetail) {
                    switchList.push({ state: true, type: 41, roleType: 0 });
                  }

                  if (switchList.length) {
                    data.apps.forEach(({ id }) => {
                      sheetAjax.batchEditSwitch({ worksheetId: id, switchList }).then(result => {
                        if (!result) {
                          alert(_l('修改失败，请稍后再试！'), 2);
                        }
                      });
                    });
                  }

                  this.setState({ showPublishDialog: false, showApprovalFields: false, showApprovalDetail: false });
                }}
                className="mTop40"
              >
                {_l('确定')}
              </Button>
            </Fragment>
          )}
        </div>
      </DialogBase>
    );
  }

  /**
   * 是否有待办节点
   */
  hasTodoNode(flowNodeMap) {
    let showSendModeDialog = false;

    Object.keys(flowNodeMap).forEach(key => {
      if (
        _.includes(
          [NODE_TYPE.WRITE, NODE_TYPE.APPROVAL, NODE_TYPE.CC, NODE_TYPE.MESSAGE, NODE_TYPE.EMAIL, NODE_TYPE.NOTICE],
          flowNodeMap[key].typeId,
        )
      ) {
        showSendModeDialog = true;
      }
    });

    return showSendModeDialog;
  }

  render() {
    const { publishErrorVisible, errorInfo } = this.state;
    const { flowInfo } = this.props;

    return (
      <Fragment>
        {this.renderActionBtn()}
        <Switch
          disabledClose={flowInfo.startAppType === APP_TYPE.APPROVAL_START && flowInfo.startTriggerId && flowInfo.enabled}
          status={flowInfo.enabled ? 'active' : 'close'}
          pending={!!flowInfo.pending}
          isRefresh={flowInfo.publishStatus === 1 && flowInfo.enabled}
          isNew={!flowInfo.publish}
          switchStatus={this.switchStatus}
          publishFlow={this.publishOrCloseFlow}
          refreshPublish={this.publishOrCloseFlow}
        />
        {publishErrorVisible && (
          <PublishErrorDialog
            info={errorInfo}
            onOk={() => {
              this.props.switchTabs(1);
              this.setState({ publishErrorVisible: false });
              this.errorNodeCenter();
            }}
            onCancel={() => this.setState({ publishErrorVisible: false })}
          />
        )}

        {this.renderPublishDialog()}
        {this.renderExecutionErrorDialog()}
      </Fragment>
    );
  }
}

export default connect(state => state.workflow)(Actions);
