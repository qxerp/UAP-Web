import React from 'react';
import cx from 'classnames';
import { Tooltip } from 'antd';
import Icon from 'ming-ui/components/Icon';
import './index.less';

const SIZE_MAP = {
  xsmall: 20,
  small: 24,
  medium: 28,
  large: 32,
};

const BgIconButton = ({
  size = 'medium',
  icon,
  iconStyle,
  iconComponent,
  popupPlacement = 'top',
  tooltip,
  disabled,
  active,
  onClick,
  className,
  children,
  ...rest
}) => {
  const dim = SIZE_MAP[size] || SIZE_MAP.medium;
  const button = (
    <span
      role="button"
      className={cx('bgIconButton', `bgIconButton-${size}`, { disabled, active }, className)}
      style={{ width: dim, height: dim }}
      onClick={disabled ? undefined : onClick}
      {...rest}
    >
      {iconComponent || (icon ? <Icon icon={icon} style={iconStyle} /> : null)}
      {children}
    </span>
  );
  if (tooltip) {
    return (
      <Tooltip title={tooltip} placement={popupPlacement} mouseLeaveDelay={0.05}>
        {button}
      </Tooltip>
    );
  }
  return button;
};

const Group = ({ children, className, gap = 4, style, ...rest }) => (
  <div
    className={cx('bgIconButtonGroup', className)}
    style={{ display: 'inline-flex', gap, ...(style || {}) }}
    {...rest}
  >
    {children}
  </div>
);

BgIconButton.Group = Group;

export default BgIconButton;
