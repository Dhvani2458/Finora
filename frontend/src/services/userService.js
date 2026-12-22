import api from './api';

export const userService = {
  getProfile: () => api.get('/users/profile').then((r) => r.data),
  updateProfile: (payload) => api.put('/users/profile', payload).then((r) => r.data),
  changePassword: (payload) => api.put('/users/change-password', payload).then((r) => r.data),
  deleteAccount: (password) => api.delete('/users/account', { data: { password } }).then((r) => r.data),
};
