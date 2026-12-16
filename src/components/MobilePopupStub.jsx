// Lightweight Popup stub for use where antd-mobile v5 Popup is referenced
// but the project still uses antd-mobile v2 (which has no Popup).
// Renders a simple fixed overlay sliding from a position.

import React from 'react';
import ReactDOM from 'react-dom';

function MobilePopupStub({ visible, position = 'bottom', onClose, onMaskClick, maskClassName, children, ...rest }) {
  if (!visible) return null;
  const overlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.45)',
    zIndex: 1000,
  };
  const panelStyle = {
    position: 'fixed',
    left: 0,
    right: 0,
    background: '#fff',
    zIndex: 1001,
  };
  if (position === 'bottom') {
    panelStyle.bottom = 0;
    panelStyle.maxHeight = '80vh';
    panelStyle.overflow = 'auto';
    panelStyle.borderRadius = '12px 12px 0 0';
  } else if (position === 'top') {
    panelStyle.top = 0;
    panelStyle.borderRadius = '0 0 12px 12px';
  } else if (position === 'right') {
    Object.assign(panelStyle, { top: 0, bottom: 0, right: 0, left: 'auto', width: '80vw' });
  } else if (position === 'left') {
    Object.assign(panelStyle, { top: 0, bottom: 0, left: 0, right: 'auto', width: '80vw' });
  }
  const handleMask = e => {
    if (onMaskClick) onMaskClick(e);
    else if (onClose) onClose(e);
  };
  const node = (
    <React.Fragment>
      <div className={maskClassName} style={overlayStyle} onClick={handleMask} />
      <div style={panelStyle} {...rest}>{children}</div>
    </React.Fragment>
  );
  return ReactDOM.createPortal(node, document.body);
}

export default MobilePopupStub;
export const Popup = MobilePopupStub;
