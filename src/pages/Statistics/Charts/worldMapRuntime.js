import { worldMapValues, worldMapPopup, worldMapColorScale } from './worldMapData';

// Geometry is already fetched and validated. A per-instance subclass avoids the
// district library's mutable global data config and hidden CDN fetches.
export const createWorldMapRuntime = ({ container, Scene, Mapbox, WorldLayer, geometry, values, bubble, color = '#2196f3', onReady = () => {}, onError = () => {} }) => {
  const data = worldMapValues(values);
  const fillColor = worldMapColorScale(data, color);
  const codes = new Set(data.map(item => item.code));
  const max = Math.max(1, ...data.map(item => Math.abs(item.value)));
  let reportLayerFailure;
  class LocalWorldLayer extends WorldLayer {
    loadData() {
      // WorldLayer does not catch its own asynchronous addFillLayer errors.
      // Catch the continuation as well as resource loading to avoid a stranded
      // loading scene when WebGL initialization fails.
      return {
        then: (loaded, failed) => Promise.resolve([geometry.fill, geometry.line, []])
          .then(loaded, failed).catch(error => reportLayerFailure(error)),
      };
    }
    addBubbleLayer(labels, type) {
      const seen = new Set();
      return super.addBubbleLayer(labels.filter(label => {
        if (!codes.has(label.SOC) || seen.has(label.SOC)) return false;
        seen.add(label.SOC);
        return true;
      }), type);
    }
  }
  const scene = new Scene({ id: container, logoVisible: false, map: new Mapbox({ center: [0, 20], pitch: 0, style: 'blank', zoom: 1, minZoom: 0, maxZoom: 8 }) });
  let layer;
  let disposed = false;
  let ready = false;
  let destroyed = false;
  const cleanup = () => {
    if (destroyed) return;
    destroyed = true;
    let cleanupError;
    try { if (layer) layer.destroy(); } catch (error) { cleanupError = error; }
    try { scene.destroy(); } catch (error) { cleanupError = cleanupError || error; }
    if (cleanupError && !disposed) onError(cleanupError);
  };
  reportLayerFailure = error => {
    const notify = !disposed;
    disposed = true;
    cleanup();
    if (notify) onError(error);
  };
  scene.on('error', error => {
    if (!disposed) onError(error);
  });
  scene.on('loaded', () => {
    if (disposed) return;
    try {
      layer = new LocalWorldLayer(scene, {
        data, joinBy: ['SOC', 'code'], geoDataLevel: 1, simplifyTolerance: false,
        label: { enable: false }, showBorder: true, autoFit: true,
        popup: { enable: true, Html: worldMapPopup },
        fill: bubble ? { color: '#e5eaf0' } : { color: { field: 'value', values: fillColor }, style: { opacity: 0.85 } },
        bubble: { enable: !!bubble, color, size: { field: 'value', values: value => typeof value === 'number' && Number.isFinite(value) ? 4 + 24 * Math.sqrt(Math.abs(value) / max) : 0 } },
      });
      layer.on('loaded', () => {
        ready = true;
        // WorldLayer completes its microtask even if React unmounts during load.
        // Defer destruction until then so it cannot add layers to a dead scene.
        if (disposed) cleanup();
        else onReady();
      });
    } catch (error) {
      cleanup();
      if (!disposed) onError(error);
    }
  });
  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      if (!layer || ready) cleanup();
    },
  };
};
