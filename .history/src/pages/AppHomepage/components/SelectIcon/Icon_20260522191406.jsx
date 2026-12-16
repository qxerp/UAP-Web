import PropTypes from 'prop-types';
import React from 'react';
import cx from 'classnames';
import './iconfont/iconly.css';

function Icon(props) {
  const { icon, className, fontClass = 'X_Icon_Line', style, ...otherProps } = props;
  return <i {...otherProps} style={style} className={cx(fontClass, icon, className)} title={props.hint} />;
}
Icon.propTypes = {
  icon: PropTypes.string,
  hint: PropTypes.string,
  fontClass: PropTypes.string,
  prefix: PropTypes.string,
  className: PropTypes.string,
};

export default Icon;
