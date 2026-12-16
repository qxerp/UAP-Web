// System metadata labels arrive in the server's language. Translate only known
// defaults of reserved controls; business labels and custom names are content.
const systemLabels = {
  rowid: '记录ID',
  ownerid: '拥有者',
  caid: '创建人',
  ctime: '创建时间',
  utime: '最近修改时间',
  uaid: '最近修改人',
};

export function localizeFilterControls(controls = []) {
  return controls.map(control => {
    const label = systemLabels[control.controlId];
    return label && control.controlName === label ? { ...control, controlName: _l(label) } : control;
  });
}
