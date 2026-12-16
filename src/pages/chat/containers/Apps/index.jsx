import React, { Fragment, useEffect, useRef, useState } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import { Popover } from 'antd';
import cx from 'classnames';
import _ from 'lodash';
import styled from 'styled-components';
import { Icon, LoadDiv, SvgIcon } from 'ming-ui';
import { Tooltip } from 'ming-ui/antd-components';
import homeAppApi from 'src/api/homeApp';
import { getAppNavigateUrl, transferExternalLinkUrl } from 'src/pages/AppHomepage/AppCenter/utils';
import { navigateTo } from 'src/router/navigateTo';
import { emitter } from 'src/utils/common';
import { addBehaviorLog, getCurrentProject } from 'src/utils/project';
import * as actions from '../../redux/actions';
import { PopoverWrap } from '../ChatList/Avatar/styled';

const Wrap = styled.div``;

const AppWrap = styled.div`
  width: 26px;
  height: 26px;
  border-radius: 6px;
  position: relative;
  &.active::before {
    content: '';
    position: absolute;
    left: -10px;
    top: 50%;
    height: 12px;
    width: 4px;
    border-radius: 3px;
    -webkit-transform: translateY(-50%);
    -ms-transform: translateY(-50%);
    transform: translateY(-50%);
    background: #1677ff;
  }
  > div {
    pointer-events: none;
  }
`;

const ArrowWrap = styled.div`
  width: 26px;
  border-radius: 3px;
  .icon {
    transition: 0.2s;
  }
  &:hover {
    background-color: #f5f5f5;
    .icon {
      transform: rotateZ(90deg);
    }
  }
`;

const onAddBehaviorLog = item => {
  switch (item.type) {
    case 0:
      addBehaviorLog('app', item.id);
      break;
    case 1:
      addBehaviorLog('customPage', item.itemId);
      break;
    case 2:
      addBehaviorLog('worksheet', item.itemId);
      break;
    default:
      addBehaviorLog('app', item.id);
      break;
  }
};

const Apps = props => {
  const { appId, toolbarConfig, setToolbarConfig } = props;
  const [loading, setLoading] = useState(true);
  const [apps, setApps] = useState([]);
  const [expanded, setExpanded] = useState(false);
  const appsWrap = useRef(null);
  const { commonAppShowType = 2, commonAppOpenType = 1 } = toolbarConfig;

  const COLLAPSED_COUNT = 5;

  const getProjectId = () => {
    const currentProject = getCurrentProject(localStorage.getItem('currentProjectId'));
    return currentProject.projectId || _.get(md.global.Account.projects[0], 'projectId');
  };

  const handleOpenApp = app => {
    onAddBehaviorLog(app);
    if (app.createType === 1) {
      window.open(transferExternalLinkUrl(app.urlTemplate, app.projectId, app.id));
    } else {
      const url = getAppNavigateUrl(app.id, app.pcNaviStyle, app.selectAppItmeType);
      if (commonAppOpenType === 1) {
        navigateTo(url);
      } else {
        window.open(url);
      }
    }
  };

  const getApps = () => {
    const api = commonAppShowType === 1 ? homeAppApi.recentApps : homeAppApi.marketApps;
    const projectId = getProjectId();
    if (projectId) {
      setLoading(true);
      api(
        {
          noCache: false,
          projectId,
        },
        { silent: true },
      ).then(
        data => {
          const list = Array.isArray(data) ? data : [];
          setToolbarConfig({
            hideOpenCommonApp: !list.length,
          });
          setApps(list);
          setLoading(false);
        },
        () => {
          setToolbarConfig({
            hideOpenCommonApp: true,
          });
          setApps([]);
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  };

  useEffect(() => {
    getApps();
  }, [commonAppShowType]);

  useEffect(() => {
    emitter.addListener('CHANGE_CURRENT_PROJECT', getApps);
    return () => {
      emitter.removeListener('CHANGE_CURRENT_PROJECT', getApps);
    };
  }, []);

  const hasMore = apps.length > COLLAPSED_COUNT;
  const visibleApps = expanded ? apps : apps.slice(0, COLLAPSED_COUNT);

  return (
    <Fragment>
      <Wrap className="flexColumn alignItemsCentern flex minHeight0" ref={appsWrap}>
        {loading ? (
          <div className="flexColumn alignItemsCentern justifyContentCenter h100">
            <LoadDiv />
          </div>
        ) : (
          <Fragment>
            {visibleApps.map(app => (
              <Tooltip key={app.id} placement="left" align={{ offset: [-5, 0] }} title={app.name} mouseLeaveDelay={0.1}>
                <AppWrap
                  className={cx('flexRow alignItemsCenter justifyContentCenter pointer mBottom10', {
                    active: appId === app.id,
                  })}
                  style={{ backgroundColor: app.iconColor }}
                  onClick={() => handleOpenApp(app)}
                >
                  <SvgIcon url={app.iconUrl} fill="#fff" size={20} />
                </AppWrap>
              </Tooltip>
            ))}
            {hasMore && (
              <Popover
                title={null}
                placement="leftBottom"
                overlayClassName="userConfigPopover"
                overlayStyle={{ padding: 0 }}
                content={
                  <PopoverWrap
                    className="appListPopover"
                    style={{ width: 240, maxHeight: document.body.clientHeight / 1.2, overflowY: 'auto', padding: '8px 0' }}
                  >
                    {(expanded ? apps.slice(COLLAPSED_COUNT) : apps).map(app => (
                      <div
                        key={app.id}
                        className={cx('itemWrap pointer flexRow alignItemsCenter', { active: appId === app.id })}
                        style={{ padding: '8px 12px' }}
                        onClick={() => handleOpenApp(app)}
                      >
                        <AppWrap
                          className="flexRow alignItemsCenter justifyContentCenter"
                          style={{ backgroundColor: app.iconColor, width: 32, height: 32, borderRadius: 8 }}
                        >
                          <SvgIcon url={app.iconUrl} fill="#fff" size={20} />
                        </AppWrap>
                        <div className="flex mLeft12 ellipsis Font14" style={{ fontWeight: 500 }} title={app.name}>
                          {app.name}
                        </div>
                      </div>
                    ))}
                  </PopoverWrap>
                }
              >
                <ArrowWrap className="flexRow alignItemsCenter justifyContentCenter pointer">
                  <Icon className="Font18 Gray_75" icon={expanded ? 'arrow-down-border1' : 'arrow-up-border1'} />
                </ArrowWrap>
              </Popover>
            )}
            {hasMore && (
              <div
                className="flexRow alignItemsCenter justifyContentCenter pointer"
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 3,
                  backgroundColor: '#f5f5f5',
                  color: '#757575',
                  fontSize: 12,
                  marginTop: 4,
                }}
                onClick={() => setExpanded(e => !e)}
              >
                {expanded ? _l('收起') : _l('展开')}
              </div>
            )}
          </Fragment>
        )}
      </Wrap>
    </Fragment>
  );
};

export default connect(
  state => ({
    appId: state.appPkg.id,
    toolbarConfig: state.chat.toolbarConfig,
  }),
  dispatch => bindActionCreators(_.pick(actions, ['setToolbarConfig']), dispatch),
)(Apps);
