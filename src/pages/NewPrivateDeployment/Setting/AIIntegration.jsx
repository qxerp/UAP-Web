import React, { useEffect, useState } from 'react';
import { Button, Input, Select, Switch } from 'antd';
import { LoadDiv } from 'ming-ui';
import privateSysSetting from 'src/api/privateSysSetting';

const { Option } = Select;

const AIIntegration = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    vendor: 'deepseek',
    baseUrl: '',
    model: '',
    apiKey: '',
    enabled: true,
    presets: [],
    apiKeyConfigured: false,
    apiKeyHint: '',
    source: '',
    saved: false,
  });

  useEffect(() => {
    privateSysSetting.getAIIntegration({}).then(data => {
      if (data) {
        setForm(current => ({
          ...current,
          vendor: data.vendor || 'deepseek',
          baseUrl: data.baseUrl || '',
          model: data.model || '',
          enabled: data.saved ? !!data.enabled : true,
          presets: data.presets || [],
          apiKeyConfigured: !!data.apiKeyConfigured,
          apiKeyHint: data.apiKeyHint || '',
          source: data.source || '',
          saved: !!data.saved,
        }));
      }
      setLoading(false);
    }, () => setLoading(false));
  }, []);

  const preset = (form.presets || []).find(item => item.vendor === form.vendor) || {};

  const changeVendor = vendor => {
    const next = (form.presets || []).find(item => item.vendor === vendor) || {};
    setForm({
      ...form,
      vendor,
      baseUrl: next.baseUrl || '',
      model: next.defaultModel || '',
    });
  };

  const save = () => {
    setSaving(true);
    privateSysSetting.saveAIIntegration({
      vendor: form.vendor,
      baseUrl: form.baseUrl,
      model: form.model,
      apiKey: form.apiKey,
      enabled: form.enabled,
    }).then(data => {
      alert(_l('修改成功'), 1);
      setForm(current => ({
        ...current,
        vendor: data.vendor || current.vendor,
        baseUrl: data.baseUrl || '',
        model: data.model || '',
        enabled: !!data.enabled,
        apiKey: '',
        apiKeyConfigured: !!data.apiKeyConfigured,
        apiKeyHint: data.apiKeyHint || '',
        source: data.source || '',
        saved: !!data.saved,
        presets: data.presets || current.presets,
      }));
    }, () => {
      alert(_l('修改失败'), 2);
    }).then(() => setSaving(false), () => setSaving(false));
  };

  return (
    <div className="privateCardWrap flexColumn">
      <div className="Font17 bold mBottom8">{_l('AI 大模型')}</div>
      <div className="Gray_9e mBottom15">
        {_l('使用 OpenAI Chat Completions 兼容接口。保存后，AI 问答和应用搭建都会使用这里的配置。')}
      </div>
      {loading ? <LoadDiv /> : (
        <div>
          <div className="flexRow valignWrapper mBottom15">
            <div style={{ width: 100 }} className="Gray_75">{_l('服务商')}</div>
            <Select style={{ width: 280 }} value={form.vendor} onChange={changeVendor}>
              {(form.presets || []).map(item => (
                <Option key={item.vendor} value={item.vendor}>{item.name}</Option>
              ))}
            </Select>
          </div>
          <div className="flexRow valignWrapper mBottom15">
            <div style={{ width: 100 }} className="Gray_75">{_l('API 地址')}</div>
            <Input
              style={{ width: 420 }}
              value={form.baseUrl}
              placeholder="https://api.example.com/v1"
              onChange={e => setForm({ ...form, baseUrl: e.target.value })}
            />
          </div>
          <div className="flexRow valignWrapper mBottom15">
            <div style={{ width: 100 }} className="Gray_75">{_l('模型')}</div>
            <Input
              style={{ width: 280 }}
              value={form.model}
              placeholder={preset.defaultModel || _l('模型名称')}
              onChange={e => setForm({ ...form, model: e.target.value })}
            />
          </div>
          {!!(preset.models || []).length && (
            <div className="flexRow mBottom15" style={{ paddingLeft: 100 }}>
              <div className="Gray_9e">
                {_l('可选模型：')}
                {preset.models.map(model => (
                  <a key={model} className="mLeft8 pointer" onClick={() => setForm({ ...form, model })}>{model}</a>
                ))}
              </div>
            </div>
          )}
          <div className="flexRow valignWrapper mBottom15">
            <div style={{ width: 100 }} className="Gray_75">API Key</div>
            <Input.Password
              style={{ width: 420 }}
              value={form.apiKey}
              placeholder={form.apiKeyConfigured ? `${_l('已配置')} ****${form.apiKeyHint}` : _l('请输入 API Key')}
              onChange={e => setForm({ ...form, apiKey: e.target.value })}
            />
          </div>
          <div className="flexRow valignWrapper mBottom20">
            <div style={{ width: 100 }} className="Gray_75">{_l('启用')}</div>
            <Switch checked={form.enabled} onChange={checked => setForm({ ...form, enabled: checked })} />
            <span className="Gray_9e mLeft12">
              {form.source === 'integration' && form.enabled
                ? _l('当前生效：集成中心配置')
                : _l('未保存或未启用时，继续使用服务启动配置')}
            </span>
          </div>
          <Button type="primary" ghost loading={saving} onClick={save}>{_l('保存')}</Button>
        </div>
      )}
    </div>
  );
};

export default AIIntegration;
