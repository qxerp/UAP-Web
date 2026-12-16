import React, { Component } from 'react';
import { string, arrayOf, shape, func } from 'prop-types';
import { OtherFieldList, SelectOtherField, DynamicInput } from '../components';
import { DynamicValueInputWrap } from '../styled';
import update from 'immutability-helper';
import quickSelectUser from 'ming-ui/functions/quickSelectUser';
import { getTabTypeBySelectUser } from 'src/pages/worksheet/common/WorkSheetFilter/util';
import userController from 'src/api/user';
import _ from 'lodash';

const parseStaticUser = staticValue => {
  if (!staticValue) return {};
  if (!_.isString(staticValue)) return staticValue;
  try {
    const parsed = JSON.parse(staticValue);
    return _.isObject(parsed) ? parsed : { accountId: parsed };
  } catch (error) {
    return { accountId: staticValue };
  }
};

export default class DateInput extends Component {
  static propTypes = {
    onDynamicValueChange: func,
    dynamicValue: arrayOf(shape({ cid: string, rcid: string, staticValue: string })),
  };
  static defaultProps = {
    onDynamicValueChange: _.noop,
    dynamicValue: [],
  };
  state = { userMap: {} };
  componentDidMount() {
    const { data, clearOldDefault, dynamicValue = [], globalSheetInfo = {} } = this.props;
    const { defaultMen } = data;
    if (Array.isArray(defaultMen) && defaultMen.length > 0) {
      clearOldDefault({ defaultMen: '' });
    }
    const accountIds = dynamicValue.map(item => _.get(parseStaticUser(item.staticValue), 'accountId')).filter(Boolean);
    const projectId = globalSheetInfo.projectId || data.projectId;
    if (accountIds.length && projectId) {
      Promise.resolve(userController.getUserListByAccountId({ projectId, accountIds }, { silent: true }))
        .then(res => {
          const userMap = _.keyBy((res || {}).list || [], 'accountId');
          this.setState({ userMap });
          // Older Go/Java responses may contain only the accountId in
          // defsource. Persist the resolved member object so defaults keep
          // fullname/avatar/status instead of degrading back to an id.
          const enriched = dynamicValue.map(item => {
            const parsed = parseStaticUser(item.staticValue);
            const user = userMap[parsed.accountId];
            const hasMetadata = _.isObject(parsed) && (parsed.fullname || parsed.avatar || parsed.status !== undefined);
            return user && !hasMetadata ? { ...item, staticValue: JSON.stringify(user) } : item;
          });
          if (!_.isEqual(enriched, dynamicValue)) {
            this.props.onDynamicValueChange(enriched);
          }
        })
        .catch(() => {});
    }
  }
  // 成员多选数据处理
  removeItem = accountId => {
    const { dynamicValue } = this.props;
    const getUserId = item => {
      const { staticValue } = item;
      if (!staticValue) return '';
      if (!_.isString(staticValue)) return _.get(staticValue, 'accountId');
      try {
        const parsed = JSON.parse(staticValue);
        return _.get(parsed, 'accountId') || parsed;
      } catch (error) {
        return staticValue;
      }
    };
    const index = _.findIndex(dynamicValue, item => {
      return getUserId(item) === accountId;
    });
    if (index > -1) {
      this.props.onDynamicValueChange(update(dynamicValue, { $splice: [[index, 1]] }));
    }
  };
  formatUsersId = (users = []) => {
    return users.map(item => ({
      cid: '',
      rcid: '',
      staticValue: JSON.stringify(_.pick(item, ['accountId', 'fullname', 'avatar'])),
    }));
  };
  selectUser = event => {
    const { data, dynamicValue, globalSheetInfo = {} } = this.props;
    const tabType = getTabTypeBySelectUser(data);
    const unique = data.enumDefault === 0;
    const filterAccountIds = dynamicValue
      .filter(
        item =>
          item.staticValue &&
          (_.get(parseStaticUser(item.staticValue), 'accountId') !== 'user-self' || item.cid !== 'user-self'),
      )
      .map(i => _.get(parseStaticUser(i.staticValue), 'accountId'));

    const getUsers = usersId => {
      // 人员去重
      const getId = item => _.get(item, ['staticValue', 'accountId']);
      const existUser = dynamicValue
        .filter(item => item.staticValue)
        .map(item => _.get(parseStaticUser(item.staticValue), 'accountId'));
      return usersId.reduce((prev, curr) => {
        return existUser.includes(getId(curr)) ? prev : prev.concat(curr);
      }, dynamicValue);
    };

    if (tabType === 2) {
      quickSelectUser(event.target, {
        showMoreInvite: false,
        isTask: false,
        tabType,
        appId: globalSheetInfo.appId,
        filterAccountIds,
        minHeight: 400,
        offset: {
          top: 16,
          left: 0,
        },
        zIndex: 10001,
        SelectUserSettings: {
          unique,
          projectId: globalSheetInfo.projectId,
          filterAccountIds,
          callback: users => {
            const usersId = this.formatUsersId(users);
            this.props.onDynamicValueChange(unique ? usersId : getUsers(usersId));
          },
        },
        selectCb: users => {
          const usersId = this.formatUsersId(users);
          this.props.onDynamicValueChange(unique ? usersId : getUsers(usersId));
        },
      });
      return;
    }

    import('src/components/dialogSelectUser/dialogSelectUser').then(dialogSelectUser => {
      dialogSelectUser.default({
        showMoreInvite: false,
        title: _l('设置默认人员'),
        SelectUserSettings: {
          unique,
          projectId: globalSheetInfo.projectId,
          callback: users => {
            const usersId = this.formatUsersId(users);
            this.props.onDynamicValueChange(unique ? usersId : getUsers(usersId));
          },
        },
      });
    });
  };
  onTriggerClick = () => {
    const { defaultType } = this.props;
    defaultType && this.$wrap.triggerClick();
  };
  render() {
    const { defaultType } = this.props;
    return (
      <DynamicValueInputWrap>
        {defaultType ? (
          <DynamicInput {...this.props} onTriggerClick={this.onTriggerClick} />
        ) : (
          <OtherFieldList
            ref={con => (this.userscon = con)}
            {...this.props}
            userMap={this.state.userMap}
            removeItem={this.removeItem}
            onClick={this.selectUser}
          />
        )}
        <SelectOtherField {...this.props} ref={con => (this.$wrap = con)} />
      </DynamicValueInputWrap>
    );
  }
}
