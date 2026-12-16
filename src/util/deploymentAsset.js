// Runtime-generated asset URLs follow the same prefix as the HTML bootstrap.
export default function deploymentAssetPath(path) {
  const prefix = typeof window !== 'undefined' ? window.subPath || '' : '';
  return /^\/(?!\/)/.test(path) ? prefix + path.replace(/^\/(nocode|x-nocode)(?=\/|$)/, '') || '/' : path;
}
