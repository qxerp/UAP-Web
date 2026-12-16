export default function isRecordAccessDenied(error = {}) {
  return !!error && (Number(error.httpStatus || error.errorCode) === 403 || error.resultCode === 7);
}
