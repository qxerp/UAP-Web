import deploymentAssetPath from 'src/util/deploymentAsset';
import { normalizeChatFile } from '../pages/chat/utils/attachments';

// The native protocol stores an attachment list; existing web message components render one file.
export const legacyChatFile = (attachments, senderId) => {
  const file = Array.isArray(attachments) ? attachments[0] : attachments;
  if (!file || typeof file !== 'object') return {};
  const fileId = file.fileId || file.id;
  const filePath = typeof fileId === 'string' && (/^\/(?!\/)/.test(fileId) || /^https?:\/\//i.test(fileId));
  const url = normalizeChatFile(file).url || (filePath ? fileId : file.fileId ? `/wwwapi/file/view?id=${encodeURIComponent(file.fileId)}` : '');
  return {
    ...file,
    id: file.id || fileId,
    aid: file.aid || senderId,
    size: file.size || file.fsize || 0,
    url: typeof window !== 'undefined' && window.subPath && /^\/(?:nocode\/|x-nocode\/)?(?:api|wwwapi|file)\//.test(url) ? deploymentAssetPath(url) : url,
  };
};

export const normalizeChatMessage = message => {
  if (!message || !message.msg || ![2, 4].includes(Number(message.type))) return message;
  return { ...message, msg: { ...message.msg, files: legacyChatFile(message.msg.files, message.from) } };
};

export const normalizeChatResponse = response => {
  if (Array.isArray(response)) return response.map(normalizeChatMessage);
  if (response && Array.isArray(response.data)) return { ...response, data: response.data.map(normalizeChatMessage) };
  return response;
};

// A missing/older context API must not prevent opening the image already in the conversation.
export const previewChatMessages = (response, current) => {
  const messages = (Array.isArray(response) ? response : []).map(normalizeChatMessage)
    .filter(item => item && item.msg && item.msg.files && item.msg.files.url);
  const normalized = normalizeChatMessage(current);
  if (!messages.some(item => item.id === current.id) && normalized.msg && normalized.msg.files.url) return [normalized];
  return messages;
};

export const canFallbackAttachmentPreview = error => [404, 405, 501].includes(Number(error && error.status));
