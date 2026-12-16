// Adapted from mingdaocom/pd-openweb (Apache-2.0), ddff8736, RowBtn / RowBtnList.
import React, { useState } from 'react';
import { Button, Checkbox, Icon } from 'ming-ui';
import SortableList from 'ming-ui/components/SortableList';
import withClickAway from 'ming-ui/decorators/withClickAway';
import { readRowActions, readRowActionStyle } from 'worksheet/views/rowActions';
import './CustomBtn.less';

const ButtonPicker = withClickAway(function ButtonPicker({ buttons, onAdd }) {
  return (
    <div className="btnListBoxMain">
      <div className="btnListBox">
        <ul className="btnListUl">
          <li className="Gray_9e">{_l('选择已有按钮')}</li>
          {buttons.map(button => (
            <li key={button.btnId} className="btnList">
              <button type="button" className="Border0 WhiteBG Hand w100 TxtLeft" onClick={() => onAdd(button.btnId)}>
                <Icon className="mRight8" icon={button.icon || 'custom_actions'} />
                {button.name}
              </button>
            </li>
          ))}
          {!buttons.length && <li className="Gray_9e">{_l('没有可添加的按钮')}</li>}
        </ul>
      </div>
    </div>
  );
});

export default function RowBtn({ view, btnList, onChange, onEdit }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const { actioncolumn, acstyle } = view.advancedSetting || {};
  const actions = readRowActions(actioncolumn);
  const appearance = readRowActionStyle(acstyle);
  const byId = new Map(btnList.map(button => [button.btnId, button]));
  const items = actions.filter(item => item.type === 'btn').map(item => ({ ...item, button: byId.get(item.id) }));
  const ids = new Set(items.map(item => item.id));
  const available = btnList.filter(button => !ids.has(button.btnId));
  const saveActions = value => onChange({ actioncolumn: JSON.stringify(value) });
  const saveStyle = value => onChange({ acstyle: JSON.stringify({ ...appearance, ...value }) });

  return (
    <div className="customBtnBox mTop13">
      {!!items.length && (
        <SortableList
          items={items}
          itemKey="id"
          useDragHandle
          helperClass="customBtnSortableList"
          itemClassName="customBtn alignItemsCenter"
          onSortEnd={list => {
            const ordered = list.map(({ id, type }) => ({ id, type }));
            saveActions(actions.map(item => item.type === 'btn' ? ordered.shift() : item));
          }}
          renderItem={({ item, DragHandle }) => (
            <React.Fragment>
              <DragHandle className="alignItemsCenter flexRow">
                <Icon className="mRight10 mLeft7 Font16 Hand Gray_9e" icon="drag" />
              </DragHandle>
              <button
                type="button"
                className="Border0 WhiteBG TxtLeft Hand con flex overflow_ellipsis"
                disabled={!item.button}
                onClick={() => onEdit(item.id)}
              >
                <Icon className="mRight8" icon={(item.button || {}).icon || 'custom_actions'} />
                {(item.button || {}).name || _l('已删除')}
              </button>
              <button
                type="button"
                className="Border0 WhiteBG Hand mRight12 Gray_75"
                aria-label={_l('移除按钮')}
                onClick={() => saveActions(actions.filter(action => action.type !== 'btn' || action.id !== item.id))}
              >
                <Icon icon="delete2" />
              </button>
            </React.Fragment>
          )}
        />
      )}
      <div className="Relative mTop16">
        <Button fullWidth type="ghost" aria-expanded={pickerOpen} onClick={() => setPickerOpen(!pickerOpen)}>
          <Icon icon="add" className="mRight8" />
          {_l('添加按钮')}
        </Button>
        {pickerOpen && (
          <ButtonPicker
            buttons={available}
            onClickAway={() => setPickerOpen(false)}
            onAdd={id => {
              saveActions([...actions, { type: 'btn', id }]);
              setPickerOpen(false);
            }}
          />
        )}
      </div>

      <div className="flexRow alignItemsCenter mTop20 mBottom10">
        <span className="flex Bold">{_l('按钮样式')}</span>
        {appearance.style !== 3 && (
          <Checkbox checked={appearance.icon !== 0} text={_l('显示图标')} onClick={() => saveStyle({ icon: appearance.icon ? 0 : 1 })} />
        )}
      </div>
      <div className="flexRow" role="group" aria-label={_l('按钮样式')}>
        {[_l('标准'), _l('文字'), _l('仅图标')].map((name, index) => (
          <Button
            className="flex mRight8"
            key={name}
            size="small"
            type={appearance.style === index + 1 ? 'primary' : 'ghost'}
            aria-pressed={appearance.style === index + 1}
            onClick={() => saveStyle({ style: index + 1 })}
          >
            {name}
          </Button>
        ))}
      </div>
      <p className="Gray_75 mTop12">{_l('默认直接显示 1 个按钮，最多可设置 5 个。超出的按钮收进更多菜单。')}</p>
      {(appearance.style === 1 ? ['btncount', 'primarycount'] : ['btncount']).map(key => (
        <label key={key} className="flexRow alignItemsCenter mTop12">
          <span className="flex">{key === 'btncount' ? _l('显示按钮数量') : _l('首要按钮数量')}</span>
          <select
            aria-label={key === 'btncount' ? _l('显示按钮数量') : _l('首要按钮数量')}
            value={appearance[key]}
            onChange={event => saveStyle({ [key]: Number(event.target.value) })}
          >
            {[0, 1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      ))}
      {appearance.style === 1 && <p className="Gray_75 mTop8">{_l('首要按钮使用配置的底色，其余按钮使用描边样式。')}</p>}
    </div>
  );
}
