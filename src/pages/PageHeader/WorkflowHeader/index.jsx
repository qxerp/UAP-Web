import React, { useEffect, useState } from 'react';
import DocumentTitle from 'react-document-title';
import { Tooltip } from 'ming-ui';
import { navigateTo } from 'router/navigateTo';
import SvgIcon from 'src/components/SvgIcon';
import homeApp from 'src/api/homeApp';
import styled from 'styled-components';

const HeaderWrap = styled.div`
  height: 50px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.24);
  z-index: 15;
  background-color: #fff;
  padding: 0 24px 0 16px;
  .applicationIcon {
    width: 28px;
    height: 28px;
    border-radius: 5px;
    display: flex;
    justify-content: center;
    align-items: center;
    line-height: normal;
    margin-left: -3px;
  }
  .backApp {
    color: #9e9e9e;
    &:hover {
      color: #757575;
      .applicationIcon {
        box-shadow: 0 0 20px 20px rgb(0 0 0 / 10%) inset;
      }
    }
  }
`;

export default function WorkflowHeader(props) {
  const { appId } = _.get(props, 'match.params') || {};
  const [appDetail, setAppDetail] = useState({});

  useEffect(() => {
    if (!appId) {
      return;
    }
    homeApp.getApp({ appId, getLang: true }, { silent: true }).then(data => {
      setAppDetail(data || {});
    });
  }, [appId]);

  const title = _l('自动化工作流');

  return (
    <HeaderWrap className="flexRow alignItemsCenter">
      <DocumentTitle title={title} />
      <Tooltip popupPlacement="bottomLeft" text={<span>{_l('返回应用')}</span>}>
        <div
          className="flexRow pointer backApp alignItemsCenter"
          onClick={() => {
            window.disabledSideButton = true;
            navigateTo(`/app/${appId}`);
          }}
        >
          <i className="icon-navigate_before Font20" />
          <div className="applicationIcon" style={{ backgroundColor: appDetail.iconColor || '#1677ff' }}>
            {appDetail.iconUrl ? <SvgIcon url={appDetail.iconUrl} fill="#fff" size={18} /> : <i className="icon-workflow Font18 White" />}
          </div>
        </div>
      </Tooltip>
      <div className="flex nativeTitle Font17 bold mLeft16">{title}</div>
    </HeaderWrap>
  );
}
