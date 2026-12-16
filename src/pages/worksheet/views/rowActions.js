import { useEffect, useState } from 'react';
import { chunk, uniq } from 'lodash';
import worksheetAjax from 'src/api/worksheet';

const EMPTY = [];

export function readRowActions(value) {
  const items = safeParse(value, 'array');
  return Array.isArray(items) ? items.filter(item => item && item.type && item.id) : EMPTY;
}

export function readRowActionStyle(value) {
  const saved = safeParse(value) || {};
  const boundedCount = (value, fallback) => /^[0-5]$/.test(String(value)) ? Number(value) : fallback;
  const style = Number(saved.style);
  return {
    style: [2, 3].includes(style) ? style : 1,
    icon: Number(saved.icon) === 0 ? 0 : 1,
    btncount: boundedCount(saved.btncount, 1),
    primarycount: boundedCount(saved.primarycount, 1),
  };
}

export function useRowActions({ worksheetId, viewId, setting, rows, enabled, definitions }) {
  const [result, setResult] = useState();
  useEffect(() => {
    if (!enabled || !worksheetId || !viewId || !readRowActions(setting).some(item => item.type === 'btn')) return;

    let active = true;
    const rowIds = uniq(rows.filter(row => row.rowid && !row.__groupHeader).map(row => row.rowid));
    Promise.all((rowIds.length ? chunk(rowIds, 250) : [[]]).map(ids =>
      worksheetAjax.checkWorksheetRowsBtn({ worksheetId, viewId, rowIds: ids }),
    )).then(
      responses => {
        if (!active) return;
        const byId = new Map();
        responses.forEach(response => {
          (Array.isArray(response) ? response : EMPTY).forEach(({ rowIds, ...button }) => {
            if (!byId.has(button.btnId)) byId.set(button.btnId, { ...button, eligible: new Set() });
            (rowIds || EMPTY).forEach(id => byId.get(button.btnId).eligible.add(id));
          });
        });
        setResult({ worksheetId, viewId, setting, rows, definitions, buttons: Array.from(byId.values()) });
      },
      () => {
        if (active) setResult(undefined);
      },
    );

    return () => {
      active = false;
    };
  }, [worksheetId, viewId, setting, rows, enabled, definitions]);

  if (!enabled || !result || result.viewId !== viewId || result.worksheetId !== worksheetId || result.setting !== setting) {
    return EMPTY;
  }
  return result.rows === rows && result.definitions === definitions
    ? result.buttons
    : result.buttons.map(button => ({ ...button, eligible: new Set() }));
}
