import { apiService } from './api';

export const profileService = {
  getMyProfile: async () => {
    const res = await apiService.get('/api/profile/me');
    return res.data;
  },
  getProfile: async (userId) => {
    const res = await apiService.get(`/api/profile/${userId}`);
    return res.data;
  },
  saveProfile: async (data) => {
    const res = await apiService.post('/api/profile', data);
    return res.data;
  },
  deleteMyProfile: async () => {
    await apiService.delete('/api/profile/me');
  },
  getContacts: async (onlyAccepted = false) => {
    const res = await apiService.get(`/api/chat/contacts?onlyAccepted=${onlyAccepted ? 'true' : 'false'}`);
    return res.data;
  },
  getRooms: async () => {
    const res = await apiService.get('/api/chat/rooms');
    return res.data;
  },
  createRoom: async (otherUserId) => {
    const res = await apiService.post(`/api/chat/room/${otherUserId}`);
    return res.data;
  },
  getMessages: async (roomId, limit, beforeId) => {
    const params = [];
    if (limit) params.push(`limit=${limit}`);
    if (beforeId) params.push(`beforeId=${beforeId}`);
    const query = params.length ? `?${params.join('&')}` : '';
    const res = await apiService.get(`/api/chat/room/${roomId}/messages${query}`);
    return res.data;
  },
  sendMessage: async (roomId, content) => {
    const res = await apiService.post(`/api/chat/room/${roomId}/send`, { chatRoomId: roomId, content });
    return res.data;
  },
  markRoomRead: async (roomId) => {
    await apiService.post(`/api/chat/room/${roomId}/read`);
  },
  blockUser: async (userId) => {
    const res = await apiService.post(`/api/chat/block/${userId}`);
    return res.data;
  },
  unblockUser: async (userId) => {
    const res = await apiService.delete(`/api/chat/block/${userId}`);
    return res.data;
  },
  reportRoom: async (roomId, reason) => {
    const res = await apiService.post(`/api/chat/room/${roomId}/report`, { reason });
    return res.data;
  },
  getConnections: async () => {
    const res = await apiService.get('/api/connections');
    return res.data;
  },
  sendConnectionRequest: async (receiverId) => {
    const res = await apiService.post(`/api/connections/request/${receiverId}`);
    return res.data;
  },
  acceptConnection: async (requestId) => {
    const res = await apiService.post(`/api/connections/${requestId}/accept`);
    return res.data;
  },
  rejectConnection: async (requestId) => {
    const res = await apiService.post(`/api/connections/${requestId}/reject`);
    return res.data;
  },
};
