import _ from 'lodash';

export const parseAttachmentValue = value => {
  if (!value) return { attachments: [], knowledgeAtts: [], attachmentData: [] };
  let parsed;
  try {
    parsed = typeof value === 'string' ? JSON.parse(value) : value;
  } catch (error) {
    return { attachments: [], knowledgeAtts: [], attachmentData: [] };
  }
  if (_.isArray(parsed)) {
    return { attachments: [], knowledgeAtts: [], attachmentData: parsed };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { attachments: [], knowledgeAtts: [], attachmentData: [] };
  }
  return {
    attachments: _.isArray(parsed.attachments) ? parsed.attachments : [],
    knowledgeAtts: _.isArray(parsed.knowledgeAtts) ? parsed.knowledgeAtts : [],
    attachmentData: _.isArray(parsed.attachmentData) ? parsed.attachmentData : [],
  };
};
