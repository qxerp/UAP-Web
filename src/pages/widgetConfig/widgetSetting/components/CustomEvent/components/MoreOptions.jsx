import React, { Fragment, useState } from 'react';
import Trigger from 'rc-trigger';
import { Menu, MenuItem, Icon, Dropdown, Checkbox, Dialog } from 'ming-ui';
import { Tooltip } from 'antd';
import { EVENT_MORE_OPTIONS, FILTER_VALUE_ENUM, getEventDisplay, dealEventDisplay, ACTION_VALUE_ENUM } from '../config';
import { IconWrap } from '../style';
import { useSetState } from 'react-use';
import cx from 'classnames';
import update from 'immutability-helper';
import '../../../../styled/style.less';
import { SettingItem } from 'src/pages/widgetConfig/styled';
import { getAdvanceSetting, handleAdvancedSettingChange } from 'src/pages/widgetConfig/util/setting';
import { filterSysControls } from 'src/pages/widgetConfig/util';
import { v4 as uuidv4 } from 'uuid';
import worksheetAjax from 'src/api/worksheet';
import { getPathById } from '../../../../util/widgets';

// 查询工作表复制特殊处理
const dealEventActions = async ({
  currentCopyEventActions: eventActions,
  customQueryConfig,
  updateQueryConfigs,
  globalSheetInfo,
  currentControl,
}) => {
  const { filters = [], actions = [] } = eventActions || {};
  const newQueries = [];
  for (let f = 0; f < filters.length; f++) {
    const filter = filters[f];
    if (filter.valueType === FILTER_VALUE_ENUM.SEARCH_WORKSHEET) {
      const dynamicsrc = JSON.parse(_.get(filter, 'advancedSetting.dynamicsrc') || '{}');
      const query = _.find(customQueryConfig, { id: dynamicsrc.id });
      if (query) {
        const res = await worksheetAjax.saveQuery({
          ...query,
          id: '',
          appId: globalSheetInfo.appId,
          controlId: currentControl.controlId,
        });
        if (res && res.id) {
          newQueries.push({ ...query, id: res.id, controlId: res.controlId });
          dynamicsrc.id = res.id;
          filter.advancedSetting.dynamicsrc = JSON.stringify(dynamicsrc); // 更新为新的查询工作表
        }
      }
    }
  }
  for (let a = 0; a < actions.length; a++) {
    const action = actions[a];
    if (!_.isEmpty(action.actionItems)) action.actionItems = action.actionItems.filter(i => i.type !== '2');
    if (action.actionType == ACTION_VALUE_ENUM.SEARCH_WORKSHEET) {
      const dynamicsrc = JSON.parse(_.get(action, 'advancedSetting.dynamicsrc') || '{}');
      const query = _.find(customQueryConfig, { id: dynamicsrc.id });
      if (query) {
        const res = await worksheetAjax.saveQuery({
          ...query,
          id: '',
          appId: globalSheetInfo.appId,
          controlId: currentControl.controlId,
        });
        if (res && res.id) {
          newQueries.push({ ...query, id: res.id, controlId: res.controlId });
          dynamicsrc.id = res.id;
          action.advancedSetting.dynamicsrc = JSON.stringify(dynamicsrc); // 更新为新的查询工作表
        }
      }
    }
  }

  if (newQueries.length) {
    updateQueryConfigs(newQueries);
  }
};

function CopyCustomEvent(props) {
  const { data, allControls = [], index, widgets = [], onCancel, setWidgets, eventId, onChange, customQueryConfig, updateQueryConfigs, globalSheetInfo } = props;
  const [{ copyId, copyEventType, copyAction }, setData] = useSetState({
    copyId: '',
    copyEventType: '',
    copyAction: false,
  });

  const filterControls = filterSysControls(allControls)
    .filter(i => !_.includes([34], i.type))
    .map(i => ({ value: i.controlId, text: i.controlName }));

  const currentControl = _.find(allControls, a => a.controlId === copyId);
  const customEvent = getAdvanceSetting(data, 'custom_event') || [];
  const getEventData = () => {
    return currentControl ? dealEventDisplay(currentControl, getEventDisplay(currentControl)) : [];
  };

  const handleOk = async () => {
    if (!currentControl) return;
    // 当前复制的事件
    const copyEvent = _.find(customEvent, c => c.eventId === eventId);
    let currentCopyEventActions = _.get(copyEvent, ['eventActions', index]) || {};
    currentCopyEventActions = copyAction ? currentCopyEventActions : { ...currentCopyEventActions, actions: [] };
    await dealEventActions({
      currentCopyEventActions,
      customQueryConfig,
      updateQueryConfigs,
      globalSheetInfo,
      currentControl,
    });

    // 复制到新控件
    const targetControlEvent = getAdvanceSetting(currentControl, 'custom_event') || [];

    let newEvent = [];
    if (targetControlEvent.some(t => t.eventType === copyEventType)) {
      newEvent = targetControlEvent.map(item => {
        if (item.eventType === copyEventType) {
          return { ...item, eventActions: (item.eventActions || []).concat([currentCopyEventActions]) };
        }
        return item;
      });
    } else {
      newEvent = targetControlEvent.concat([
        {
          eventId: uuidv4(),
          eventType: copyEventType,
          eventActions: [currentCopyEventActions],
        },
      ]);
    }

    if (copyId === data.controlId) {
      onChange(handleAdvancedSettingChange(data, { custom_event: JSON.stringify(newEvent) }));
    } else {
      const [row, col] = getPathById(widgets, currentControl.controlId);
      const newWidgets = update(widgets, {
        [row]: {
          [col]: {
            $set: handleAdvancedSettingChange(currentControl, { custom_event: JSON.stringify(newEvent) }),
          },
        },
      });
      setWidgets(newWidgets);
    }
    alert(_l('复制成功'));
  };

  return (
    <Dialog
      width={480}
      visible={true}
      okDisabled={!(copyId && copyEventType)}
      title={_l('复制条件')}
      onCancel={onCancel}
      className="SearchWorksheetDialog"
      onOk={() => {
        handleOk();
        onCancel();
      }}
    >
      <SettingItem className="mTop0">
        <div className="settingItemTitle">{_l('复制到')}</div>
        <Dropdown
          data={filterControls}
          border
          isAppendToBody
          openSearch
          value={copyId || undefined}
          placeholder={_l('选择字段')}
          onChange={value => {
            if (copyId === value) return;
            setData({ copyId: value, copyEventType: '' });
          }}
        />
      </SettingItem>
      <SettingItem>
        <div className="settingItemTitle">{_l('事件')}</div>
        <Dropdown
          data={getEventData()}
          border
          isAppendToBody
          openSearch
          value={copyEventType || undefined}
          placeholder={_l('选择事件')}
          onChange={value => setData({ copyEventType: value })}
        />
      </SettingItem>
      <Checkbox
        className="mTop16"
        checked={copyAction}
        text={_l('包含执行动作')}
        onClick={checked => setData({ copyAction: !checked })}
      />
    </Dialog>
  );
}

export default function MoreOptions(props) {
  const { data, eventId, index, onChange, setFocusKey } = props;
  const customEvent = getAdvanceSetting(data, 'custom_event') || [];
  const [visible, setVisible] = useState(false);
  const [copyVisible, setCopyVisible] = useState(false);

  const handleClick = key => {
    if (key === 'edit') {
      setFocusKey(`${eventId}-${index}`);
      return;
    }
    if (key === 'copy') {
      setCopyVisible(true);
      return;
    }
    if (key === 'delete') {
      const newCustomEvent = customEvent.map(i => {
        if (i.eventId === eventId) {
          return update(i, {
            eventActions: {
              $splice: [[index, 1]],
            },
          });
        }
        return i;
      });
      onChange(handleAdvancedSettingChange(data, { custom_event: JSON.stringify(newCustomEvent) }));
      return;
    }
  };

  const menu = (
    <Menu className="customEventMoreOptions">
      {EVENT_MORE_OPTIONS.map(i => {
        const isDelete = i.value === 'delete';
        const eventActions = _.get(_.head(customEvent.filter(i => i.eventId === eventId)), 'eventActions') || [];

        const disabled = isDelete && eventActions.length === 1;
        return (
          <MenuItem
            className={cx({ isDanger: isDelete, disabled })}
            icon={<Icon icon={i.icon} className="Font15" />}
            onClick={e => {
              if (disabled) return;
              e.stopPropagation();
              handleClick(i.value);
              setVisible(false);
            }}
          >
            {i.text}
          </MenuItem>
        );
      })}
    </Menu>
  );
  return (
    <Fragment>
      <Trigger
        popup={menu}
        popupVisible={visible}
        onPopupVisibleChange={visible => {
          setVisible(visible);
        }}
        action={['click']}
        popupAlign={{
          points: ['tr', 'br'],
          offset: [-180, 5],
          overflow: { adjustX: true, adjustY: true },
        }}
        getPopupContainer={() => document.body}
      >
        <Tooltip title={_l('更多')} placement="bottom">
          <IconWrap className="icon-more_horiz mLeft16" />
        </Tooltip>
      </Trigger>

      {copyVisible && <CopyCustomEvent {...props} onCancel={() => setCopyVisible(false)} />}
    </Fragment>
  );
}
