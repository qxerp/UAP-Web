// Keep React values intact while a translated sentence changes their order.
export function localizedReactText(template, values = []) {
  return String(template).split(/(%\d+)/g).map(part => {
    const match = /^%(\d+)$/.exec(part);
    if (!match) return part;
    const index = Number(match[1]);
    return index < values.length ? values[index] : part;
  });
}
