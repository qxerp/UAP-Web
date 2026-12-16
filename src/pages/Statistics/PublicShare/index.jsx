import React, { useEffect, useState } from 'react';
import ReactDom from 'react-dom';
import preall from 'src/common/preall';
import { Provider } from 'react-redux';
import store from 'src/redux/configureStore';
import appManagement from 'src/api/appManagement';
import StandaloneChart from '../StandaloneChart';
import { parseChartIdentity } from '../share/chartShareLinks';

function PublicShareChart() {
  const [state, setState] = useState({ loading: true });
  const [retry, setRetry] = useState(0);
  const identity = parseChartIdentity(new URL(location.href));
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => { if (active) { active = false; setState({ error: true }); } }, 20000);
    setState({ loading: true });
    Promise.resolve(appManagement.getEntityShareById({ id: identity.shareId, sourceType: 31 }, { silent: true, preserveServerError: true })).then(async result => {
      if (!active) return;
      if (!result || result.resultCode !== 1) { setState({ error: true }); return; }
      await preall({ type: 'function' }, { allownotlogin: true, requestParams: { projectId: result.data.projectId } });
      clearTimeout(timer);
      if (active) setState({ ready: true });
    }).catch(() => { clearTimeout(timer); if (active) setState({ error: true }); });
    return () => { active = false; clearTimeout(timer); };
  }, [identity.shareId, retry]);
  return <Provider store={store}>
    {state.ready ? <StandaloneChart mode="public" identity={identity} /> : <div className="standaloneChartMessage" role={state.error ? 'alert' : 'status'}>
      <p>{state.error ? _l('分享已关闭或图表不可用') : _l('加载中…')}</p>
      {state.error && <button type="button" onClick={() => setRetry(value => value + 1)}>{_l('重试')}</button>}
    </div>}
  </Provider>;
}
ReactDom.render(<PublicShareChart />, document.getElementById('app'));
