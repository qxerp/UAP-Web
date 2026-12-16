import _ from 'lodash';
import { DYNAMIC_FROM_MODE } from '../config';

// Source controls and the target control can belong to different records.
export const filterDefaultSourceControls = (controls = [], { data = {}, from, writeObject } = {}, checkNested = false) => {
  // Button defaults read a snapshot of the source record, rather than creating
  // a live dependency on the target record. A copied worksheet can share IDs.
  if (from === DYNAMIC_FROM_MODE.CREATE_CUSTOM && [2, 3].includes(writeObject)) return controls;
  return controls.filter(control => {
    if (control.controlId === data.controlId) return false;
    if (!checkNested) return true;
    try {
      const defaults = JSON.parse(_.get(control, 'advancedSetting.defsource') || '[]');
      return !_.some(defaults, item => item.cid === data.controlId);
    } catch (error) {
      return false;
    }
  });
};
