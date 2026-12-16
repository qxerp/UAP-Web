import React, { Fragment, Component } from 'react';
import PropTypes from 'prop-types';
import { browserIsMobile } from 'src/util';

import _ from 'lodash';

const isMobile = browserIsMobile();

export const getIsScanQR = () => {
  return isMobile;
};

export default class Widgets extends Component {
  static propTypes = {
    children: PropTypes.element,
    onScanNFCResult: PropTypes.func,
    projectId: PropTypes.string,
  };
  constructor(props) {
    super(props);
    this.state = {
      visible: false,
      devices: [],
    };
  }

  handleScanCode = () => {
    // NFC scanning not available in web browser
    console.log('NFC scanning is not available in web browser');
  };

  render() {
    const { className, children } = this.props;
    return (
      <Fragment>
        <div className={className} onClick={this.handleScanCode}>
          {children}
        </div>
      </Fragment>
    );
  }
}
