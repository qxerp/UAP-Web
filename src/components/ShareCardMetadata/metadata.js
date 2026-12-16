export function applyShareCardMetadata(card, doc = document) {
  if (!card) return () => {};
  let image = '';
  if (typeof card.iconImagePath === 'string' && card.iconImagePath.trim()) {
    try {
      const url = new URL(card.iconImagePath, doc.baseURI);
      if (url.protocol === 'https:' || url.protocol === 'http:') image = url.href;
    } catch (error) {
      image = '';
    }
  }
  const changes = [
    ['property', 'og:title', card.title],
    ['property', 'og:description', card.description],
    ['property', 'og:image', image],
    ['name', 'description', card.description],
  ].filter(([, , value]) => typeof value === 'string' && value.length > 0);
  const restore = changes.map(([attribute, key, value]) => {
    const existing = doc.head.querySelector(`meta[${attribute}="${key}"]`);
    const element = existing || doc.createElement('meta');
    const previous = element.getAttribute('content');
    element.setAttribute(attribute, key);
    element.setAttribute('content', value);
    if (!existing) doc.head.appendChild(element);
    return () => {
      if (!existing) element.remove();
      else if (previous === null) element.removeAttribute('content');
      else element.setAttribute('content', previous);
    };
  });
  return () => restore.forEach(cleanup => cleanup());
}
