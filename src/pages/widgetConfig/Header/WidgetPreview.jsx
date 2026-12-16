import React, { useState, Fragment } from 'react';
import { Icon, Button } from 'ming-ui';
import { Drawer, Radio } from 'antd';
import styled from 'styled-components';
import { formatControlsData } from '../util/data';
import _ from 'lodash';

const HeaderCon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
`;

const NewRecordPreviewWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
`;

const MobileNewRecordPreviewWrapper = styled.div`
  background: #fff;
  border: 13px solid #fff;
  border-radius: 26px;
  -webkit-box-shadow: 0 18px 21px 0 rgba(0, 0, 0, 0.04);
  box-shadow: 0 18px 21px 0 rgba(0, 0, 0, 0.04);
  margin: 0px auto;
  overflow: hidden;
  width: 375px;
`;

const MobileNewRecordPreviewBoder = styled.div`
  background: #f5f6f8;
  border: 1px solid #d7d9dc;
  border-radius: 16px;
  height: 100%;
  width: 100%;
  overflow: hidden;
  position: relative;
`;

export const PREVIEW_MODE = {
  desktop: 'desktop',
  mobile: 'mobile',
};

export const PREVIEW_PAGE_PROPS_LOCALSTORAGE_KEY = 'PREVIEW_PAGE_PROPS';
export const PREVIEW_SUB_LIST_SHEETCONFIG_LOCALSTORE_KEY = 'PREVIEW_SUB_LIST_SHEETCONFIG';

export default function WidgetPreview(props) {
  const { allControls, queryConfigs, globalInfo: { projectId, worksheetId, groupId, appId } = {} } = props;

  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState(PREVIEW_MODE.desktop);
  const renderHeader = () => {
    return (
      <HeaderCon>
        <Radio.Group
          defaultValue={mode}
          size="middle"
          onChange={e => {
            setMode(e.target.value);
          }}
        >
          <Radio.Button value={PREVIEW_MODE.desktop}>
            <Icon icon="desktop" style={{ marginRight: '6px' }} />
            {_l('桌面端')}
          </Radio.Button>
          <Radio.Button value={PREVIEW_MODE.mobile}>
            <Icon icon="mobile" style={{ marginRight: '6px' }} />
            {_l('移动端')}
          </Radio.Button>
        </Radio.Group>
      </HeaderCon>
    );
  };
  const renderContent = () => {
    return (
      <Fragment>
        <NewRecordPreviewWrapper
          className="h100"
          style={{
            display: mode === PREVIEW_MODE.desktop ? 'flex' : 'none',
          }}
        >
          <iframe height="100%" width="100%" frameborder="0" src={`${window.subPath || ''}/app/newrecordPreview/`} />
        </NewRecordPreviewWrapper>
        <MobileNewRecordPreviewWrapper
          className="h100"
          style={{
            display: mode === PREVIEW_MODE.mobile ? 'flex' : 'none',
          }}
        >
          <MobileNewRecordPreviewBoder>
            <iframe
              height="100%"
              width="100%"
              frameborder="0"
              src={`${window.subPath || ''}/mobile/addRecordPreview/`}
            />
          </MobileNewRecordPreviewBoder>
        </MobileNewRecordPreviewWrapper>
      </Fragment>
    );
  };

  if (_.isEmpty(allControls)) return null;

  return (
    <Fragment>
      <Drawer
        placement="bottom"
        width={'100%'}
        height={'90%'}
        zIndex={10}
        title={renderHeader()}
        className="widgetPreviewDrawer"
        push={false}
        style={{ position: 'absolute' }}
        destroyOnClose={true}
        onClose={() => {
          setMode(PREVIEW_MODE.desktop);
          setVisible(false);
        }}
        bodyStyle={{
          backgroundColor: '#f5f5f9',
        }}
        visible={visible}
      >
        {visible && renderContent()}
      </Drawer>
      <Button
        className="closeConfigPage"
        size={'mdnormal'}
        onClick={() => {
          // 组装预览需要的信息，存入localStorage
          const globalInfo = props.globalInfo;
          globalInfo.template.controls = formatControlsData(allControls, false, true);
          const pageProps = {
            appId,
            worksheetId,
            groupId,
            projectId,
            notDialog: true,
            worksheetInfo: globalInfo,
            searchConfig: queryConfigs,
            entityName: globalInfo.entityName,
            //   ...param,
            //   showFillNext: true,
            //   viewId,
            //   needCache: true,
            //   addType: 1,
            //   showShare: true,
            //   sheetSwitchPermit,
            //   hidePublicShare: !(
            //     isOpenPermit(permitList.recordShareSwitch, sheetSwitchPermit, viewId) && !md.global.Account.isPortal
            //   ),
            //   isCharge: isCharge,
            //   appPkgData: appPkgData,
          };
          safeLocalStorageSetItem(PREVIEW_PAGE_PROPS_LOCALSTORAGE_KEY, JSON.stringify(pageProps));
          safeLocalStorageSetItem(PREVIEW_SUB_LIST_SHEETCONFIG_LOCALSTORE_KEY, JSON.stringify(window.subListSheetConfig));

          setVisible(true);
        }}
      >
        {_l('预览')}
      </Button>
    </Fragment>
  );
}
