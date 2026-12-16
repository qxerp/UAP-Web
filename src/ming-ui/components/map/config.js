/**
 * 地图服务配置
 *
 * 配置优先级（从高到低）：
 * 1. 组件 prop：provider="amap"
 * 2. 运行时全局变量：window.__MAP_PROVIDER__
 * 3. 构建时环境变量：process.env.MAP_PROVIDER
 * 4. 默认值：'tdt'（天地图）
 *
 * 切换方法：
 * - 修改此文件的 MAP_PROVIDER 默认值
 * - 或在 HTML 中设置 window.__MAP_PROVIDER__ = 'amap'
 * - 或构建时设置环境变量 MAP_PROVIDER=amap
 */

// 高德地图 Key
export const AMAP_KEY = 'c432c25e0a35580863d3177eb76cc3b9';

// 天地图 Key
export const TDT_KEY = 'dd5c5d05df60ab4eef29010ef2cf8e10';

// 天地图 SDK URL
export const TDT_SDK_URL = `http://api.tianditu.gov.cn/api?v=4.0&tk=${TDT_KEY}`;

// 默认地图提供者：'tdt'（天地图）或 'amap'（高德地图）
export const MAP_PROVIDER =
  (typeof window !== 'undefined' && window.__MAP_PROVIDER__) ||
  (typeof process !== 'undefined' && process.env.MAP_PROVIDER) ||
  'tdt';
