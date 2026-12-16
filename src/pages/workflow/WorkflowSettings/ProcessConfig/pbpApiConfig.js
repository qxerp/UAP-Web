export function normalizePbpConfig(data = {}) {
  return {
    ...data,
    processVariables: Array.isArray(data.processVariables) ? data.processVariables : [],
    pbcConfig: {
      enable: false,
      authType: 1,
      outType: 1,
      url: '',
      urlExtension: '',
      syncTimeoutSeconds: 30,
      ...(data.pbcConfig || {}),
    },
  };
}
export function normalizePbpDocumentation(data = {}, origin = '') {
  return {
    ...data,
    url: data.url && data.url.startsWith('/') ? `${origin}${data.url}` : data.url || '',
    inputs: Array.isArray(data.inputs) ? data.inputs : [],
    outputs: Array.isArray(data.outputs) ? data.outputs : [],
  };
}
export function pbpFieldKey(field) {
  return field.alias || (typeof field.controlName === 'string' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(field.controlName) ? field.controlName : field.controlId);
}
export function pbpRequestExample(data = {}) {
  const result = data.authType === 0 ? {} : { appKey: 'APPKEY', sign: 'SIGN' };
  if (data.outType === 1) result.callbackURL = 'https://your-service.example/callback';
  (data.inputs || []).filter(item => !item.dataSource).forEach(item => {
    result[pbpFieldKey(item)] = [6, 8].includes(item.type) ? 0 : item.type === 36 ? false : [10000003, 10000007, 10000008, 14].includes(item.type) ? [] : '';
  });
  return result;
}

export function pbpResponseExample(data = {}) {
  if (data.outType === 3 || data.outType === 5) return data.responseValue || '';
  if (data.outType === 4) return { nodeResult: '所选节点的业务结果' };
  const output = {};
  (data.outputs || []).filter(item => !item.dataSource).forEach(item => {
    output[pbpFieldKey(item)] = [6, 8].includes(item.type) ? 0 : [10000003, 10000007, 10000008].includes(item.type) ? [] : '';
  });
  return data.outType === 1 ? { deliveryId: 'DELIVERY_ID', instanceId: 'INSTANCE_ID', success: true, data: output } : output;
}
