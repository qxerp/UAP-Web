import React from 'react';
import { Button, LoadDiv } from 'ming-ui';
import api from 'src/api/lark';

export default class LarkIntegration extends React.Component {
  state = { loading: true, busy: false, appId: '', appSecret: '', publicUrl: '', tenantKey: '', enabled: false, history: [], deliveryHistory: [], error: '', openId: '', accountId: '' };

  componentDidMount() {
    this.load();
  }

  load = async () => {
    try {
      const config = await api.getConfig({ projectId: this.props.projectId });
      const history = await api.getSyncHistory({ projectId: this.props.projectId });
      const deliveryHistory = await api.getDeliveryHistory({ projectId: this.props.projectId });
      this.setState({
        deliveryHistory: Array.isArray(deliveryHistory) ? deliveryHistory : ((deliveryHistory || {}).items || []),
        appId: config.appId || '', publicUrl: config.publicUrl || (config.redirectUri || '').replace(/\/api\/lark\/callback$/, ''), tenantKey: config.tenantKey || '', enabled: !!config.enabled,
        hasSecret: !!config.hasSecret, workbenchUrl: config.workbenchUrl || '',
        callbackUrl: config.callbackUrl || '', history: Array.isArray(history) ? history : ((history || {}).items || []),
        loading: false, error: '',
      });
    } catch (error) {
      this.setState({ loading: false, error: _l('读取 Lark 集成配置失败，请检查权限或稍后重试') });
    }
  };

  run = async action => {
    if (this.state.busy) return;
    this.setState({ busy: true, error: '' });
    try {
      await action();
      await this.load();
    } catch (error) {
      this.setState({ error: _l('操作失败，请检查配置、应用权限及同步记录后重试') });
    } finally {
      this.setState({ busy: false });
    }
  };

  save = () => this.run(async () => {
    const { appId, appSecret, publicUrl, tenantKey, enabled } = this.state;
    const args = { projectId: this.props.projectId, appId: appId.trim(), publicUrl: publicUrl.trim(), tenantKey: tenantKey.trim(), redirectUri: `${publicUrl.trim().replace(/\/$/, '')}/api/lark/callback`, enabled };
    if (appSecret) args.appSecret = appSecret;
    await api.saveConfig(args);
    this.setState({ appSecret: '' });
  });

  render() {
    const { loading, busy, appId, appSecret, publicUrl, tenantKey, enabled, hasSecret, history, error, callbackUrl, workbenchUrl } = this.state;
    if (loading) return <LoadDiv />;
    return (
      <div className="orgManagementWrap pAll24">
        <Button onClick={this.props.onClose}>{_l('返回')}</Button>
        <h2>Lark</h2>
        <p>{_l('使用 Lark 企业自建应用，实现工作台免登、待办消息通知及人员、部门、岗位同步。')}</p>
        {error && <p role="alert" className="Red">{error}</p>}
        <div className="mBottom16">
          <label>App ID <input disabled={busy} value={appId} onChange={e => this.setState({ appId: e.target.value })} /></label>
        </div>
        <div className="mBottom16"><label>Tenant Key <input disabled={busy} value={tenantKey}
          onChange={e => this.setState({ tenantKey: e.target.value })} /></label></div>
        <div className="mBottom16">
          <label>App Secret <input type="password" autoComplete="new-password" disabled={busy} value={appSecret}
            placeholder={hasSecret ? _l('已配置，留空保留原密钥') : _l('请输入 App Secret')}
            onChange={e => this.setState({ appSecret: e.target.value })} /></label>
        </div>
        <div className="mBottom16">
          <label>{_l('平台公网地址')} <input type="url" disabled={busy} value={publicUrl}
            placeholder="https://your-platform.example.com" onChange={e => this.setState({ publicUrl: e.target.value })} /></label>
        </div>
        <div className="mBottom16">
          <label><input type="checkbox" disabled={busy} checked={enabled}
            onChange={e => this.setState({ enabled: e.target.checked })} /> {_l('启用 Lark 集成')}</label>
        </div>
        <Button disabled={busy || !appId.trim() || !publicUrl.trim() || (!hasSecret && !appSecret)} onClick={this.save}>{_l('保存')}</Button>
        {workbenchUrl && <p>{_l('工作台应用地址')}：<code>{workbenchUrl}</code></p>}
        {callbackUrl && <p>{_l('授权回调地址')}：<code>{callbackUrl}</code></p>}
        <h3>{_l('账号关联')}</h3>
        <p>{_l('将已同步的 Lark 人员关联到现有平台组织成员，以启用免登和消息通知。')}</p>
        <label>Lark Open ID <input value={this.state.openId} disabled={busy}
          onChange={e => this.setState({ openId: e.target.value })} /></label>
        <label>{_l('平台账号 ID')} <input value={this.state.accountId} disabled={busy}
          onChange={e => this.setState({ accountId: e.target.value })} /></label>
        <Button disabled={busy || !this.state.openId.trim() || !Number.isSafeInteger(Number(this.state.accountId)) || Number(this.state.accountId) <= 0}
          onClick={() => this.run(() => api.bindAccount({ projectId: this.props.projectId,
            openId: this.state.openId.trim(), accountId: Number(this.state.accountId) }))}>{_l('关联账号')}</Button>
        <h3>{_l('通讯录同步')}</h3>
        <p>{_l('从 Lark 同步授权范围内的组织数据。同步结果以执行记录为准。')}</p>
        <Button disabled={busy || !enabled || !hasSecret} onClick={() => this.run(() => api.sync({ projectId: this.props.projectId }))}>
          {_l('立即同步')}
        </Button>
        <Button disabled={busy || !enabled || !hasSecret}
          onClick={() => this.run(() => api.testNotification({ projectId: this.props.projectId }))}>{_l('发送测试通知给当前用户')}</Button>
        <h3>{_l('通知投递记录')}</h3>
        {this.state.deliveryHistory.length === 0 ? <p>{_l('暂无投递记录')}</p> : (
          <table><thead><tr><th>{_l('账号')}</th><th>{_l('投递状态')}</th><th>{_l('尝试次数')}</th><th>{_l('错误')}</th></tr></thead>
            <tbody>{this.state.deliveryHistory.map((item, index) => <tr key={item.eventId || index}>
              <td>{item.accountId}</td><td>{item.larkDelivered ? _l('已投递') : _l('待投递')}</td>
              <td>{item.larkAttempts || 0}</td><td>{item.larkLastError || ''}</td>
            </tr>)}</tbody>
          </table>
        )}
        <h3>{_l('同步记录')}</h3>
        {history.length === 0 ? <p>{_l('暂无同步记录')}</p> : (
          <table><thead><tr><th>{_l('时间')}</th><th>{_l('状态')}</th><th>{_l('详情')}</th></tr></thead>
            <tbody>{history.map((item, index) => <tr key={item.id || index}>
              <td>{item.createdAt || item.startedAt || ''}</td><td>{item.status || ''}</td><td>{item.message || `${_l('部门')}: ${item.departments || 0}, ${_l('人员')}: ${item.users || 0}`} </td>
            </tr>)}</tbody>
          </table>
        )}
      </div>
    );
  }
}
