import React from 'react';
import styled from 'styled-components';
import { useSetState } from 'react-use';
import { Dialog, Button } from 'ming-ui';
import SelectFieldsFromSheet from './SelectFieldsFromSheet';
import _ from 'lodash';

const AddConfig = styled.div`
  .relateWrap {
    position: relative;
    min-height: 300px;
    border: 1px solid #dddddd;
    border-radius: 8px;
    padding: 0px 18px 20px;
    .selectItem {
      margin: 24px 0 6px 0;
    }
  }
  .footerBtn {
    text-align: right;
    margin-top: 32px;
  }
`;

export default function ConfigScan(props) {
  const { value = {}, onOk, projectId, onClose } = props;
  const [{ appId, sheetId, identifyControlId, contentControlId }, setSelectedId] = useSetState({
    appId: value.appId || '',
    sheetId: value.wsId || '',
    sheetName: value.wsName || '',
    identifyControlId: value.identifyControlId || '',
    contentControlId: value.contentControlId || '',
  });

  const renderContent = () => {
    return (
      <div className="selectSheetWrap">
        <SelectFieldsFromSheet
          onChange={setSelectedId}
          projectId={projectId}
          appId={appId}
          sheetId={sheetId}
          identifyControlId={identifyControlId}
          contentControlId={contentControlId}
        />
      </div>
    );
  };

  return (
    <Dialog
      style={{ width: '640px' }}
      visible
      title={<span className="Bold">{_l('添加记录直达配置')}</span>}
      footer={null}
      onCancel={onClose}
    >
      <AddConfig>
        <div className="relateWrap">
          {renderContent()}
        </div>
        <div className="footerBtn">
          <Button type="link" onClick={onClose}>
            {_l('取消')}
          </Button>
          <Button
            type="primary"
            className="Bold"
            disabled={!sheetId || !identifyControlId || !contentControlId}
            onClick={() => onOk({ sheetId, identifyControlId, contentControlId })}
          >
            {_l('确定')}
          </Button>
        </div>
      </AddConfig>
    </Dialog>
  );
}
