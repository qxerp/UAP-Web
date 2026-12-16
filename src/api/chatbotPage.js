export function normalizeChatbotPage(value, chatbotId) {
  if (!value || value.chatbotId !== chatbotId || !Number.isSafeInteger(value.version) || value.version < 1) {
    throw new Error('Chatbot page is unavailable');
  }
  const fields = ['name', 'icon', 'welcomeMessage', 'description'];
  if (fields.some(field => typeof value[field] !== 'string') || !value.name.trim()) {
    throw new Error('Chatbot page is unavailable');
  }
  if (!Array.isArray(value.presetQuestions) || value.presetQuestions.length > 4 ||
    value.presetQuestions.some(question => typeof question !== 'string' || !question.trim())) {
    throw new Error('Chatbot page is unavailable');
  }
  return {
    chatbotId,
    version: value.version,
    name: value.name,
    icon: value.icon,
    welcomeMessage: value.welcomeMessage,
    description: value.description,
    presetQuestions: [...value.presetQuestions],
  };
}

export default {
  getPage: function (args, options = {}) {
    const { appId, chatbotId } = args;
    return $.api('Chatbot', 'GetPage', { appId, chatbotId }, options)
      .then(value => normalizeChatbotPage(value, chatbotId));
  },
};
