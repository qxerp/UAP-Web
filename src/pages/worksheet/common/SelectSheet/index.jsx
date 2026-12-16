import React, { useEffect, useState } from 'react';
import cx from 'classnames';
import _ from 'lodash';

import Trigger from 'rc-trigger';
import { Menu, MenuItem } from 'ming-ui';

import homeAppAjax from 'src/api/homeApp';
import worksheetAjax from 'src/api/worksheet';

import {
  WorksheetListWrap,
  SearchWorksheetWrap,
} from 'src/pages/widgetConfig/widgetSetting/components/DynamicDefaultValue/styled';
import SelectWorksheet from 'src/pages/widgetConfig/widgetSetting/components/SearchWorksheet/SelectWorksheet';

export default function SelectSheet(props) {
  const { globalSheetInfo, selectData, handleChange, updateSheetWidgetList } = props;
  const { appId: currentAppId, worksheetId: currentSheetId } = globalSheetInfo;

  const [showMenu, setShowMenu] = useState(false);
  const [showSelectDialog, setShowSelectDialog] = useState(false);
  const [sheetList, setSheetList] = useState([]);
  const [originSheetList, setOriginSheetList] = useState([]);
  const [isSheetDelete, setIsSheetDelete] = useState(false);
  const [appId, setAppId] = useState(selectData.appId || currentAppId);
  const [sheetId, setSheetId] = useState(selectData.sheetId || '');
  const [appName, setAppName] = useState(selectData.appName || '');
  const [sheetName, setSheetName] = useState(selectData.sheetName || '');

  const handleSearch = _.throttle(value => {
    setSheetList(value ? originSheetList.filter(i => (i.sheetName || '').indexOf(value) > -1) : originSheetList);
  }, 300);

  useEffect(() => {
    homeAppAjax.getWorksheetsByAppId({ appId: currentAppId, type: 0 }).then(res => {
      const list = (res || []).map(({ workSheetId: id, workSheetName: name }) => ({
        sheetId: id,
        sheetName: name,
      }));
      setSheetList(list);
      setOriginSheetList(list);
    });
  }, [appId]);

  useEffect(() => { // 解决其它应用工作表时，sheetName 要通过接口获取的问题
    handleChange({
      appId: appId,
      appName: appName,
      sheetId: sheetId,
      sheetName: sheetName,
    });
  }, [sheetName]);

  useEffect(() => {
    if (!sheetId) return;
    worksheetAjax.getWorksheetInfo({ worksheetId: sheetId, getTemplate: true, appId }).then(res => {
      const { controls = [] } = res.template || {};
      setSheetName(res.name);
      setIsSheetDelete(!controls.length);
      updateSheetWidgetList(controls);
    });
  }, [sheetId, appId]);

  return (
    <SearchWorksheetWrap className="selectSheetWrap">
      <Trigger
        action={['click']}
        popupVisible={showMenu}
        onPopupVisibleChange={show => {
          setShowMenu(show);
        }}
        popupStyle={{ width: 592 }}
        popup={() => {
          return (
            <WorksheetListWrap>
              <Menu
                fixedHeader={
                  <div
                    className="flexRow"
                    style={{
                      padding: '0 16px 0 14px',
                      height: 36,
                      alignItems: 'center',
                      borderBottom: '1px solid #e0e0e0',
                      marginBottom: 5,
                    }}
                  >
                    <i className="icon-search Gray_75 Font14" />
                    <input
                      type="text"
                      autoFocus
                      className="mLeft5 flex Border0 placeholderColor w100"
                      placeholder={_l('搜索')}
                      onChange={evt => handleSearch(evt.target.value.trim())}
                    />
                  </div>
                }
              >
                {sheetList.length > 0 ? (
                  sheetList.map(item => {
                    return (
                      <MenuItem
                        onClick={() => {
                          if (item.sheetId === sheetId) return;
                          setSheetId(item.sheetId);
                          setSheetName(item.sheetName);
                          setAppName('');
                          setAppId(currentAppId);
                          setShowMenu(false);
                        }}
                      >
                        {item.sheetName}
                      </MenuItem>
                    );
                  })
                ) : (
                  <MenuItem className="Gray_9">{_l('暂无搜索结果')}</MenuItem>
                )}
              </Menu>
              <div
                className="otherWorksheet"
                onClick={() => {
                  setShowSelectDialog(true);
                  setShowMenu(false);
                }}
              >
                {_l('其他应用下的工作表')}
              </div>
            </WorksheetListWrap>
          );
        }}
        popupAlign={{
          points: ['tl', 'bl'],
          offset: [0, 3],
          overflow: {
            adjustX: true,
            adjustY: true,
          },
        }}
      >
        <div className={cx('settingWorksheetInput')}>
          <div className="overflow_ellipsis">
            {sheetName ? (
              <span className={cx(isSheetDelete ? 'Red' : 'Gray')}>
                {isSheetDelete ? _l('工作表已删除') : sheetName}
                {appName && <span>（{appName}）</span>}
              </span>
            ) : (
              <span className="Gray_bd">{_l('选择工作表')}</span>
            )}
          </div>
          <div className="edit">
            <i className="icon-arrow-down-border"></i>
          </div>
        </div>
      </Trigger>
      {showSelectDialog && (
        <SelectWorksheet
          globalSheetInfo={globalSheetInfo}
          onClose={() => {
            setShowSelectDialog(false);
          }}
          onOk={data => {
            setAppId(data.appId);
            setAppName(data.appName);
            setSheetId(data.sheetId);
          }}
        />
      )}
    </SearchWorksheetWrap>
  );
}
