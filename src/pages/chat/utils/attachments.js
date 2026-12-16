// Older messages may contain the same storage prefix twice.
export const normalizeChatFileUrl = value => typeof value === 'string'
  ? value.replace(/^(\/wwwapi\/file\/([^/]+)\/)\/?(?:wwwapi\/file\/\2\/)+/, '$1')
  : '';

// REST stores attachment identity; legacy chat widgets consume one file object.
export const normalizeChatFile = value => {
  const file = (Array.isArray(value) ? value[0] : value) || {};
  const key = typeof file.key === 'string' ? file.key : '';
  const storedUrl = typeof file.fileId === 'string' && /^(?:\/wwwapi\/file\/|\/staticfiles\/images\/emotion\/(?:bear|aru)\/\d+\.(?:gif|png)$)/.test(file.fileId)
    ? file.fileId : '';
  const keyUrl = /^(?:https?:\/\/|\/)/.test(key)
    ? key
    : file.serverName && key ? `${file.serverName.replace(/\/$/, '')}/${key}` : '';
  const url = normalizeChatFileUrl(file.url || storedUrl || keyUrl);
  return {
    ...file,
    id: file.id || file.fileId || '',
    url,
    size: Number(file.size || file.fsize || 0),
    name: file.name || file.originalFileName || '',
  };
};

export const normalizeChatAttachments = message => {
  if (message && message.msg && message.msg.files) {
    return { ...message, msg: { ...message.msg, files: normalizeChatFile(message.msg.files) } };
  }
  return message;
};
