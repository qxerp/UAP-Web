import React, { useEffect, useMemo, useRef } from 'react';
import { arrayOf, bool, func, number, shape, string } from 'prop-types';
import { Provider } from 'react-redux';
import { get, isEqual, isFunction } from 'lodash';
import cx from 'classnames';
import styled from 'styled-components';
import RelateRecordTable from './RelateRecordTable';
import generateStore from './redux/store';
import { updateFilter } from './redux/action';
import { initialChanges } from './redux/reducer';

const Con = styled.div`
  position: relative;
  line-height: 1.5;
  ${({ useHeight }) => useHeight && 'height: 100%;'}
  ${({ isSplit }) => isSplit && 'flex: 1; overflow: hidden; display: flex; flex-direction: column;'}
`;

export default function RelateRecordTableIndex(props) {
  const {
    appId,
    control,
    allowEdit,
    pageSize,
    worksheetId,
    recordId,
    formData = [],
    sheetSwitchPermit,
    onCountChange,
  } = props;
  const cache = useRef({
    changes: { addedRecordIds: [], deletedRecordIds: [] },
  });
  const store = useMemo(() => {
    cache.current = {
      changes: { addedRecordIds: [], deletedRecordIds: [] },
    };
    return (
      control.store ||
      generateStore(control, { recordId, allowEdit, worksheetId, formData, pageSize, sheetSwitchPermit, appId })
    );
  }, [control.controlId, get(control, 'store.version')]);
  useEffect(() => {
    cache.current.storeVersion = store.version;
    store.subscribe(() => {
      if (cache.current.storeVersion !== store.version) return;
      const state = store.getState();
      const changed = !isEqual(cache.current.changes, state.changes) && !isEqual(state.changes, initialChanges);
      const newCount =
        !state.base.saveSync && typeof state.tableState.countForShow !== 'undefined'
          ? state.tableState.countForShow
          : state.tableState.count;
      if ((cache.current.count !== newCount || !recordId) && isFunction(onCountChange)) {
        onCountChange(newCount, get(state, 'base.isTab') ? get(state, 'changes.changed') : changed);
      }
      cache.current.count = newCount;
      cache.current.changes = state.changes;
    });
  }, [store.version]);
  const rawResultFilters = get(control, 'advancedSetting.resultfilters') || '';
  const resultFilters = typeof rawResultFilters === 'string' ? rawResultFilters : JSON.stringify(rawResultFilters);
  const filterInputs = control.type === 51
    ? JSON.stringify(formData.filter(item => resultFilters.includes(item.controlId)).map(item => [item.controlId, item.value]))
    : '';
  useEffect(() => {
    if (control.type !== 51) return;
    store.dispatch({ type: 'UPDATE_BASE', value: { formData, control, recordId } });
    if (store.getState().initialized) store.dispatch(updateFilter());
  }, [store, control.type, recordId, resultFilters, filterInputs]);
  useEffect(() => {
    store.dispatch({
      type: 'UPDATE_INIT_STATE',
      value: false,
    });
    store.dispatch({
      type: 'UPDATE_LOADING',
      value: true,
    });
    store.init();
  }, [store.version]);
  return (
    <Provider store={store}>
      <Con useHeight={props.useHeight} isSplit={props.isSplit} className={cx({ flexColumn: props.useHeight })}>
        <RelateRecordTable {...props} />
      </Con>
    </Provider>
  );
}

RelateRecordTableIndex.propTypes = {
  useHeight: bool,
  allowEdit: bool,
  pageSize: number,
  control: shape({}),
  worksheetId: string,
  recordId: string,
  formData: arrayOf(shape({})),
  sheetSwitchPermit: arrayOf(shape({})),
  onCountChange: func,
};
