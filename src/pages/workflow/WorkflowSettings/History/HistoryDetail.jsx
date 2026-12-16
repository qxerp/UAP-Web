import React, { Component, Fragment, useState } from 'react';
import { string, func, bool } from 'prop-types';
import cx from 'classnames';
import { Icon, LoadDiv, Dialog } from 'ming-ui';
import { Checkbox } from 'antd';
import UserHead from 'src/components/userHead/userHead';
import styled from 'styled-components';
import HistoryStatus from './HistoryStatus';
import NodeIcon from './NodeIcon';
import api from '../../api/instance';
import {
  FLOW_STATUS,
  NODE_STATUS,
  FLOW_FAIL_REASON,
  STATUS2COLOR,
  NODE_TYPE,
  ACTION_TYPE,
  COUNTER_TYPE,
} from './config';
import instanceVersion from '../../api/instanceVersion';
import process from '../../api/process';
import _ from 'lodash';
import moment from 'moment';
import { OPERATION_TYPE } from '../enum';
import { isHistoryReadOnly, mergeHistoryPage, isImportedHistoryId } from './historyPaging';

const AdjustAssigneeWrap = styled.div`
  .original {
    padding-right: 10px;
    border-right: 1px solid #dddddd;
  }
  .accountWrap {
    padding: 5px;
    margin-bottom: 5px;
    border-radius: 3px;
    &:hover {
      background-color: #f5f5f5;
    }
    &.locked {
      cursor: default;
      &:hover {
        background-color: transparent;
      }
    }
  }
`;

function assigneeAccountId(work) {
  const accountId = _.get(work, 'workItemAccount.accountId');
  if (!accountId || accountId === 'user-undefined') return '';
  if (String(work.operation || '').toLowerCase() === 'reassign') return '';
  return accountId;
}

function isCountersignWork(work) {
  if (!work) return false;
  const kind = Number(work.countersignType);
  if (_.includes([1, 2, 4], kind)) return true;
  return !!work.countersign;
}

function pendingAssigneeItems(item) {
  return (item.workItems || []).filter(work => assigneeAccountId(work) && !work.operationTime);
}

function actedAssigneeItems(item) {
  if (!isCountersignWork(item)) return [];
  return (item.workItems || []).filter(work => assigneeAccountId(work) && !!work.operationTime);
}

function AdjustAssigneeDialog(props) {
  const { visible, projectId, work, onCancel, onOk } = props;
  const currentWorkItems = pendingAssigneeItems(work || {});
  const actedItems = actedAssigneeItems(work || {});
  const actedAccountIds = actedItems.map(item => item.workItemAccount.accountId);
  const [selectAccountIds, setSelectAccountIds] = useState(currentWorkItems.map(item => item.workItemAccount.accountId));
  const [newAccounts, setNewAccounts] = useState([]);

  const handleAddAccount = () => {
    import('src/components/dialogSelectUser/dialogSelectUser').then(dialogSelectUser => {
      dialogSelectUser.default({
        showMoreInvite: false,
        overlayClosable: false,
        SelectUserSettings: {
          projectId,
          filterAccountIds: (work.workItems || [])
            .map(item => _.get(item, 'workItemAccount.accountId'))
            .filter(id => id && id !== 'user-undefined'),
          callback: users => {
            setNewAccounts(users || []);
          },
        },
      });
    });
  };

  return (
    <Dialog
      visible={visible}
      width={640}
      title={_l('调整负责人')}
      description={_l('移除尚未进行操作的负责人，添加新的成员。会签中已审批的成员不能移除；本次调整只对当前流程生效')}
      onCancel={onCancel}
      onOk={() => {
        const ids = actedAccountIds.concat(selectAccountIds, newAccounts.map(account => account.accountId));
        onOk(_.uniq(ids.filter(Boolean)));
      }}
    >
      <AdjustAssigneeWrap className="flexRow">
        <div className="flex original">
          {!!actedItems.length && (
            <Fragment>
              <div className="bold mBottom5 pLeft5">{_l('已审批')}</div>
              {actedItems.map(item => (
                <div className="accountWrap locked flexRow valignWrapper" key={item.workItemAccount.accountId}>
                  <Checkbox className="flexRow" checked disabled />
                  <div className="flexRow valignWrapper mLeft15">
                    <UserHead
                      size={28}
                      user={{ userHead: item.workItemAccount.avatar, accountId: item.workItemAccount.accountId }}
                    />
                    <div className="mLeft12">{item.workItemAccount.fullName}</div>
                    <div className="mLeft8 Gray_9e">{_l('已审批')}</div>
                  </div>
                </div>
              ))}
            </Fragment>
          )}
          {!!currentWorkItems.length && (
            <div
              className="flexRow valignWrapper pointer pLeft5 pRight5 mBottom5"
              onClick={() => {
                if (selectAccountIds.length === currentWorkItems.length) {
                  setSelectAccountIds([]);
                } else {
                  setSelectAccountIds(currentWorkItems.map(item => item.workItemAccount.accountId));
                }
              }}
            >
              <Checkbox className="flexRow bold" checked={selectAccountIds.length === currentWorkItems.length} />
              <div className="bold mLeft15">{`${_l('原负责人')}${
                selectAccountIds.length ? `(${selectAccountIds.length})` : ''
              }`}</div>
            </div>
          )}
          {currentWorkItems.map(item => (
            <div
              key={item.workItemAccount.accountId}
              className="accountWrap flexRow valignWrapper pointer"
              onClick={() => {
                const accountId = item.workItemAccount.accountId;
                if (selectAccountIds.includes(accountId)) {
                  setSelectAccountIds(selectAccountIds.filter(id => id !== accountId));
                } else {
                  setSelectAccountIds(selectAccountIds.concat(accountId));
                }
              }}
            >
              <Checkbox className="flexRow" checked={selectAccountIds.includes(item.workItemAccount.accountId)} />
              <div className="flexRow valignWrapper mLeft15">
                <UserHead
                  size={28}
                  user={{ userHead: item.workItemAccount.avatar, accountId: item.workItemAccount.accountId }}
                />
                <div className="mLeft12">{item.workItemAccount.fullName}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex mLeft15">
          <div className="bold mBottom5">{`${_l('新增负责人')}${newAccounts.length ? `(${newAccounts.length})` : ''}`}</div>
          {newAccounts.map(account => (
            <div className="accountWrap flexRow valignWrapper" key={account.accountId}>
              <UserHead size={28} user={{ userHead: account.avatar, accountId: account.accountId }} />
              <div className="mLeft10 flex">{account.fullname || account.fullName}</div>
              <Icon
                icon="close"
                className="Gray_9e Font16 pointer"
                onClick={() => setNewAccounts(newAccounts.filter(item => item.accountId !== account.accountId))}
              />
            </div>
          ))}
          <div className="valignWrapper Gray_bd mTop10 pointer pAll5" onClick={handleAddAccount}>
            <div className="addWrap valignWrapper">
              <Icon className="Font28" icon="task-add-member-circle" />
            </div>
            <div className="mLeft10">{_l('添加负责人')}</div>
          </div>
        </div>
      </AdjustAssigneeWrap>
    </Dialog>
  );
}

export default class HistoryDetail extends Component {
  static propTypes = {
    id: string,
    onClick: func,
  };

  static defaultProps = {
    onClick: () => {},
  };

  state = {
    data: {},
    isRetry: false,
    processInfo: {},
    adjustWork: null,
    adjusting: false,
    historyLoading: false,
    historyError: false,
  };

  retryPosition = '';
  historyRequestID = 0;
  historyPagePending = false;

  componentWillMount() {
    this.getData();
    this.getProcessPublish();
  }

  componentWillUnmount() {
    this.historyUnmounted = true;
    this.historyRequestID += 1;
  }

  componentDidUpdate(previousProps) {
    if (previousProps.id !== this.props.id) {
      this.historyPagePending = false;
      this.setState({ data: {}, processInfo: {}, adjustWork: null });
      this.getData();
      this.getProcessPublish();
    }
  }

  getData = (activityCursor = '') => {
    const { id } = this.props;
    if (!id || (activityCursor && this.historyPagePending)) return;
    const requestID = ++this.historyRequestID;
    this.historyPagePending = true;
    this.setState({ historyLoading: true, historyError: false });
    api.getHistoryDetail({ instanceId: id, activityCursor }, { isIntegration: location.href.indexOf('integration') > -1 }).then(
      data => {
        if (this.historyUnmounted || requestID !== this.historyRequestID || id !== this.props.id) return;
        this.historyPagePending = false;
        if (!data || (data.id || data.instanceId) !== id) {
          this.setState({ historyLoading: false, historyError: true });
          return;
        }
        this.setState(state => ({ data: activityCursor ? mergeHistoryPage(state.data, data) : data, historyLoading: false }));
      },
      () => {
        if (this.historyUnmounted || requestID !== this.historyRequestID) return;
        this.historyPagePending = false;
        this.setState({ historyLoading: false, historyError: true });
      },
    );
  };

  getProcessPublish = () => {
    const { id } = this.props;
    if (isImportedHistoryId(id)) return;

    process.getProcessPublish({ instanceId: id }).then(res => {
      if (!this.historyUnmounted && id === this.props.id) this.setState({ processInfo: res });
    }, () => {});
  };

  renderOperationInfo = (item, isLast) => {
    const { cause, causeMsg, causeAccount } = this.state.data.instanceLog || {};
    const {
      flowNode = {},
      workItems = [],
      countersign,
      countersignType,
      status,
      log = {},
      sourceId,
      scheduleActions,
      notificationSkipReason,
      updateLogs,
      updateWorks,
    } = item;

    if (!sourceId && log.executeType === 2) {
      return <div className="Gray_75">{_l('跳过')}</div>;
    }

    if (cause === 7777 && status === 3 && causeAccount) {
      return <div className="personDetail flex Gray_75 flexRow">{_l('管理员：%0 中止', causeAccount.fullName)}</div>;
    }

    const { type, appType } = flowNode;
    const names = workItems
      .filter(item => String(item.operation || '').toLowerCase() !== 'reassign')
      .map(item => {
        const { workItemAccount, workItemLog } = item;
        if (workItemLog && workItemAccount) {
          return { name: workItemAccount.fullName, action: workItemLog.action, target: workItemLog.actionTargetName };
        }
        if (workItemAccount) {
          return {
            name:
              type === 0 && workItemAccount.accountId === 'user-undefined' ? _l('发起人为空') : workItemAccount.fullName,
          };
        }
      });

    const isApproval = appType === 9 && type === 0;
    const ERROR_LABELS = {
      102: _l('发送邮件，'),
    };

    return (
      <Fragment>
        {updateLogs &&
          Object.keys(updateLogs).map(key => (
            <div key={key} className="overrule mBottom12">
              {ERROR_LABELS[key]}
              {FLOW_FAIL_REASON[updateLogs[key].cause] || updateLogs[key].causeMsg}
            </div>
          ))}

        {!!(updateWorks || {})[OPERATION_TYPE.BEFORE] && (
          <div className="breakAll mBottom12 Gray_75">{_l('审批前更新了记录')}</div>
        )}

        {countersign && _.includes([1, 2, 4], countersignType) && (
          <div className="breakAll mBottom12 Gray_75">
            <span>{_l('开始审批')}</span>
            <span>(</span>
            <span>{_l('会签：')}</span>
            <span>{COUNTER_TYPE[countersignType]}</span>
            <span>)</span>
          </div>
        )}

        <div className="personDetail flex Gray_75 flexRow">
          {(_.includes([0, 3, 4, 5, 27], type) || isApproval) && (
            <Fragment>
              <div className="personInfo inlineFlexRow">
                <span>
                  {isApproval ? _l('发起人：') : type === 0 ? _l('触发者：') : _l('%0人：', NODE_TYPE[type].text)}
                </span>
                {type === 27 && notificationSkipReason === 'no_recipients' && <span>{_l('无通知人，已跳过发送')}</span>}
                {names.map(
                  (item, index) =>
                    item && (
                      <span className={cx({ overrule: item.action === 5 })} key={index}>
                        {item.name}
                        {index < names.length - 1 && '、'}
                      </span>
                    ),
                )}

                {scheduleActions && !!scheduleActions.length && (
                  <div>
                    <span>{_l('提醒人：')}</span>
                    {scheduleActions.map((item, i) =>
                      item.accounts.map((obj, j) => (
                        <Fragment key={`${i}-${j}`}>
                          <span>{obj.fullName}</span>
                          <span className="Gray_9e">({moment(item.executeTime).format('MM-DD HH:mm')})</span>
                          {(i !== scheduleActions.length - 1 || j !== item.accounts.length - 1) && <span>、</span>}
                        </Fragment>
                      )),
                    )}
                  </div>
                )}
              </div>
              {_.includes([4, 5], status) && !countersign && isLast && (
                <div className={NODE_STATUS[status].status}>
                  {cause === 7777 && flowNode.name ? _l('过期自动中止') : FLOW_FAIL_REASON[cause] || causeMsg}
                </div>
              )}
            </Fragment>
          )}
        </div>

        {!countersign ||
          (!_.includes([1, 2, 4], countersignType) &&
            names.map((item, key) => {
              if (item) {
                const { action, target } = item;
                if (!action) return <div key={key} />;
                return _.includes([2, 8, 16], action) ? (
                  <div key={key} className="actionDetail flexRow Gray_75">
                    <div className="actionType">{_l('%0：', ACTION_TYPE[action].text)}</div>
                    {target && <div className="actionTarget">{target}</div>}
                  </div>
                ) : (
                  <div key={key} />
                );
              }
            }))}

        {!!updateWorks && (
          <Fragment>
            {!!updateWorks[OPERATION_TYPE.PASS] && <div className="info Gray_75">{_l('通过后更新了记录')}</div>}
            {!!updateWorks[OPERATION_TYPE.OVERRULE] && <div className="info Gray_75">{_l('否决后更新了记录')}</div>}
            {!!updateWorks[OPERATION_TYPE.RETURN] && <div className="info Gray_75">{_l('退回后更新了记录')}</div>}
            {!!updateWorks[OPERATION_TYPE.ADD_OPERATION] && (
              <div className="info Gray_75">{_l('新增节点操作明细')}</div>
            )}
          </Fragment>
        )}
      </Fragment>
    );
  };

  renderSubProcess(item) {
    if (!item || !item.flowNode || !item.flowNode.subProcessId) return null;

    return (
      <span
        className="ThemeColor3 ThemeHoverColor2 pointer"
        onClick={() => window.open(`/workflowedit/${item.flowNode.subProcessId}/2/${item.workId}_${item.instanceId}`)}
      >
        {_l('查看详情')}
      </span>
    );
  }

  renderRetryBtn(retryPosition) {
    const { data, isRetry } = this.state;
    if (isHistoryReadOnly(data)) return null;
    const { logs } = data;
    const showRetry = _.includes([3, 4], data.status);
    const showSuspend = data.status === 1;

    if (showRetry || showSuspend) {
      return (
        <div
          className={cx(
            'historyDetailRetry',
            isRetry ? 'historyDetailRetryDisabled' : 'ThemeHoverColor2 ThemeHoverBorderColor2',
          )}
          data-tip={showRetry ? _l('从失败或中止的节点处开始重试') : _l('中止流程')}
          onClick={e => {
            e.stopPropagation();

            this.retryPosition = retryPosition;
            this.operationInstance(showRetry ? instanceVersion.resetInstance : instanceVersion.endInstance);
          }}
        >
          {showRetry ? (
            <Fragment>
              <Icon className="Font14 mRight3" icon="refresh1" />
              {_l('重试')}
              {!!logs.length && '#' + logs.length}
            </Fragment>
          ) : (
            <Fragment>
              <Icon className="Font14 mRight3" icon="block" />
              {_l('中止')}
            </Fragment>
          )}
        </div>
      );
    }

    return null;
  }

  canAdjustAssignees = item => {
    const { data } = this.state;
    if (isHistoryReadOnly(data)) return false;
    if (data.status !== 1 || item.endDate) return false;
    const type = _.get(item, 'flowNode.type');
    return _.includes([3, 4], type) && pendingAssigneeItems(item).length > 0;
  };

  submitAdjustAssignees = ids => {
    const { adjustWork, adjusting } = this.state;
    if (adjusting || !adjustWork) return;
    if (!ids.length) {
      alert(_l('请至少保留或添加一位负责人'));
      return;
    }
    this.setState({ adjusting: true });
    api
      .operation({
        id: this.props.id,
        workId: adjustWork.workId || adjustWork.id,
        operationType: 14,
        forwardAccountId: ids.join(','),
      })
      .then(
        result => {
          if (result) {
            alert(_l('操作成功'));
            this.setState({ adjustWork: null, adjusting: false });
            this.getData();
            return;
          }
          this.setState({ adjusting: false });
        },
        () => this.setState({ adjusting: false }),
      );
  };

  operationInstance = ajax => {
    if (isHistoryReadOnly(this.state.data)) return;
    const { isRetry } = this.state;
    const { id } = this.props;

    if (isRetry) return;

    this.setState({ isRetry: true });

    ajax({ instanceId: id }).then(data => {
      this.setState({ data, isRetry: false });
    });
  };

  renderTemplateInfo = item => {
    return <div className="info">{(item.workItems || []).map(o => o.opinion).join('、')}</div>;
  };

  render() {
    const { data, isRetry, processInfo, adjustWork, adjusting, historyLoading, historyError } = this.state;
    if (_.isEmpty(data) && historyError) return <div className="TxtCenter pAll20 ThemeColor3 pointer" onClick={() => this.getData()}>{_l('加载失败，点击重试')}</div>;
    if (_.isEmpty(data)) return <LoadDiv />;

    const { onClick } = this.props;
    const { works = [], title, createDate, instanceLog = {}, completeType } = data;
    const { cause, nodeName, causeMsg } = instanceLog;
    const { status } = FLOW_STATUS[data.status] || {};
    const { color, bgColor } = STATUS2COLOR[status] || {};
    const firstFlowNode = _.get(_.find(works, item => item && item.flowNode), 'flowNode', {});

    return (
      <div className="historyDetailWrap">
        <div className="header" onClick={onClick}>
          <Icon icon="backspace" className="Font20 Gray_9e" />
          <span className="backText Font15">{_l('返回')}</span>
        </div>
        <div className="detailContent">
          <div className={cx('itemInfo', status)} style={{ backgroundColor: bgColor }}>
            {isRetry && this.retryPosition === 'header' && <div className="workflowRetryLoading" />}
            <HistoryStatus statusCode={data.status} size={44} color={color} textSize={18} />
            <div className="title flex mRight15">
              <div className="overflow_ellipsis Font18">
                {_l('数据：') +
                  (firstFlowNode.appType === 17 ? title || _l('输入参数') : title || '')}
              </div>
              {data.sourceKind === 'flowable-history' && (
                <div className="Gray_75 Font12 mTop5">{_l('旧版流程历史 · 只读')}</div>
              )}
              <div style={{ color }}>
                {cause
                  ? cause === 40007
                    ? FLOW_FAIL_REASON[cause]
                    : !nodeName
                    ? FLOW_FAIL_REASON[cause] || causeMsg
                    : `${_l('节点: ')} ${nodeName}, ${
                        cause === 7777 ? _l('过期自动中止') : FLOW_FAIL_REASON[cause] || causeMsg
                      }`
                  : ''}
              </div>
            </div>
            <div className="time">
              <div className="Font15 Gray_75">{createDate}</div>
              {this.renderRetryBtn('header')}
            </div>
          </div>
          <div className="logWrap">
            <div className="logTitle Font16 Gray_75 flexRow" style={{ alignItems: 'center' }}>
              <div className="flex">{_l('日志')}{data.archived && <span className="Font13 mLeft10">{_l('已归档（只读）')}</span>}</div>
              {!_.isEmpty(processInfo) && (
                <div className="Font13 Normal">
                  {_l('版本：%0', moment(processInfo.lastPublishDate).format('YYYY-MM-DD HH:mm'))}
                  <span
                    className="mLeft5 ThemeColor3 ThemeHoverColor2 pointer"
                    onClick={() => {
                      window.open(`${window.subPath || ''}/workflowedit/${processInfo.id}`);
                      // location.href = `${window.subPath || ''}/workflowedit/${processInfo.id}`;
                    }}
                  >
                    {_l('详情')}
                  </span>
                </div>
              )}
            </div>
            <ul className="logList">
              {works.map((item = {}, index) => {
                const { flowNode, startDate, endDate, status, logs, multipleLevelType, sort, app, result } = item;
                const node = flowNode || {};
                const { name, alias } = node;
                const { type } = NODE_TYPE[node.child && node.type === 0 ? 16 : node.type] || {};

                return (
                  <li key={index}>
                    {isRetry && index === works.length - 1 && this.retryPosition === 'list' && (
                      <div className="workflowRetryLoading" />
                    )}

                    <div className="flowItemHistory flexRow">
                      <HistoryStatus config={NODE_STATUS} statusCode={status} />
                      {index !== works.length - 1 && !!(logs || []).length && (
                        <span className="mLeft8">
                          <div className="historyDetailRetryResult">{_l('重试') + '#' + logs.length}</div>
                        </span>
                      )}
                      {index === works.length - 1 && <span className="mLeft8">{this.renderRetryBtn('list')}</span>}
                      {this.canAdjustAssignees(item) && (
                        <span
                          className="historyDetailRetry ThemeHoverColor2 ThemeHoverBorderColor2 mLeft8"
                          onClick={e => {
                            e.stopPropagation();
                            this.setState({ adjustWork: item });
                          }}
                        >
                          <Icon className="Font14 mRight3" icon="ic-adjust-department" />
                          {_l('调整负责人')}
                        </span>
                      )}
                    </div>

                    <div className="originNode">
                      <NodeIcon type={type} appType={node.appType} actionId={node.actionId} />
                      <div className="nodeName Font15 overflow_ellipsis flexColumn">
                        <div title={result}>
                          {name}
                          {multipleLevelType !== 0 && sort && _l('（第%0级）', sort)}
                        </div>
                        {alias && <div className="Gray_75 Font13 ellipsis">{_l('别名：%0', alias)}</div>}
                        {app && <div className="Gray_75 Font13 ellipsis">{_l('工作表 “%0”', app.name)}</div>}
                      </div>
                    </div>

                    <div className="operationPerson">
                      {_.includes([16, 20, 26], node.type)
                        ? this.renderSubProcess(item)
                        : node.type === 19
                        ? this.renderTemplateInfo(item)
                        : this.renderOperationInfo(item, index === works.length - 1)}
                    </div>

                    <div className="operationTime Gray_75">
                      <div className="enterTime">{`${_l('进入:')} ${moment(startDate).format(
                        'YYYY-MM-DD HH:mm:ss',
                      )}`}</div>
                      {endDate && (
                        <div className="leaveTime">{`${_l('离开:')} ${moment(endDate).format(
                          'YYYY-MM-DD HH:mm:ss',
                        )}`}</div>
                      )}
                    </div>
                  </li>
                );
              })}

              {data.activityHasMore && (
                <li className="TxtCenter pAll15 ThemeColor3 pointer" onClick={() => {
                  if (!historyLoading && data.activityNextCursor) this.getData(data.activityNextCursor);
                }}>{historyLoading ? _l('加载中...') : historyError ? _l('加载失败，点击重试') : _l('加载更多日志')}</li>
              )}
              {completeType === 1 && !data.activityHasMore && (
                <li className="pBottom0 pTop25">
                  <div className="TxtCenter Gray_9e w100">{_l('流程已结束')}</div>
                </li>
              )}
            </ul>
          </div>
        </div>
        {adjustWork && (
          <AdjustAssigneeDialog
            key={adjustWork.workId || adjustWork.id}
            visible
            projectId={data.companyId}
            work={adjustWork}
            onCancel={() => {
              if (!adjusting) this.setState({ adjustWork: null });
            }}
            onOk={this.submitAdjustAssignees}
          />
        )}
      </div>
    );
  }
}
