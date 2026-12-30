import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';

let onUnauthorized = null;

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('jwt_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error?.response?.status === 401) {
      await AsyncStorage.removeItem('jwt_token');
      if (onUnauthorized) onUnauthorized();
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'Request failed. Please try again.') {
  const fieldErrors = err?.response?.data?.data;
  if (fieldErrors && typeof fieldErrors === 'object' && !Array.isArray(fieldErrors)) {
    const messages = Object.values(fieldErrors).filter(Boolean);
    if (messages.length > 0) {
      return messages.join(' • ');
    }
  }
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (!err?.response && (err?.code === 'ERR_NETWORK' || err?.message === 'Network Error')) {
    const isLocalHttps = /^https:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(API_BASE_URL);
    if (isLocalHttps) {
      return `Cannot reach ${API_BASE_URL}. If the backend is running with a self-signed dev certificate, open ${API_BASE_URL}/api/public/health in your browser once and trust it (Advanced -> Proceed), or configure a CA-signed URL via EXPO_PUBLIC_API_BASE_URL.`;
    }
    return `Unable to connect to the server (${API_BASE_URL}). Please check your internet connection or try again later.`;
  }
  return err?.message || fallback;
}

export const apiService = {
  get: (url) => api.get(url),
  post: (url, data) => api.post(url, data),
  put: (url, data) => api.put(url, data),
  delete: (url) => api.delete(url),
  setToken: async (token) => {
    if (token) await AsyncStorage.setItem('jwt_token', token);
    else await AsyncStorage.removeItem('jwt_token');
  },
  getToken: async () => AsyncStorage.getItem('jwt_token'),
  clearToken: async () => AsyncStorage.removeItem('jwt_token'),
};

export default api;
