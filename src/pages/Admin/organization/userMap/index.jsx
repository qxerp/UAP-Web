import React from 'react';
import Config from '../../config';
import UserMapList from './userMapList';

import './index.less';

export default class UserMap extends React.Component {
  constructor(props) {
    super(props);
    Config.setPageTitle(_l('内置账号配置'));
  }

  render() {
    const {
      match: { params },
    } = this.props;

    return (
      <div className="orgManagementWrap">
        <div className="orgManagementHeader">{<div>{_l('内置账号配置')}</div>}</div>
        <div className="orgManagementContent">
          <UserMapList key={params.projectId} projectId={params.projectId} />
        </div>
      </div>
    );
  }
}
