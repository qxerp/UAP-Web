import React from 'react';
import PropTypes from 'prop-types';
import UserController from 'src/api/user';
import LoadDiv from 'ming-ui/components/LoadDiv';
import UserItem from './userItem';

import './style.less';
import _ from 'lodash';

class UserMapList extends React.Component {
  static propTypes = {
    projectId: PropTypes.string.isRequired,
  };

  constructor(props) {
    super(props);
    this.state = {
      isLoading: false,
      list: null,
    };

    this.fetchUsers = this.fetchUsers.bind(this);
  }

  componentDidMount() {
    this.mounted = true;
    this.fetchUsers();
  }

  componentWillUnmount() {
    this.mounted = false;
  }

  fetchUsers() {
    const { isLoading } = this.state;
    if (!this.mounted || isLoading) return false;

    this.setState({
      isLoading: true,
    });

    UserController.getSystemUserList({ projectId: this.props.projectId })
      .then((list = []) => {
        if (this.mounted) this.setState({ isLoading: false, list });
      })
      .fail(errors => {
        if (!this.mounted) return;
        this.setState({
          isLoading: false,
        });
        alert(errors.errorMessage || _l('获取列表失败'), 2);
      });
  }

  renderList() {
    const { list } = this.state;
    const { projectId } = this.props;

    return _.map(list, innerUser => (
      <UserItem
        innerUser={innerUser}
        projectId={projectId}
        callback={this.fetchUsers}
        key={innerUser.accountId}
      />
    ));
  }

  render() {
    const { isLoading } = this.state;
    return (
      <div className="roleAuthTable">
        <table className="w100 verticalTop">
          <thead>
            <tr className="roleListTitle">
              <th className="roleName">{_l('内置账户名称')}</th>
              <th className="roleCount">{_l('平台用户名称')}</th>
              <th className="roleOperation">{_l('操作')}</th>
            </tr>
          </thead>
        </table>
        <div className="roleList">
          <table className="w100">
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="3">
                    <LoadDiv />
                  </td>
                </tr>
              ) : (
                this.renderList()
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
}

export default UserMapList;
