import privateSysSetting from 'src/api/privateSysSetting';
import { applyHelpSettings } from 'src/common/helpSettings';
import { useState, useCallback } from 'react';
import { parseForbidSuiteIds } from './parseForbidSuites';

export { parseForbidSuiteIds };

export const updateSysSettings = (config, cb) => {
  return privateSysSetting.editSysSettings({
    settings: config
  }).then(result => {
    if (!result) return;
    applyHelpSettings(config);
    alert(_l('修改成功'), 1);
    cb && cb();
  }, () => {});
}

export function useClientRect() {
  const [rect, setRect] = useState(null);
  const ref = useCallback(node => {
    if (node !== null) {
      setRect(node.getBoundingClientRect());
    }
  }, []);
  return [rect, ref];
}

export const LicenseVersions = [_l('社区版'), _l('标准版'), _l('专业版'), _l('大型企业版'), _l('教学版'), _l('专业版试用')];