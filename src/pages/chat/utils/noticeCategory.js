import _ from 'lodash';

const normalizeModule = value => {
  if (value === 'app' || value === 'worksheet') return 'worksheet';
  if (value === 'workflow' || value === 'workflowPush') return 'workflow';
  if (value === 'system') return 'system';
  return null;
};

export const getNoticeCategory = message => {
  const moduleCategory = normalizeModule(_.get(message, 'source.module') || _.get(message, 'sourceModule'));
  if (moduleCategory) return moduleCategory;
  const eventCategory = normalizeModule(_.get(message, 'eventType'));
  if (eventCategory) return eventCategory;

  const inboxType = Number(_.get(message, 'inboxType'));
  if (inboxType === 1) return 'system';
  if (inboxType >= 35 && inboxType <= 43) return 'worksheet';
  if (inboxType >= 44 && inboxType <= 48) return 'workflow';

  const noticeType = _.get(message, 'payload.noticeType') || _.get(message, 'noticeType');
  if (['APPROVAL', 'WRITE', 'FILL', 'CC', 'NOTICE'].includes(noticeType)) return 'workflow';
  return null;
};
