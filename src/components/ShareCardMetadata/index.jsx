import { useEffect } from 'react';
import { applyShareCardMetadata } from './metadata';

export default function ShareCardMetadata({ card }) {
  useEffect(() => applyShareCardMetadata(card), [card]);
  return null;
}
