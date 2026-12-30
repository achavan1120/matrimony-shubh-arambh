import { apiService } from './api';

export const matrimonyService = {
  // OTP Authentication
  sendOtp: async (identifier) => (await apiService.post('/api/auth/otp/send', { identifier })).data,
  verifyOtp: async (payload) => (await apiService.post('/api/auth/otp/verify', payload)).data,

  // Extended Profile & 6-Step Wizard
  getExtendedProfile: async () => (await apiService.get('/api/profile/extended')).data,
  saveWizard: async (payload) => (await apiService.put('/api/profile/wizard', payload)).data,
  addPhoto: async (photoUrl, primary = false) =>
    (await apiService.post('/api/profile/photos', { photoUrl, primary })).data,
  uploadPhotoFile: async (file, primary = false) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('primary', String(Boolean(primary)));
    return (await apiService.post('/api/profile/photos/upload', formData)).data;
  },
  setPrimaryPhoto: async (photoId) =>
    (await apiService.put(`/api/profile/photos/${photoId}/primary`)).data,
  deletePhoto: async (photoId) => apiService.delete(`/api/profile/photos/${photoId}`),

  // Partner Preferences
  getPreferences: async () => (await apiService.get('/api/profile/preferences')).data,
  savePreferences: async (prefs) => (await apiService.put('/api/profile/preferences', prefs)).data,

  // Discovery, Search & Profile Detail
  getHomeFeed: async () => (await apiService.get('/api/discovery/home')).data,
  searchProfiles: async (params = {}) => {
    const qs = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    return (await apiService.get(`/api/discovery/search${qs ? `?${qs}` : ''}`)).data;
  },
  getProfileDetail: async (userId) => (await apiService.get(`/api/discovery/profile/${userId}`)).data,
  toggleShortlist: async (userId, privateNote) =>
    (await apiService.post(`/api/discovery/shortlist/${userId}`, privateNote != null ? { privateNote } : {})).data,
  hideProfile: async (userId) => apiService.post(`/api/discovery/hide/${userId}`),
  saveSearch: async (name, filtersObj) =>
    (await apiService.post('/api/discovery/saved-searches', { name, filtersJson: JSON.stringify(filtersObj) })).data,
  getSavedSearches: async () => (await apiService.get('/api/discovery/saved-searches')).data,
  requestPhotoAccess: async (ownerId) => (await apiService.post(`/api/discovery/photo-request/${ownerId}`)).data,
  respondPhotoAccess: async (requestId, approve) =>
    (await apiService.post(`/api/discovery/photo-request/${requestId}/respond?approve=${approve}`)).data,
  getActivityHub: async () => (await apiService.get('/api/discovery/activity')).data,

  // Trust, Settings, Safety & Monetization
  getVerification: async () => (await apiService.get('/api/account/verification')).data,
  submitVerification: async (type, documentType, referenceValue) =>
    (await apiService.post('/api/account/verification', { type, documentType, referenceValue })).data,
  getNotifications: async () => (await apiService.get('/api/account/notifications')).data,
  saveNotifications: async (pref) => (await apiService.put('/api/account/notifications', pref)).data,
  updateSettings: async (body) => (await apiService.put('/api/account/settings', body)).data,
  exportMyData: async () => (await apiService.get('/api/account/export')).data,
  getSafetyCenter: async () => (await apiService.get('/api/account/safety')).data,
  submitTicket: async (category, subject, description) =>
    (await apiService.post('/api/account/tickets', { category, subject, description })).data,
  getPlans: async () => (await apiService.get('/api/account/plans')).data,
  checkoutPlan: async (planCode, promoCode, paymentMethod) =>
    (await apiService.post('/api/account/plans/checkout', { planCode, promoCode, paymentMethod })).data,

  // Co-Management
  getCoManagers: async () => (await apiService.get('/api/co-managers')).data,
  createCoManagerInvite: async (payload) => (await apiService.post('/api/co-managers/invite', payload)).data,
  acceptCoManagerInvite: async (inviteCode) => (await apiService.post('/api/co-managers/accept', { inviteCode })).data,
  updateCoManagerPermissions: async (linkId, perms) =>
    (await apiService.put(`/api/co-managers/${linkId}/permissions`, perms)).data,
  revokeCoManager: async (linkId) => apiService.delete(`/api/co-managers/${linkId}`),

  // Contact Reveal & Biodata PDF Export
  revealContact: async (userId) => (await apiService.post(`/api/discovery/profile/${userId}/reveal-contact`)).data,
  generateBiodata: async (userId, maskContact = true) =>
    (await apiService.get(`/api/discovery/profile/${userId}/biodata?maskContact=${maskContact}`)).data,

  // Post-Match Deactivation & DPDP Consents
  deactivateWithFeedback: async (payload) =>
    (await apiService.post('/api/account/deactivate-with-feedback', payload)).data,
  getConsents: async () => (await apiService.get('/api/account/consents')).data,
  recordConsent: async (purpose, granted) =>
    (await apiService.post('/api/account/consents', { purpose, granted })).data,
  requestErasure: async () => (await apiService.post('/api/account/request-erasure')).data,
};
