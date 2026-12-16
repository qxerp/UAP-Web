import React from 'react';

export default function WorldMapSettings({ country = {}, onChangeCurrentReport }) {
  return (
    <div className="mBottom20">
      <div className="Bold mBottom12">{_l('未标注坐标系的历史定位')}</div>
      <select
        aria-label={_l('历史定位坐标系')}
        value={country.legacyCoordinateSystem || ''}
        onChange={event => onChangeCurrentReport({ country: { ...country, world: true, geoDataLevel: 1, legacyCoordinateSystem: event.target.value } }, true)}
      >
        <option value="">{_l('不推断（计入未匹配）')}</option>
        <option value="WGS84">{_l('按 WGS84 解析')}</option>
      </select>
      <div className="Gray_9e mTop8">{_l('仅在确认历史定位使用 WGS84 时选择解析；已有坐标系标记的记录按其标记处理。')}</div>
    </div>
  );
}
