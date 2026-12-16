import React, { Component, Fragment } from 'react';
import { Dialog } from 'ming-ui';
import account from 'src/api/account';
import { htmlEncodeReg } from 'src/util';
import dialogSelectUser from 'src/components/dialogSelectUser/dialogSelectUser';
import { navigateTo } from 'router/navigateTo';
import './index.less';

// Numeric IDs mirror Java SystemUser.FILTER_ACCOUNT_LIST / Go builtinAccountIDs.
// Virtual user aliases are excluded as well; none can own an organization.
const HANDOVER_SYSTEM_ACCOUNT_IDS = [
  '10', '-1', '2', '9', '4', '99', '3',
  'user-self', 'user-sub', 'user-undefined', 'user-workflow', 'user-publicform', 'user-integration', 'user-api',
];

export default class ExitDialog extends Component {
  constructor(props) {
    super(props);
    this.state = {
      userInfo: {},
      submitting: false,
    };
  }

  handleSelct() {
    const filterAccountIds = [String(md.global.Account.accountId), ...HANDOVER_SYSTEM_ACCOUNT_IDS];
    dialogSelectUser({
      title: _l('指定管理员'),
      zIndex: 100,
      showMoreInvite: false,
      SelectUserSettings: {
        projectId: this.props.projectId,
        filterAll: true,
        filterFriend: true,
        filterOtherProject: true,
        includeMySelf: false,
        includeUndefinedAndMySelf: false,
        includeSystemField: false,
        filterAccountIds,
        filterSystemAccountId: HANDOVER_SYSTEM_ACCOUNT_IDS,
        unique: true,
        callback: userInfo => {
          const selected = userInfo && userInfo[0];
          this.setState({
            userInfo: selected && !filterAccountIds.includes(String(selected.accountId)) ? selected : {},
          });
        },
      },
    });
  }
  toLogout = () => {
    const { projectId, companyName } = this.props;
    Dialog.confirm({
      title: <spam className="Font15 Bold">{_l('您是组织【%0】超级管理员', companyName)}</spam>,
      description: <span className="Font13 Gray">{_l('请先注销组织或交接后方可注销。')}</span>,
      okText: _l('前往注销'),
      showCancel: false,
      onOk: () => {
        navigateTo('/admin/sysinfo/' + projectId);
      },
    });
  };
  async handleExit() {
    if (this.exitPending) return;
    var accountId = this.state.userInfo.accountId;
    if (this.props.needTransfer && !accountId) {
      alert(_l('请指定成员'));
      return;
    }
    this.exitPending = true;
    this.setState({ submitting: true });
    try {
      const result = await account.exitProject({
        projectId: this.props.projectId,
        newAdminAccountId: accountId,
        password: this.props.password,
      });
      switch (result) {
        case 1: {
          alert(_l('退出成功'));
          this.props.closeDialog();
          // The exited organization may own the current login context. Do not
          // fetch cards with its invalidated token and leave a stuck spinner.
          let currentProjectId = md.global.Account.projectId;
          try {
            currentProjectId = localStorage.getItem('currentProjectId') || currentProjectId;
          } catch (error) {
            // Storage can be unavailable in privacy-restricted browsers.
          }
          if (String(currentProjectId) === String(this.props.projectId)) {
            try {
              localStorage.removeItem('currentProjectId');
            } catch (error) {
              // Full navigation still refreshes the server context.
            }
            window.location.href = '/personal?type=enterprise';
          } else {
            this.props.getData();
          }
          break;
        }
        case 3:
          this.props.transferAdminProject(this.props.projectId, this.props.companyName, this.props.password, result);
          break;
        case 4:
          this.toLogout();
          break;
        case 2:
          alert(_l('密码错误'), 3);
          break;
        default:
          alert(_l('操作失败'), 3);
          break;
      }
    } catch (error) {
      alert(_l('操作失败，请重试'), 3);
    } finally {
      this.exitPending = false;
      this.setState({ submitting: false });
    }
  }

  render() {
    const { needTransfer, companyName } = this.props;
    const { userInfo, submitting } = this.state;
    return (
      <Fragment>
        {needTransfer ? (
          <div className="mTop15 mBottom20 borderBox">
            <p>{_l('指定管理员')}</p>
            <p>{_l('退出后，管理员可以在后台交接或分配您负责的剩余工作')}</p>
            <div>
              <span
                className="icon-addapplication Font32 ThemeColor3 ThemeHoverColor2 TxtMiddle Hand"
                onClick={() => this.handleSelct()}
              ></span>
              {userInfo.accountId ? (
                <span className="userTag TxtMiddle">
                  <span className="user" data-accountid={userInfo.accountId}>
                    <img src={userInfo.avatar} />
                    <span className="userfullname">{htmlEncodeReg(userInfo.fullname)}</span>
                  </span>
                </span>
              ) : (
                <span className="userTag TxtMiddle">{_l('未指定')}</span>
              )}
            </div>
            <button
              type="button"
              disabled={submitting}
              className="ming Button Button--primary Button--medium w100 exitProject"
              onClick={() => this.handleExit()}
            >
              {_l('确定')}
            </button>
          </div>
        ) : (
          <div className="mTop15 mBottom20 borderBox">
            <p>{_l('你确认要退出：%0 ?', companyName)}</p>
            <p>{_l('退出后，管理员可以在后台交接或分配您负责的剩余工作')}</p>
            <button
              type="button"
              disabled={submitting}
              id="submitBtn"
              className="ming Button Button--primary Button--medium w100 exitProject"
              onClick={() => this.handleExit()}
            >
              {_l('确定')}
            </button>
          </div>
        )}
      </Fragment>
    );
  }
}
