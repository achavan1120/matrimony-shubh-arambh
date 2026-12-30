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
