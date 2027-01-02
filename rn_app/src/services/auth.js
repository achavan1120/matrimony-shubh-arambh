import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from './api';

const USER_ID_KEY = 'user_id';
const USER_EMAIL_KEY = 'user_email';

export const authService = {
  register: async ({ email, password, fullName, gender }) => {
    const res = await apiService.post('/api/auth/register', { email, password, fullName, gender });
    return res.data;
  },
  login: async ({ email, password }) => {
    const res = await apiService.post('/api/auth/login', { email, password });
    const { token, email: userEmail, role, userId } = res.data;
    await apiService.setToken(token);
    if (userId != null) await AsyncStorage.setItem(USER_ID_KEY, String(userId));
    if (userEmail) await AsyncStorage.setItem(USER_EMAIL_KEY, userEmail);
    return { token, email: userEmail, role, userId };
  },
  logout: async () => {
    await apiService.clearToken();
    await AsyncStorage.multiRemove([USER_ID_KEY, USER_EMAIL_KEY]);
  },
  isAuthenticated: async () => {
    const token = await apiService.getToken();
    return !!token;
  },
  getCurrentUserId: async () => {
    const raw = await AsyncStorage.getItem(USER_ID_KEY);
    return raw ? parseInt(raw, 10) : null;
  },
  getCurrentUserEmail: async () => AsyncStorage.getItem(USER_EMAIL_KEY),
};
