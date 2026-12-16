import React, { Fragment, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Tooltip } from 'antd';
import Trigger from 'rc-trigger';
import { Menu, MenuItem } from 'ming-ui';
import cx from 'classnames';
import styled from 'styled-components';
import worksheetAjax from 'src/api/worksheet';

import _ from 'lodash';
import { SettingItem } from '../../styled';
import './FieldRecycleBin.less';

import SelectWorksheet from './SelectWorksheetDialog';

const IntroWrap = styled.div`
  .title {
    display: flex;
    align-items: center;
    .icon {
      font-size: 18px;
      color: #757575;
    }
    > span {
      margin-left: 8px;
      font-size: 15px;
      font-weight: 700;
    }
  }
`;

const WidgetInheritWrap = styled.div`
  position: absolute;
  background: #fff;
  top: 0;
  left: 0;
  width: 100%;
  padding: 17px 20px;
  bottom: 0;
  z-index: 9;
  overflow: auto;
  overflow-x: hidden;
  .labelBetween {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .settingWorksheetInput {
    border: 1px solid #ddd;
    border-radius: 3px;
    color: #bdbdbd;
    line-height: 34px;
    padding: 0 12px;
    background: #fff;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    &.hasValue:hover {
      .edit {
        display: none;
      }
      .clear-wrapper {
        display: block;
      }
    }
    .edit {
      font-size: 15px;
      color: #9e9e9e;
    }
    .clear-wrapper {
      font-size: 15px;
      color: #9e9e9e;
      display: none;
    }
    &.disabled {
      cursor: not-allowed;
      background: #f7f7f7;
      .edit {
        display: none;
      }
      .clear-wrapper {
        display: none;
      }
    }
  }
`;

const WorksheetListWrap = styled.div`
  border-radius: 3px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.13), 0 2px 6px rgba(0, 0, 0, 0.1);
  width: 100%;
  border: 1px solid #eee;
  background-color: #fff;
  .MenuBox {
    position: relative !important;
  }
  .ming.Menu {
    width: 100%;
    max-height: 300px;
    overflow-x: hidden;
    box-shadow: none !important;
    position: relative;
    border-radius: unset;
  }
  .otherWorksheet {
    width: 100%;
    padding: 6px 0;
    box-sizing: border-box;
    border-top: 1px solid #eaeaea;
    background: #ffffff;
    cursor: pointer;
    position: relative;
    z-index: 11;
    .otherMenuItem {
      padding: 0 16px;
      line-height: 32px;
      &:hover {
        color: #fff !important;
        background-color: #1e88e5 !important;
      }
    }
  }
`;

function WidgetInheritSetting(props) {
  const { globalSheetInfo, handleChange, inheritInfo: { inheritWsList = [] } = {} } = props;
  const { appId: currentAppId, worksheetId } = globalSheetInfo;

  const [inheritableWsList, setInheritableWsList] = useState([]);
  const [originInheritableWsList, setOriginInheritableWsList] = useState([]);
  const [isSheetDelete, setIsSheetDelete] = useState(false);

  const [showMenu, setShowMenu] = useState(false);
  const [visible, setVisible] = useState(false);

  const handleSearch = _.throttle(value => {
    setInheritableWsList(
      value ? originInheritableWsList.filter(i => (i.name || '').indexOf(value) > -1) : originInheritableWsList,
    );
  }, 300);

  useEffect(() => {
    worksheetAjax
      .getInheritableWsList({
        wsId: worksheetId,
        appId: currentAppId,
      })
      .then(data => {
        setInheritableWsList(data || []);
        setOriginInheritableWsList(data || []);
      });
  }, []);

  return (
    <WidgetInheritWrap>
      <IntroWrap>
        <div className="title relative">
          <i className="icon Font20 icon-shareLink" />
          <span>{_l('表单继承')}</span>
        </div>
      </IntroWrap>

      <SettingItem>
        <div className="settingItemTitle Normal labelBetween">
          {_l('继承表单')}
          <Tooltip title={_l('点击，手动刷新继承的字段')}>
            <div className="flexCenter Normal">
              <i
                className={cx('icon icon-task-later refresh Gray_9e Font18 pointer ThemeHoverColor3 mTop2')}
                onClick={() => {
                  handleChange({
                    inheritWsListChangeTimeStamp: +new Date(),
                  });
                }}
              />
            </div>
          </Tooltip>
        </div>
        <Trigger
          action={['click']}
          popupVisible={showMenu}
          onPopupVisibleChange={showMenuValue => {
            setShowMenu(showMenuValue);
          }}
          popupStyle={{ width: 292 }}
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
                  {inheritableWsList.length > 0 ? (
                    inheritableWsList.map(item => {
                      return (
                        <MenuItem
                          onClick={() => {
                            setShowMenu(false);
                            if (item.wsId === (inheritWsList[0] && inheritWsList[0].wsId)) return;
                            worksheetAjax
                              .saveWsInheritRelation({
                                wsId: worksheetId,
                                inheritWsIds: [item.wsId],
                              })
                              .then(() => {
                                handleChange({
                                  inheritWsList: inheritableWsList.filter(i => i.wsId === item.wsId),
                                  inheritWsListChangeTimeStamp: +new Date(),
                                });
                              });
                          }}
                        >
                          {item.name}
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
                    setShowMenu(false);
                    setVisible(true);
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
          <div className={cx('settingWorksheetInput', { hasValue: !!inheritWsList.length })}>
            <div className="overflow_ellipsis">
              {inheritWsList.length ? (
                <span className={cx(isSheetDelete ? 'Red' : 'Gray')}>
                  {isSheetDelete ? _l('工作表已删除') : inheritWsList[0].name}
                  {inheritWsList[0].appId === currentAppId ? <span>{_l('（本应用）')}</span> : <span>（{inheritWsList[0].appName}）</span>}
                </span>
              ) : (
                <span className="Gray_bd">{_l('选择工作表')}</span>
              )}
            </div>
            <div
              className="clear-wrapper"
              onClick={e => {
                e.stopPropagation();
                worksheetAjax
                  .saveWsInheritRelation({
                    wsId: worksheetId,
                    inheritWsIds: [],
                  })
                  .then(() => {
                    handleChange({
                      inheritWsList: [],
                      inheritWsListChangeTimeStamp: +new Date(),
                    });
                  });
              }}
            >
              <i className="icon-clear"></i>
            </div>
            <div className="edit">
              <i className="icon-arrow-down-border"></i>
            </div>
          </div>
        </Trigger>
      </SettingItem>
      {visible && (
        <SelectWorksheet
          {...props}
          wsId={inheritWsList[0] && inheritWsList[0].wsId}
          appId={inheritWsList[0] && inheritWsList[0].appId}
          appName={inheritWsList[0] && inheritWsList[0].appName}
          onClose={() => {
            setVisible(false);
          }}
          onOk={data => {
            setVisible(false);
            if (data.wsId === (inheritWsList[0] && inheritWsList[0].wsId)) return;
            worksheetAjax
              .saveWsInheritRelation({
                wsId: worksheetId,
                inheritWsIds: [data.wsId],
              })
              .then(() => {
                handleChange({
                  inheritWsList: [{ wsId: data.wsId, appName: data.appName, appId: data.appId }],
                  inheritWsListChangeTimeStamp: +new Date(),
                });
              });
          }}
        />
      )}
    </WidgetInheritWrap>
  );
}

export default function WidgetInherit(props) {
  const {
    inheritInfo: { activeStatus = false } = {},
    setInheritInfo = () => {},
    setStyleInfo = () => {},
    setActiveWidget = () => {},
    setBatchActive = () => {},
  } = props;

  const handleChange = obj => {
    setInheritInfo(obj);
  };

  return (
    <Fragment>
      <div
        className={cx('fieldRecycleBinText', { active: activeStatus })}
        onClick={() => {
          setInheritInfo({ activeStatus: !activeStatus });
          if (!activeStatus) {
            setStyleInfo({ activeStatus: false });
          }
          setActiveWidget({});
          setBatchActive([]);
        }}
      >
        <i className="icon Font20 icon-shareLink" />
        <div className="recycle">{_l('表单继承')}</div>
      </div>
      {activeStatus &&
        createPortal(
          <WidgetInheritSetting {...props} handleChange={handleChange} />,
          document.getElementById('widgetConfigSettingWrap'),
        )}
    </Fragment>
  );
}
