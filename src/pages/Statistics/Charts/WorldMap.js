import React, { Component } from 'react';
import { LoadDiv } from 'ming-ui';
import { loadWorldMapGeometry } from './worldMapData';
import { createWorldMapRuntime } from './worldMapRuntime';
import { getChartColors } from './common';

const loadLibraries = () => Promise.all([import('@antv/l7'), import('@antv/l7-maps'), import('@antv/l7-district')]);

export default class WorldMap extends Component {
  state = { loading: true, error: false };

  componentDidMount() {
    this.mounted = true;
    this.initialize();
  }

  componentDidUpdate(previous) {
    if (previous.reportData !== this.props.reportData || previous.themeColor !== this.props.themeColor) this.initialize();
  }

  componentWillUnmount() {
    this.mounted = false;
    this.release();
  }

  release = () => {
    this.generation = (this.generation || 0) + 1;
    clearTimeout(this.timeout);
    if (this.abort) this.abort.abort();
    if (this.runtime) this.runtime.dispose();
    this.runtime = null;
  };

  initialize = async () => {
    this.release();
    const generation = this.generation;
    const current = () => this.mounted && generation === this.generation;
    const fail = () => {
      if (!current()) return;
      this.release();
      this.setState({ loading: false, error: true });
    };
    this.setState({ loading: true, error: false });
    this.abort = new AbortController();
    this.timeout = setTimeout(fail, 30000);
    try {
      const [libraries, geometry] = await Promise.all([
        loadLibraries(), loadWorldMapGeometry(window.fetch.bind(window), this.abort.signal),
      ]);
      if (!current()) return;
      const [{ Scene }, { Mapbox }, { WorldLayer }] = libraries;
      const { reportData = {}, themeColor } = this.props;
      this.runtime = createWorldMapRuntime({
        container: this.container, Scene, Mapbox, WorldLayer, geometry,
        values: reportData.map || [], bubble: (reportData.displaySetup || {}).showChartType === 2,
        color: getChartColors(reportData.style || {}, themeColor, this.props.projectId)[0],
        onReady: () => {
          if (!current()) return;
          clearTimeout(this.timeout);
          this.setState({ loading: false });
        },
        onError: fail,
      });
    } catch (error) {
      fail();
    }
  };

  render() {
    const { reportData = {} } = this.props;
    const { loading, error } = this.state;
    const unmatched = reportData.unmatchedCount;
    return (
      <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 180 }}>
        <div ref={element => { this.container = element; }} style={{ position: 'absolute', inset: 0 }} />
        {(loading || this.props.loading) && <LoadDiv />}
        {error && <div role="alert" style={{ position: 'absolute', top: 12, left: 12 }}>
          {_l('世界地图加载失败')} <button type="button" onClick={this.initialize}>{_l('重试')}</button>
        </div>}
        {!loading && !error && <div style={{ position: 'absolute', bottom: 8, left: 12, background: '#fff', padding: '4px 8px' }}>
          {Array.isArray(reportData.map) && reportData.map.length === 0 && <span>{_l('暂无数据')} </span>}
          {Number.isInteger(unmatched) && unmatched >= 0 && <span>{_l('未匹配记录')}: {unmatched}</span>}
        </div>}
      </div>
    );
  }
}
