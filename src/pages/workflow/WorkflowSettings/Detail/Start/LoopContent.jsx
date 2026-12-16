import React, { Component, Fragment } from 'react';
import LoopConfig from './LoopConfig';
export default class LoopContent extends Component {
  constructor(props) {
    super(props);
  }
  render() {
    return (
      <Fragment>
        <div className="flowDetailStartHeader flexColumn BGBlue">
          <div className="flowDetailStartIcon flexRow">
            <i className="icon-hr_surplus Font40 blue" />
          </div>
          <div className="Font16 mTop10">{_l('定时')}</div>
        </div>
        <div className="workflowDetailBox mTop20">
            <LoopConfig { ...this.props }/>
        </div>
      </Fragment>
    );
  }
}
