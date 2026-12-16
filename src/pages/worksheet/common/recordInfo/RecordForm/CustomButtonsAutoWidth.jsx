// Adapted from mingdaocom/pd-openweb (Apache-2.0), ddff8736, CustomButtonsAutoWidth.
import React, { useRef, useState } from 'react';
import Trigger from 'rc-trigger';
import styled from 'styled-components';
import { Button, Icon, Menu } from 'ming-ui';
import CustomButtons from './CustomButtons';

const Con = styled.div`
  display: flex;
  align-items: center;
  min-width: 0;
  overflow: hidden;
  padding: 0 8px;
  .inlineActionSlot {
    flex-shrink: 0;
    margin-right: 6px;
  }
  .inlineActionSlot .recordCustomButton {
    width: 100% !important;
    height: 26px;
    min-height: 26px;
    padding: 0 8px;
  }
  .recordCustomButton:disabled {
    background: #ededed !important;
    border-color: #ededed !important;
    color: #888 !important;
  }
  .rowActionsMore {
    flex: 0 0 32px;
    padding: 0;
    margin: 0;
  }
`;

const MENU_WIDTH = 32;
const BUTTON_GAP = 6;
const CELL_PADDING = 16;

export function measureRowActions(buttons, appearance, measureText) {
  if (!buttons.length) return [];
  const buttonWidth = appearance.style === 3
    ? 30
    : Math.min(144, Math.max(68, ...buttons.map(button =>
      Math.ceil(measureText(button.name || '')) + 30 + (appearance.icon ? 18 : 0),
    )));
  return buttons.map(() => buttonWidth + BUTTON_GAP);
}

export function getRowActionsWidth(widths, limit) {
  if (!widths.length) return 0;
  const visibleWidth = widths.slice(0, limit).reduce((sum, width) => sum + width, CELL_PADDING);
  const totalWidth = visibleWidth + (widths.length > limit ? MENU_WIDTH : 0);
  return Math.max(120, totalWidth);
}

export function fitRowActions(widths, limit, columnWidth) {
  let remaining = columnWidth - CELL_PADDING;
  const count = Math.min(widths.length, limit);
  for (let index = 0; index < count; index += 1) {
    remaining -= widths[index];
    if (remaining < (index + 1 < widths.length ? MENU_WIDTH : 0)) return index;
  }
  return count;
}

export default function CustomButtonsAutoWidth({ widths, columnWidth, appearance, buttons, ...props }) {
  const [popupVisible, setPopupVisible] = useState(false);
  const dialogActive = useRef(false);
  const visible = fitRowActions(widths, appearance.btncount, columnWidth);
  const updatePopupVisible = value => {
    if (value || !dialogActive.current) setPopupVisible(value);
  };
  return (
    <Con>
      <CustomButtons
        {...props}
        inlineAppearance={appearance}
        inlineButtonWidth={widths[0] - BUTTON_GAP}
        buttons={buttons.slice(0, visible)}
      />
      {visible < buttons.length && (
        <Trigger
          action={['click']}
          popupVisible={popupVisible}
          onPopupVisibleChange={updatePopupVisible}
          popupAlign={{ points: ['tr', 'br'], offset: [0, 4], overflow: { adjustX: true, adjustY: true } }}
          popup={
            <Menu style={{ position: 'relative', width: 240, maxHeight: 300, overflowY: 'auto' }}>
              <CustomButtons
                {...props}
                type="menu"
                buttons={buttons.slice(visible)}
                setCustomButtonActive={active => {
                  dialogActive.current = active;
                  if (!active) setPopupVisible(false);
                }}
              />
            </Menu>
          }
        >
          <Button
            className="rowActionsMore"
            type="ghost"
            size="small"
            aria-label={_l('更多操作')}
            aria-expanded={popupVisible}
          >
            <Icon icon="more_horiz" />
          </Button>
        </Trigger>
      )}
    </Con>
  );
}
