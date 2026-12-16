// Main and standalone entries are emitted to sibling pack directories.
function publicPathForEntry(publicPath, type) {
  return type === 'index' ? publicPath : publicPath.replace(/\/pack\/$/, `/${type}/pack/`);
}
module.exports = { publicPathForEntry };
