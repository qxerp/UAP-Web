import React, { useState, useEffect } from 'react';
import { string } from 'prop-types';
import styled from 'styled-components';

const { isWorksheetInheritanceEnabled } = require('src/utils/worksheetInheritance');

const StatusWrap = styled.div`
  max-height: 18px;
  i {
    font-size: 18px;
    margin-left: 3px;
    // &:first-child {
    //   margin-left: ${props => (props.showTitle ? '3px' : '0px')};
    // }
    &.title {
      color: #2196f3;
    }
  }
`;

export default function WidgetStatus({ data, showTitle, style }) {
  let { fieldPermission } = data;
  fieldPermission = fieldPermission || '111';
  const [visible, editable, canAdd] = fieldPermission.split('');
  const customEvent = safeParse(_.get(data, 'advancedSetting.custom_event'), 'array').length;
  const showInheritanceStatus = isWorksheetInheritanceEnabled();
  return (
    <StatusWrap showTitle={showTitle} style={style}>
      {data.attribute === 1 && <i className="title icon-ic_title"></i>}
      {showInheritanceStatus && data.inheritable === true && <i className="title icon-shareLink"></i>}
      {showInheritanceStatus && data.inheritStatus === false && <i className="title icon-link_Dismiss"></i>}
      {showInheritanceStatus && data.inheritStatus === true && <i className="title icon-link1"></i>}
      {!!customEvent && <i className="title icon-score-flash"></i>}
      {[visible, canAdd].some(i => i === '0') && (
        <i className="icon-visibility_off" style={{ color: visible === '0' ? '#9e9e9e' : '#ffa340' }}></i>
      )}
    </StatusWrap>
  );
}
