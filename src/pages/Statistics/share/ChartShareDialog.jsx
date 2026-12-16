import React, { useEffect, useRef, useState } from 'react';
import { Modal } from 'ming-ui';
import copy from 'copy-to-clipboard';
import appManagement from 'src/api/appManagement';
import { buildChartEmbedUrl, buildChartIframeCode, publicChartUrl } from './chartShareLinks';

// Bound requests locally without aborting unrelated requests on the shared API client.
function bounded(request) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), 20000);
    Promise.resolve(request).then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
  });
}

function LinkBlock({ label, url }) {
  const [copied, setCopied] = useState(false);
  return (
    <div style={{ margin: '14px 0' }}>
      <div>{label}</div>
      <input aria-label={label} readOnly value={url} style={{ width: '100%', margin: '8px 0', padding: 8, boxSizing: 'border-box' }} />
      <button type="button" onClick={() => setCopied(copy(url))}>{_l('复制链接')}</button>{' '}
      <button type="button" onClick={() => setCopied(copy(buildChartIframeCode(url)))}>{_l('复制 iframe')}</button>
      {copied && <span role="status" style={{ marginLeft: 12 }}>{_l('已复制')}</span>}
    </div>
  );
}

export default function ChartShareDialog({ title, params = {}, isCharge, onClose }) {
  const { appId, sourceId, pageId } = params;
  const identity = JSON.stringify([appId, sourceId, pageId]);
  const sequence = useRef(0);
  const writing = useRef(false);
  const [state, setState] = useState({ identity, loading: true, metadata: null, error: '' });
  const current = state.identity === identity ? state : { loading: true };
  const internalUrl = buildChartEmbedUrl({ origin: location.origin, subPath: window.subPath, appId, reportId: sourceId, pageId });
  const args = { appId, sourceId, sourceType: 31, ...(pageId ? { pageId } : {}) };
  const options = { silent: true, preserveServerError: true };
  async function reconcile(request) {
    try {
      const metadata = await bounded(appManagement.getEntityShare(args, options));
      if (sequence.current === request) setState({ identity, loading: false, metadata, error: '' });
    } catch (error) {
      if (sequence.current === request) setState({ identity, loading: false, metadata: null, unknown: true, error: _l('公开分享状态加载失败，内部链接仍可使用。请重新确认状态。') });
    }
  }
  useEffect(() => {
    const request = ++sequence.current;
    writing.current = false;
    setState({ identity, loading: true, metadata: null, error: '' });
    bounded(appManagement.getEntityShare(args, options)).then(metadata => {
      if (sequence.current === request) setState({ identity, loading: false, metadata, error: '' });
    }, () => {
      if (sequence.current === request) setState({ identity, loading: false, metadata: null, error: _l('公开分享状态加载失败，内部链接仍可使用') });
    });
    return () => { sequence.current += 1; };
  }, [identity]);

  async function toggle() {
    if (writing.current || !isCharge || !current.metadata || !current.metadata.canManage) return;
    writing.current = true;
    const request = sequence.current;
    setState(previous => ({ ...previous, pending: true, error: '' }));
    try {
      const result = await bounded(appManagement.editEntityShareStatus({ ...args, status: current.metadata.status === 1 ? 0 : 1 }, options));
      if (!result || !result.flag || !result.appEntityShare) throw new Error('invalid share response');
      if (request === sequence.current) setState(previous => ({ ...previous, pending: false, metadata: result.appEntityShare }));
    } catch (error) {
      if (request === sequence.current) {
        setState(previous => ({ ...previous, metadata: null, unknown: true, pending: true, error: _l('操作结果未确认，正在核对服务器状态…') }));
        await reconcile(request);
      }
    } finally {
      if (request === sequence.current) writing.current = false;
    }
  }
  let publicUrl = '';
  if (current.metadata && current.metadata.status === 1) {
    try { publicUrl = publicChartUrl(current.metadata.url, location.origin, window.subPath); } catch (error) { /* Never expose an untrusted response URL. */ }
  }
  return (
    <Modal visible width={720} footer={null} title={title || _l('分享统计图')} onCancel={onClose}>
      <p>{_l('内部成员登录后按当前权限访问，仅显示此图表。')}</p>
      <LinkBlock key={internalUrl} label={_l('内部图表链接')} url={internalUrl} />
      <p>{_l('iframe 宽度自适应，默认高度 480px，可由嵌入系统调整高度。跨站登录受浏览器 Cookie 策略限制。')}</p>
      <hr />
      <h4>{_l('公开分享')}</h4>
      <p>{_l('开启后，任何持有链接的人无需登录即可查看发布者当前权限范围内的聚合结果。仅使用已保存的配置，不包含页面临时筛选。请勿公开敏感数据。')}</p>
      {current.loading ? <p role="status">{_l('加载中…')}</p> : (
        <button type="button" data-action="toggle-public" disabled={!isCharge || !current.metadata || !current.metadata.canManage || current.pending} onClick={toggle}>
          {current.unknown ? _l('状态待确认') : current.pending ? _l('更新中…') : publicUrl ? _l('关闭公开分享') : _l('开启公开分享')}
        </button>
      )}
      {current.unknown && !current.pending && <button type="button" data-action="refresh-share" onClick={async () => {
        const request = sequence.current;
        setState(previous => ({ ...previous, pending: true }));
        await reconcile(request);
      }}>{_l('重新确认分享状态')}</button>}
      {!current.loading && (!isCharge || !current.metadata || !current.metadata.canManage) && <p>{_l('仅管理员可管理公开分享。')}</p>}
      {publicUrl && <LinkBlock key={publicUrl} label={_l('公开图表链接')} url={publicUrl} />}
      <p>{_l('关闭后原链接失效，重新开启会生成新链接。')}</p>
      {current.error && <p role="alert">{current.error}</p>}
    </Modal>
  );
}
