// Native notice feedback is independent of the optional legacy IM connection.
let flashTimer = null;
let flashPrefix = '';
let listening = false;
let audio = null;
let lastSoundAt = 0;
const promptedEvents = new Set();
const blankPrefix = '【　　　】';

const booleanValue = (value, fallback) => {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'string') return value === '1' || value.toLowerCase() === 'true';
  return value === true || value === 1;
};
const cleanTitle = () => {
  let title = document.title;
  [flashPrefix, blankPrefix].filter(Boolean).forEach(prefix => {
    if (title.indexOf(prefix) === 0) title = title.slice(prefix.length);
  });
  return title;
};
const stopFlashing = () => {
  if (flashTimer !== null) window.clearInterval(flashTimer);
  flashTimer = null;
  if (flashPrefix) document.title = cleanTitle();
};
const onVisibilityChange = () => { if (!document.hidden) stopFlashing(); };
const ensureListeners = () => {
  if (listening) return;
  window.addEventListener('focus', stopFlashing);
  document.addEventListener('visibilitychange', onVisibilityChange);
  listening = true;
};

// A fresh page stays quiet until the saved notification preferences are loaded.
export const applyBrowserPreferences = (settings = {}) => {
  window.isOpenMessageSound = booleanValue(settings.isOpenMessageSound, window.isOpenMessageSound === true);
  window.isOpenMessageTwinkle = booleanValue(settings.isOpenMessageTwinkle, window.isOpenMessageTwinkle === true);
  const mode = settings.backHomepageWay === undefined ? window.backHomepageWay : settings.backHomepageWay;
  window.backHomepageWay = Number(mode) === 2 ? 2 : 1;
  ensureListeners();
  if (!window.isOpenMessageTwinkle) stopFlashing();
  if (!window.isOpenMessageSound && audio) audio.pause();
  if (window.dispatchEvent && window.Event) window.dispatchEvent(new window.Event('account-preferences-changed'));
};

export const notifyNewNotice = event => {
  if (!event || !event.eventId || !['workflow', 'app', 'system'].includes(event.eventType) ||
      !['persistent', 'both'].includes(event.deliveryMode) || event.isRead === true || event.read === true) return;
  if (promptedEvents.has(event.eventId)) return;
  promptedEvents.add(event.eventId);
  if (promptedEvents.size > 1000) promptedEvents.delete(promptedEvents.values().next().value);
  ensureListeners();
  if (window.isOpenMessageTwinkle && flashTimer === null) {
    flashPrefix = `【${_l('新消息')}】`;
    let alternate = false;
    flashTimer = window.setInterval(() => {
      alternate = !alternate;
      document.title = `${alternate ? flashPrefix : blankPrefix}${cleanTitle()}`;
    }, 600);
  }
  if (window.isOpenMessageSound && Date.now() - lastSoundAt > 1000) {
    lastSoundAt = Date.now();
    try {
      if (!audio) {
        audio = document.createElement('audio');
        audio.id = 'qxerpNoticeSound';
        audio.src = `${window.subPath || ''}/staticfiles/images/new_message.mp3`;
        audio.preload = 'none';
        audio.hidden = true;
        document.body.appendChild(audio);
      }
      // Browser autoplay denial must never interrupt inbox event delivery.
      Promise.resolve(audio.play()).catch(() => {});
    } catch (error) {
      // Missing media support is non-fatal; title and unread badges still work.
    }
  }
};

export const updateBrowserNoticeUnreadCount = count => { if (Number(count) === 0) stopFlashing(); };

export const disposeBrowserPreferences = () => {
  stopFlashing();
  if (listening) {
    window.removeEventListener('focus', stopFlashing);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  }
  if (audio) {
    audio.pause();
    if (audio.parentNode) audio.parentNode.removeChild(audio);
  }
  listening = false;
  audio = null;
  lastSoundAt = 0;
  promptedEvents.clear();
};
