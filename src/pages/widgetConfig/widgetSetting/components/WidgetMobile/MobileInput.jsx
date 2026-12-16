import React, { Fragment, useEffect } from 'react';
import { Checkbox } from 'ming-ui';
import { Tooltip, Checkbox as CheckboxAntd } from 'antd';

import SheetDealDataType from '../SheetDealDataType';
import { SettingItem } from '../../../styled';
import { updateConfig, handleAdvancedSettingChange } from '../../../util/setting';
import _ from 'lodash';

const SCAN_CODE_CONFIG = [
  {
    text: _l('允许扫描条形码'),
    value: '1',
  },
  {
    text: _l('允许扫描二维码'),
    value: '2',
  },
];

export default ({ data, onChange }) => {
  let { strDefault, advancedSetting = {} } = data;
  strDefault = strDefault || '00';
  const { scantype, dismanual = 0, getinput, getsave } = advancedSetting;
  const [disableAlbum] = strDefault.split('');

  useEffect(() => {
    if (!_.includes(['0', '1', '2'], scantype) && scantype !== '3') {
      onChange({
        ...(dismanual || getinput || getsave
          ? handleAdvancedSettingChange(data, { dismanual: '0', getinput: '0', getsave: '0' })
          : {}),
        ...(data.strDefault ? { strDefault: updateConfig({ config: strDefault, value: 0, index: 0 }) } : {}),
      });
    } else if (scantype === '3') {
      onChange({
        ...(getinput || getsave
          ? handleAdvancedSettingChange(data, { getinput: '0', getsave: '0' })
          : {}),
        strDefault: '01',
      });
    }
  }, [data.controlId, scantype]);
  return (
    <Fragment>
      <SettingItem>
        <div className="settingItemTitle">
          {_l('NFC功能')}
          <Tooltip placement={'bottom'} title={_l('NFC和扫码功能暂不支持同时开启。')}>
            <i className="icon-help Gray_9e Font16 pointer"></i>
          </Tooltip>
        </div>

        <div className="labelWrap">
          <CheckboxAntd
            size="small"
            checked={_.includes(['3'], scantype)}
            disabled={!scantype ? false : !_.includes(['3', ''], scantype)}
            onChange={e => {
              onChange({
                ...handleAdvancedSettingChange(data, { scantype: e.target.checked ? '3' : '' }),
                strDefault: updateConfig({ config: strDefault, value: +e.target.checked, index: 1 }),
              });
            }}
            value={3}
          >
            {_l('允许使用NFC')}
          </CheckboxAntd>
        </div>
      </SettingItem>

      <SettingItem>
        <div className="settingItemTitle">
          {_l('限制移动端输入')}
          <Tooltip
            placement={'bottom'}
            title={_l('通过启用设备摄像头实现扫码输入。仅移动app中扫码支持区分条形码、二维码，其他平台扫码不做区分。')}
          >
            <i className="icon-help Gray_9e Font16 pointer"></i>
          </Tooltip>
        </div>
        {SCAN_CODE_CONFIG.map(i => {
          return (
            <div className="labelWrap">
              <Checkbox
                size="small"
                disabled={!scantype ? false : !_.includes(['0', '1', '2', ''], scantype)}
                checked={_.includes(['0', i.value], scantype)}
                onClick={checked => {
                  let newScanType;
                  const filterValue = _.get(
                    _.find(SCAN_CODE_CONFIG, o => o.value !== i.value),
                    'value',
                  );
                  if (checked) {
                    newScanType = scantype === '0' ? filterValue : '';
                  } else {
                    newScanType = scantype ? '0' : i.value;
                  }
                  onChange({
                    ...handleAdvancedSettingChange(data, { scantype: newScanType }),
                    strDefault: updateConfig({ config: strDefault, value: +!checked, index: 1 }),
                  });
                }}
                text={i.text}
              />
            </div>
          );
        })}
      </SettingItem>
      {_.includes(['0', '1', '2', '3'], scantype) && (
        <SettingItem>
          <div className="settingItemTitle" style={{ fontWeight: 'normal' }}>
            {_l('选项')}
          </div>
          <div className="labelWrap">
            <Checkbox
              size="small"
              checked={dismanual === '1'}
              onClick={checked => onChange(handleAdvancedSettingChange(data, { dismanual: String(+!checked) }))}
              text={_l('禁止手动输入')}
            />
          </div>
          {_.includes(['0', '1', '2'], scantype) && (
            <div className="labelWrap">
              <Checkbox
                size="small"
                checked={disableAlbum === '1'}
                onClick={checked =>
                  onChange({ strDefault: updateConfig({ config: strDefault, value: +!checked, index: 0 }) })
                }
                text={_l('禁用相册')}
              />
            </div>
          )}
          {/* {_.includes(['0', '1', '2'], scantype) && <SheetDealDataType data={data} onChange={onChange} />} */}
        </SettingItem>
      )}
    </Fragment>
  );
};
