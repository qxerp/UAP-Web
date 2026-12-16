import { saveAs } from 'file-saver';
import { getPssId } from 'src/util/pssId';

function isLocalPackageDownload(url) {
  return (
    url.origin === window.location.origin &&
    /\/(?:wwwapi|api)\/package\/(?:appFile\/export|backup)\/download$/i.test(url.pathname)
  );
}

function packageFilename(disposition, fallback) {
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  if (encoded) {
    try {
      return decodeURIComponent(encoded[1].trim());
    } catch (error) {
      // A malformed extended filename can still have a plain fallback.
    }
  }
  const plain = /filename=(?:"([^"]+)"|([^;]+))/i.exec(disposition);
  return plain ? (plain[1] || plain[2]).trim() : fallback;
}

export async function downloadAppPackage(href, fallbackFilename = '应用包.sapk') {
  const url = new URL(href, window.location.href);
  if (!isLocalPackageDownload(url)) {
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      window.open(url.href, '_blank', 'noopener');
    }
    return;
  }

  try {
    const session = getPssId();
    if (!session) {
      alert(_l('登录状态已过期'), 2);
      return;
    }
    const response = await fetch(url.href, { headers: { Authorization: session }, redirect: 'error' });
    if (response.status === 401 || response.status === 403) {
      alert(response.status === 401 ? _l('登录状态已过期') : _l('权限不足'), 2);
      return;
    }
    const disposition = response.headers.get('Content-Disposition') || '';
    if (!response.ok || !/^attachment\b/i.test(disposition)) {
      throw new Error('Package download did not return an attachment');
    }

    saveAs(await response.blob(), packageFilename(disposition, fallbackFilename));
  } catch (error) {
    alert(_l('下载失败'), 2);
  }
}

export function handleAppPackageDownload(event) {
  const link = event.target.closest('a[href]');
  if (link && isLocalPackageDownload(new URL(link.href, window.location.href))) {
    event.preventDefault();
    return downloadAppPackage(link.href);
  }
}
