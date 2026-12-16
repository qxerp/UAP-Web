import { Base64 } from 'js-base64';

// getNodeDetail returns Base64 (Java/Go wire format). Only accept a decode when it
// round-trips, so already-plain legacy payloads are left unchanged.
export default function decodeWorkflowNodeCode(code) {
  if (!code || typeof code !== 'string') {
    return code || '';
  }
  try {
    const decoded = Base64.decode(code);
    if (Base64.encode(decoded) === code) {
      return decoded;
    }
  } catch (e) {
    // keep original
  }
  return code;
}
