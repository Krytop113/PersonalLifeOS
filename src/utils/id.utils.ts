/**
 * Offline-safe ID generator using timestamp + random base36 string.
 * Avoids uuid / crypto.randomUUID() Hermes runtime polyfill issues.
 */
export function generateId(prefix = ''): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 10);
  return prefix ? `${prefix}_${timestamp}_${randomPart}` : `${timestamp}_${randomPart}`;
}
