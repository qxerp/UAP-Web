import React from 'react';
import ReactDom from 'react-dom';
import preall from 'src/common/preall';
import { Provider } from 'react-redux';
import store from 'src/redux/configureStore';
import StandaloneChart from '../StandaloneChart';
import { parseChartIdentity } from '../share/chartShareLinks';

function EmbeddedChart() {
  const identity = parseChartIdentity(new URL(location.href));
  return <Provider store={store}><StandaloneChart mode="internal" identity={identity} /></Provider>;
}
const Entry = preall(EmbeddedChart);
ReactDom.render(<Entry />, document.getElementById('app'));
