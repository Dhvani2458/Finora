import api from './api';

export const goalService = {
  list: () => api.get('/goals').then((r) => r.data),
  create: (payload) => api.post('/goals', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/goals/${id}`, payload).then((r) => r.data),
  contribute: (id, payload) => api.post(`/goals/${id}/contribute`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/goals/${id}`).then((r) => r.data),
};
