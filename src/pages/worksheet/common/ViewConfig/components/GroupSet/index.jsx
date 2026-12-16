import React from 'react';
import cx from 'classnames';
import _ from 'lodash';
import { Icon } from 'ming-ui';
import { updateViewAdvancedSetting } from 'src/pages/worksheet/common/ViewConfig/util';
import NavShow from 'src/pages/worksheet/common/ViewConfig/components/navGroup/NavShow';
import { getSetDefault, NAVSHOW_TYPE } from 'src/pages/worksheet/common/ViewConfig/components/navGroup/util';
import { filterOnlyShowField, getIconByType } from 'src/pages/widgetConfig/util';
import { setSysWorkflowTimeControlFormat } from 'src/pages/worksheet/views/CalendarView/util';
import { SwitchStyle } from 'src/pages/worksheet/common/ViewConfig/components/style';
import { GROUP_OPEN_OPTIONS, canSetGroup } from './config';
import { Wrap } from './style';

const NAV_GROUP_MAPPING = {
  navfilters: 'groupfilters',
  navshow: 'groupshow',
  navsorts: 'groupsorts',
  customitems: 'groupcustom',
};

function groupSettingOf(view) {
  return _.get(safeParse(_.get(view, 'advancedSetting.groupsetting'), 'array'), '[0]') || {};
}

export default function GroupSet(props) {
  const { worksheetControls = [], view = {}, updateCurrentView, columns, currentSheetInfo = {}, worksheetId = '', appId } = props;
  const setting = groupSettingOf(view);
  const groupControlId = setting.controlId;
  const groupControl = _.find(worksheetControls, { controlId: groupControlId });
  const fields = setSysWorkflowTimeControlFormat(
    filterOnlyShowField(worksheetControls).filter(item => canSetGroup(item, worksheetId)),
    currentSheetInfo.switches || [],
  );
  const isValidField = !!groupControl && fields.some(item => item.controlId === groupControlId);

  const updateAdvancedSetting = data => {
    updateCurrentView({
      ...view,
      appId,
      advancedSetting: updateViewAdvancedSetting(view, data),
      editAttrs: ['advancedSetting'],
      editAdKeys: Object.keys(data),
    });
  };

  const buildSetting = data => {
    const normalized = { ...data, type: data.type === 30 ? data.sourceControlType : data.type };
    const defaults = getSetDefault(normalized);
    const groupshow = _.get(view, 'advancedSetting.groupshow');
    return {
      groupsetting: JSON.stringify([{ ..._.pick(defaults, ['controlId', 'isAsc', 'viewId', 'filterType']) }]),
      groupsorts: '',
      groupcustom: '',
      groupshow: [26, 27, 48].includes(normalized.type) ? '1' : !['0', '1'].includes(String(groupshow)) ? '0' : groupshow,
      groupfilters: JSON.stringify([]),
      groupopen: _.get(view, 'advancedSetting.groupopen') || '2',
    };
  };

  const clearGroup = () => {
    updateAdvancedSetting({
      groupsetting: '',
      groupsorts: '',
      groupcustom: '',
      groupshow: '',
      groupfilters: '',
      groupempty: '',
      groupopen: '',
    });
  };

  return (
    <Wrap>
      {groupControlId ? (
        <div className="hasData">
          <div className="viewSetTitle">{_l('分组')}</div>
          <div className="Gray_75 mTop8">{_l('将所选字段的字段值作为分组显示记录（显示前50个）')}</div>
          <div className="Bold mTop25">{_l('分组字段')}</div>
          <div className="fieldList mTop8">
            {fields.map(item => (
              <div
                key={item.controlId}
                className={cx('fieldItem flexRow alignItemsCenter pointer', { active: item.controlId === groupControlId })}
                onClick={() => {
                  if (item.controlId !== groupControlId) {
                    updateAdvancedSetting(buildSetting(item));
                  }
                }}
              >
                <span className={cx('radio', { checked: item.controlId === groupControlId })} />
                <Icon icon={getIconByType(item.type)} className="Gray_9e Font16 mRight6" />
                <span className="flex overflow_ellipsis">{item.controlName}</span>
              </div>
            ))}
            {!isValidField && <div className="Red mTop8">{groupControl ? _l('该字段不支持') : _l('字段已删除')}</div>}
            <div className="ThemeColor3 pointer mTop8" onClick={clearGroup}>
              {_l('清除分组')}
            </div>
          </div>
          {isValidField && (
            <NavShow
              params={{
                types: NAVSHOW_TYPE.filter(item => {
                  if ([9, 10, 11].includes(groupControl.type)) return item.value !== '3';
                  return true;
                }),
                txt: _l('显示项'),
              }}
              value={_.get(view, 'advancedSetting.groupshow') || '0'}
              navfilters={_.get(view, 'advancedSetting.groupfilters') || '[]'}
              advancedSetting={{
                ...view.advancedSetting,
                navshow: _.get(view, 'advancedSetting.groupshow'),
                navfilters: _.get(view, 'advancedSetting.groupfilters'),
              }}
              filterInfo={{
                allControls: worksheetControls,
                globalSheetInfo: _.pick(currentSheetInfo, [
                  'appId',
                  'groupId',
                  'name',
                  'projectId',
                  'roleType',
                  'worksheetId',
                  'switches',
                ]),
                columns,
                viewControl: groupControlId,
              }}
              onChange={newValue => {
                const advancedSetting = {};
                Object.keys(NAV_GROUP_MAPPING).forEach(navKey => {
                  if (Object.prototype.hasOwnProperty.call(newValue, navKey)) {
                    advancedSetting[NAV_GROUP_MAPPING[navKey]] = newValue[navKey];
                  }
                });
                if (Object.keys(advancedSetting).length) updateAdvancedSetting(advancedSetting);
              }}
            />
          )}
          {isValidField && (
            <div className="mTop16">
              <div className="Bold mBottom8">{_l('排序')}</div>
              <div className="flexRow">
                {[
                  { value: true, text: _l('升序') },
                  { value: false, text: _l('降序') },
                ].map(item => (
                  <div
                    key={String(item.value)}
                    className={cx('openItem pointer', { active: (setting.isAsc !== false) === item.value })}
                    onClick={() => {
                      const next = { ...setting, isAsc: item.value };
                      updateAdvancedSetting({ groupsetting: JSON.stringify([next]) });
                    }}
                  >
                    {item.text}
                  </div>
                ))}
              </div>
            </div>
          )}
          {isValidField && (
            <SwitchStyle className="mTop16">
              <Icon
                icon={_.get(view, 'advancedSetting.groupempty') === '1' ? 'ic_toggle_on' : 'ic_toggle_off'}
                className="Font28 Hand"
                onClick={() => {
                  updateAdvancedSetting({
                    groupempty: _.get(view, 'advancedSetting.groupempty') === '1' ? '' : '1',
                  });
                }}
              />
              <div className="switchText InlineBlock Normal mLeft12">{_l('显示“未分组”')}</div>
            </SwitchStyle>
          )}
          <div className="Bold mTop24">{_l('分组默认状态')}</div>
          <div className="flexRow mTop8">
            {GROUP_OPEN_OPTIONS.map(item => (
              <div
                key={item.value}
                className={cx('openItem pointer', { active: (_.get(view, 'advancedSetting.groupopen') || '2') === item.value })}
                onClick={() => updateAdvancedSetting({ groupopen: item.value })}
              >
                {item.text}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="noData">
          <h6>{_l('分组')}</h6>
          <p className="Gray_75">{_l('将所选字段的字段值作为分组显示记录（显示前50个）')}</p>
          <div className="fieldList">
            {fields.map(item => (
              <div
                key={item.controlId}
                className="fieldItem flexRow alignItemsCenter pointer"
                onClick={() => updateAdvancedSetting(buildSetting(item))}
              >
                <span className="radio" />
                <Icon icon={getIconByType(item.type)} className="Gray_9e Font16 mRight6" />
                <span className="flex overflow_ellipsis">{item.controlName}</span>
              </div>
            ))}
            {!fields.length && <div className="Gray_9e mTop16">{_l('没有可用于分组的字段')}</div>}
          </div>
        </div>
      )}
    </Wrap>
  );
}
