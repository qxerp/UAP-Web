import React, { useEffect, useRef, useState } from 'react';
import api from '../api/report';
import Charts from '../Charts';
import { fillValueMap } from '../common';
import { observeChartSize } from './resize';
import { loadChartRuntime } from './runtime';
import './index.less';

const noop = () => {};

export default function StandaloneChart({ mode, identity }) {
  const container = useRef(null);
  const sequence = useRef(0);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({ loading: true });
  const key = JSON.stringify([mode, identity]);
  const current = state.key === key ? state : { loading: true };
  useEffect(() => observeChartSize(container.current, setSize), []);
  useEffect(() => {
    const request = ++sequence.current;
    let timer;
    setState({ key, loading: true });
    const fail = () => {
      clearTimeout(timer);
      if (request === sequence.current) { sequence.current += 1; setState({ key, error: true }); }
    };
    timer = setTimeout(fail, 30000);
    const args = mode === 'public' ? { shareId: identity.shareId } : { appId: identity.appId, reportId: identity.reportId, pageId: identity.pageId || '' };
    Promise.all([mode === 'public' ? api.getPublicChartData(args) : api.getEmbeddedChartData(args), loadChartRuntime()]).then(([result]) => {
      if (request !== sequence.current) return;
      clearTimeout(timer);
      try {
        if (!result || !Charts[result.reportType]) throw new Error('unsupported chart');
        setState({ key, data: fillValueMap(result) });
      } catch (error) { fail(); }
    }, fail);
    return () => { clearTimeout(timer); sequence.current += 1; };
  }, [key, retry]);
  const data = current.data;
  const Chart = data && Charts[data.reportType];
  const showTitle = data && data.displaySetup && data.displaySetup.showTitle !== false;
  const plotHeight = Math.max(1, size.height - (showTitle ? 42 : 0));
  return (
    <main ref={container} className={`standaloneChart statisticsCard-${identity.reportId || identity.shareId}`} aria-label={_l('统计图表')}>
      {current.loading && <div role="status" className="standaloneChartMessage">{_l('加载中…')}</div>}
      {current.error && <div role="alert" className="standaloneChartMessage">
        <p>{_l('无法加载图表，请检查分享状态、图表配置或访问权限。')}</p>
        <button type="button" onClick={() => setRetry(value => value + 1)}>{_l('重试')}</button>
      </div>}
      {data && showTitle && <header className="standaloneChartTitle" title={data.name}>{data.name}</header>}
      {data && size.width > 0 && size.height > 0 && <div className="standaloneChartPlot" style={{ width: size.width, height: plotHeight }}>
        <Chart key={`${key}:${retry}:${size.width}:${plotHeight}`} reportData={{ ...data, reportId: identity.reportId || identity.shareId }}
          loading={false} isThumbnail isViewOriginalData={false} sourceType={1}
          onChartError={() => setState({ key, error: true })}
          customPageConfig={{}} onOpenChartDialog={noop} requestOriginalData={noop} onUpdateScope={noop} />
      </div>}
    </main>
  );
}
