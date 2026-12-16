// Autoplay restrictions and missing audio support must not break message delivery.
export default function safeMediaPlay(media) {
  try {
    if (media && typeof media.play === 'function') return Promise.resolve(media.play()).catch(() => false);
  } catch (error) {
    return Promise.resolve(false);
  }
  return Promise.resolve(false);
}
