// Native type 17 uses SOC country identities. Display names are never join keys.
export const worldMapValues = input => {
  if (!Array.isArray(input)) throw new Error('Invalid world map values');
  const seen = new Set();
  return input.map(item => {
    if (!item || !/^[A-Z]{3}$/.test(item.code) || typeof item.value !== 'number' || !Number.isFinite(item.value) || seen.has(item.code)) {
      throw new Error('Invalid or duplicate world country value');
    }
    seen.add(item.code);
    return { code: item.code, value: item.value };
  });
};

const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export const worldMapPopup = properties => {
  const name = escapeHTML(properties.NAME_CHN || properties.NAME_ENG || properties.SOC || '');
  const value = properties.value;
  return `<span>${name}${value === undefined || value === null ? '' : `: ${escapeHTML(value)}`}</span>`;
};

export const loadWorldMapGeometry = async (fetcher, signal) => {
  const resources = ['countries', 'lines'];
  const results = await Promise.all(resources.map(async resource => {
    const response = await fetcher(`/report_api/map/world/${resource}.geojson`, { signal, credentials: 'same-origin' });
    if (!response.ok) throw new Error(`World geometry unavailable (${response.status})`);
    const data = await response.json();
    const types = resource === 'countries' ? ['Polygon', 'MultiPolygon'] : ['LineString', 'MultiLineString'];
    if (!data || data.type !== 'FeatureCollection' || !Array.isArray(data.features) || !data.features.length ||
      data.features.some(feature => !feature.geometry || !types.includes(feature.geometry.type) || !feature.properties)) {
      throw new Error('Invalid world geometry resource');
    }
    return data;
  }));
  return { fill: results[0], line: results[1] };
};

export const worldMapColorScale = (data, theme) => {
  const hex = /^#[0-9a-f]{6}$/i.test(theme || '') ? theme : '#2196f3';
  const rgb = [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16));
  const values = data.map(item => item.value);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 0;
  return value => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '#e5eaf0';
    const proportion = max === min ? 1 : 0.2 + 0.8 * Math.max(0, Math.min(1, (value - min) / (max - min)));
    return `rgb(${rgb.map(channel => Math.round(255 + (channel - 255) * proportion)).join(',')})`;
  };
};
