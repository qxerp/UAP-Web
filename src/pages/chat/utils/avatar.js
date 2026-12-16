export const chatNameAvatar = value => {
  const name = Array.from(String(value || '').replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim()).slice(0, 128).join('');
  if (!name) return '/file/pic/userAvatar/default.png';
  const bytes = encodeURIComponent(name).replace(/%([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  return `/file/pic/userAvatar/name-${btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.svg`;
};

export const chatAvatarSrc = (src, name) => {
  if (typeof src !== 'string' || !src || /\/userAvatar\/?$/.test(src) || /\/userAvatar\/default\.png$/.test(src)) {
    return chatNameAvatar(name);
  }
  return src;
};

export const fallbackChatAvatar = (event, name) => {
  const image = event.currentTarget;
  if (image.dataset.chatAvatarFallback) return;
  image.dataset.chatAvatarFallback = 'true';
  image.src = chatNameAvatar(name);
};
