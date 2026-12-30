export const APP_VERSION = '1.1.0';

const DEFAULT_API_BASE_URL = 'http://localhost:8080';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

export const WS_URL = (
  process.env.EXPO_PUBLIC_WS_URL || `${API_BASE_URL}/ws`
).replace(/\/+$/, '');

// Feature flag: hide OTP UI until a live SMS/Email provider is wired
export const OTP_ENABLED = process.env.EXPO_PUBLIC_OTP_ENABLED === 'true';

/**
 * Resolves relative backend media paths (e.g. /api/profile/photos/1/content) against API_BASE_URL.
 */
export function resolveMediaUrl(url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url) || /^data:/i.test(url)) return url;
  if (url.startsWith('/')) return `${API_BASE_URL}${url}`;
  return url;
}
