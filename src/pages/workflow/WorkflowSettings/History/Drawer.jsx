import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import History from '.';
import ReactCSSTransitionGroup from 'react-addons-css-transition-group';
import cx from 'classnames';

class DrawerHistory extends Component {
  static propTypes = {
    showHistoryDrawer: PropTypes.string.isRequired,
    closeDrawer: PropTypes.func.isRequired,
  };


  constructor(props) {
    super(props);
  }


  render() {
    const { showHistoryDrawer, closeDrawer } = this.props;

    return (
      <ReactCSSTransitionGroup
        transitionName="workflowDetailTransition"
        transitionEnterTimeout={250}
        transitionLeaveTimeout={250}
      >
        {showHistoryDrawer && (
          <div className={cx('workflowDetail flexColumn')}>
            <div
              style={{ backgroundColor: '#f5f5f5', color: '#9e9e9e' }}
              className={cx('workflowDetailHeader flexRow')}
            >
              <div
                className="flex"
                style={{
                  fontSize: '17px',
                  fontWeight: 'bold',
                }}
              >
                {_l('审批流历史')}
              </div>
              <i className="icon-delete Font18 mLeft10" onClick={closeDrawer} />
            </div>
            <div className="flex">
              <History />
            </div>
          </div>
        )}
      </ReactCSSTransitionGroup>
    );
  }
}

export default connect(state => state.workflow)(DrawerHistory);
