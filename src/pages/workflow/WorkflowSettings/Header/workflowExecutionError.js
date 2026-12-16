const DEFAULT_REASON = _l('流程执行失败，请检查流程配置后重试');
const DEFAULT_SUGGESTION = _l('如果问题持续存在，请复制错误详情并联系管理员。');

export const normalizeWorkflowExecutionError = error => {
  const data = (error && error.data) || {};
  return {
    code: String((error && error.errorCode) || data.code || 'WORKFLOW_ERROR'),
    nodeId: data.nodeId || '',
    nodeName: data.nodeName || '',
    nodeType: data.nodeType || '',
    category: data.category || '',
    reason: data.reason || DEFAULT_REASON,
    suggestion: data.suggestion || DEFAULT_SUGGESTION,
    detail: data.detail || (error && error.errorMessage) || '',
  };
};

export const formatWorkflowExecutionErrorForCopy = error => {
  const lines = [
    `${_l('错误码')}：${error.code}`,
    error.nodeName ? `${_l('失败节点')}：${error.nodeName}` : '',
    error.nodeId ? `${_l('节点 ID')}：${error.nodeId}` : '',
    `${_l('错误原因')}：${error.reason}`,
    error.suggestion ? `${_l('修改建议')}：${error.suggestion}` : '',
    error.detail ? `${_l('技术详情')}：${error.detail}` : '',
  ];
  return lines.filter(Boolean).join('\n');
};
