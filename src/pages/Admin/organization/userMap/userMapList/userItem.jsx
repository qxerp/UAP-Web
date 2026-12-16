import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import dialogSelectUser from 'src/components/dialogSelectUser/dialogSelectUser';
import UserController from 'src/api/user';
import cx from 'classnames';

import _ from 'lodash';
class UserItem extends React.Component {
  constructor() {
    super();
  }

  render() {
    const { innerUser, projectId, callback } = this.props;
    const cb = data => {
      if (data) {
        alert(_l('操作成功'));
        callback();
      } else {
        alert(_l('操作失败'), 2);
      }
    };
    return (
      <tr className={classNames('roleItem')}>
        <td className={classNames('roleName overflow_ellipsis')}>{innerUser.fullname}</td>
        <td className="roleCount">{innerUser.integrationDisplayName || '未配置'}</td>
        <td className={classNames('roleOperation', 'ThemeColor3')}>
          <span
            className="adminHoverColor"
            onClick={e => {
              e.stopPropagation();
              dialogSelectUser({
                sourceId: 0,
                fromType: 0,
                fromAdmin: true,
                SelectUserSettings: {
                  unique: true, // 只能选择一个
                  filterAll: true, // 过滤全部
                  filterFriend: true, // 是否过滤好友
                  filterOthers: true,
                  filterOtherProject: true,
                  projectId,
                  inProject: true,
                  callback(users) {
                    if (!users || !users.length) return;
                    UserController.mapUsers({
                      projectId,
                      mappings: [{ accountId: innerUser.accountId, mapAccountId: users[0].accountId }],
                    }).then(cb);
                  },
                },
              });
            }}
          >
            {innerUser.integrationDisplayName ? _l('修改成员') : _l('配置成员')}
          </span>
        </td>
      </tr>
    );
  }
}

UserItem.propTypes = {
  innerUser: PropTypes.shape({
    fullname: PropTypes.string,
    integrationDisplayName: PropTypes.string,
    accountId: PropTypes.string,
  }),
};

export default UserItem;
