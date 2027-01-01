export const APP_VERSION = '1.1.0';

function resolveDefaultApiBaseUrl() {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const { protocol, hostname } = window.location;
    return `${protocol}//${hostname}:8080`;
  }
  return 'http://localhost:8080';
}

const envApiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
const isLocalhostEnvOnRemoteHost =
  typeof window !== 'undefined' &&
  window.location?.hostname &&
  !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname) &&
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(envApiBaseUrl || '');

export const API_BASE_URL = (
  !envApiBaseUrl || isLocalhostEnvOnRemoteHost ? resolveDefaultApiBaseUrl() : envApiBaseUrl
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
