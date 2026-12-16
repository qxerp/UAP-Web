import React, { useEffect } from 'react';
import { Dropdown } from 'ming-ui';
import styled from 'styled-components';
import worksheetAjax from 'src/api/worksheet';
import homeAppAjax from 'src/api/homeApp';
import appManagementAjax from 'src/api/appManagement';
import { useSetState } from 'react-use';
import cx from 'classnames';
import _ from 'lodash';

const SelectItem = styled.div`
  .title {
    margin: 24px 0 6px 0;
  }
  .ming.Dropdown,
  .ming.Menu {
    width: 100%;
    &.disabled {
      background-color: #f5f5f5;
      .Dropdown--input {
        &:hover {
          border-color: #ccc;
        }
      }
    }
  }
  .ming.Menu {
    max-height: 160px;
  }
`;

const initialConfig = [
  {
    text: _l('应用'),
    key: 'app',
  },
  {
    text: _l('工作表'),
    key: 'sheet',
  },
  {
    text: _l('识别字段'),
    key: 'idenfify',
    filter: (i, ids) => i.type === 2 && i.value !== ids.contentControlId,
  },
  {
    text: _l('内容字段'),
    key: 'content',
    filter: (i, ids) => (i.type === 2 || i.type === 32) && i.value !== ids.identifyControlId,
  },
];

const idContrast = {
  app: 'appId',
  sheet: 'sheetId',
  idenfify: 'identifyControlId',
  content: 'contentControlId',
};

export default function SelectFieldsFromSheet(props) {
  const { config = initialConfig, onChange, projectId } = props;
  const [data, setData] = useSetState({ app: [], sheet: [], idenfify: [], content: [] });
  const [ids, setIds] = useSetState({
    appId: '',
    sheetId: '',
    identifyControlId: '',
    contentControlId: '',
    ..._.pick(props, ['appId', 'sheetId', 'identifyControlId', 'contentControlId']),
  });
  const { appId, sheetId } = ids;

  useEffect(() => {
    appManagementAjax.getAppForManager({ projectId, type: 0 }).then(res => {
      const getFormatApps = () => {
        return (res || []).map(({ appName, appId }) => ({ text: appName, value: appId }));
      };
      setData({ app: getFormatApps() });
    });
  }, []);

  useEffect(() => {
    if (!appId) return;
    homeAppAjax.getWorksheetsByAppId({ appId, type: 0 }).then(res => {
      setData({
        sheet: res.map(({ workSheetId: value, workSheetName: text }) => ({ text, value })),
      });
    });
  }, [appId]);

  useEffect(() => {
    if (!sheetId) return;
    worksheetAjax.getWorksheetInfo({ worksheetId: sheetId, getTemplate: true, appId }).then(res => {
      const controls = (_.get(res, 'template.controls') || []).map(({ controlId, controlName, type }) => ({
        type,
        value: controlId,
        text: controlName,
      }));
      setData({ idenfify: controls, content: controls });
    });
  }, [sheetId]);

  return config.map(({ text, key, disabled, filter = item => item }, index) => (
    <SelectItem key={key}>
      <div className={cx('title Bold')}>{text}</div>
      <Dropdown
        value={ids[idContrast[key]] || undefined}
        border
        openSearch
        isAppendToBody
        placeholder={_l('请选择')}
        disabled={disabled}
        data={_.filter(data[key], i => filter(i, ids))}
        onChange={value => {
          if (key === 'app') {
            setIds({ appId: value, sheetId: '', identifyControlId: '', contentControlId: '' });
            onChange({ appId: value, sheetId: '', identifyControlId: '', contentControlId: '' });
            return;
          }
          setIds({
            ..._.pick(props, ['appId', 'sheetId', 'identifyControlId', 'contentControlId']),
            [idContrast[key]]: value,
          });
          if (key === 'sheet') {
            const { text: sheetName } = data.sheet.find(item => item.value === value) || {};
            onChange({
              ..._.pick(props, ['appId', 'sheetId', 'identifyControlId', 'contentControlId']),
              [idContrast[key]]: value,
              sheetName,
            });
            return;
          }

          onChange({
            ..._.pick(props, ['appId', 'sheetId', 'identifyControlId', 'contentControlId']),
            [idContrast[key]]: value,
          });
        }}
      />
    </SelectItem>
  ));
}
