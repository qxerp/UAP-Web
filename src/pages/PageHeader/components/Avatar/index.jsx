import React from 'react';
import cx from 'classnames';
import './index.less';

const FALLBACK_AVATAR = '/file/pic/userAvatar/default.png';

const resolveAvatarSrc = src => {
  if (!src) return FALLBACK_AVATAR;
  if (typeof src !== 'string') return FALLBACK_AVATAR;
  if (src === '/file/pic/userAvatar/' || src === '/file/pic/userAvatar') return FALLBACK_AVATAR;
  if (/^\/file\/pic\/userAvatar\/?$/.test(src)) return FALLBACK_AVATAR;
  return src;
};

export default ({ shape = 'circle', src, size = 36, className }) => (
  <div className={cx(className, 'avatarWrap', `avatar-${shape}`)}>
    <img src={resolveAvatarSrc(src)} style={{ width: size, height: size }} />
  </div>
);
