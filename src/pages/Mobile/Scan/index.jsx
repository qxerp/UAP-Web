import React, { Fragment, useEffect, useState, useRef, useCallback } from 'react';
import { Flex, List } from 'antd-mobile';
import styled from 'styled-components';

import ScanQRCode from 'src/components/newCustomFields/components/ScanQRCode';
import ScanNFC from 'src/components/newCustomFields/components/ScanNFC';
import sheetAjax from 'src/api/worksheet';

import './index.less';
import ScanImg from './image/scan.png';
import NotFindImg from './image/notFind.png';

const ScanQRWrapper = styled(ScanQRCode)`
  display: flex;
  align-items: center;
  justify-content: center;
`;

const ScanNFCWrapper = styled(ScanNFC)`
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 10px;
`;

const ButtonRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
`;

const resolveProjectId = () =>
  localStorage.getItem('currentProjectId') || (md.global.Account.projects[0] || {}).projectId;

export default () => {
  const [list, setList] = useState(null);
  const qrButtonRef = useRef(null);

  const openScanner = useCallback(() => {
    if (qrButtonRef.current) {
      qrButtonRef.current.click();
    }
  }, []);

  const handleIdentify = useCallback(value => {
    const identify = String(value || '').trim();
    if (!identify) {
      return;
    }
    const projectId = resolveProjectId();
    sheetAjax.getByIdentify({ identify, projectId }).then((result = []) => {
      if (result.length === 1 && result[0].url) {
        location.href = result[0].url;
        return;
      }
      // Single hit without a content URL is not navigable — treat as no result.
      if (result.length <= 1) {
        setList([]);
        return;
      }
      setList(result);
    });
  }, []);

  useEffect(() => {
    // Auto-open scanner on first paint and after "重新扫码" resets to null.
    if (list === null) {
      openScanner();
    }
  }, [list, openScanner]);

  return (
    <Fragment>
      {(list === null || list.length === 0) && (
        <Flex align="center" justify="between" className="scan WhiteBG TxtCenter overflowHidden h100">
          <Flex.Item>
            {list === null ? (
              <img src={ScanImg} className="InlineBlock mBottom25" width="200" />
            ) : (
              <Fragment>
                <img src={NotFindImg} className="InlineBlock" width="200" />
                <p className="mTop25 mBottom25 TxtCenter Gray Font17 hintInfo">{_l('无结果')}</p>
              </Fragment>
            )}
            <ButtonRow>
              <ScanQRWrapper projectId={resolveProjectId()} onScanQRCodeResult={handleIdentify}>
                <button className="retryButton Font16" ref={qrButtonRef} type="button">
                  {_l('扫码直达')}
                </button>
              </ScanQRWrapper>
              <ScanNFCWrapper projectId={resolveProjectId()} onScanNFCResult={handleIdentify}>
                <button className="retryButton Font16" type="button">
                  {_l('NFC')}
                </button>
              </ScanNFCWrapper>
            </ButtonRow>
          </Flex.Item>
        </Flex>
      )}

      {list && list.length > 1 && (
        <div>
          <List renderHeader={() => _l('结果')} className="my-list">
            {list.map((item, index) => (
              <List.Item
                key={`${item.url || ''}-${item.name || ''}-${index}`}
                arrow="horizontal"
                multipleLine
                onClick={() => {
                  if (item.url) {
                    location.href = item.url;
                  }
                }}
              >
                {item.name || item.url}
              </List.Item>
            ))}
          </List>
          <div className="TxtCenter mTop20 mBottom20">
            <button
              className="retryButton Font16"
              type="button"
              onClick={() => {
                setList(null);
              }}
            >
              {_l('重新扫码')}
            </button>
          </div>
        </div>
      )}
    </Fragment>
  );
};
