import api from './api';

export const categoryService = {
  list: (params) => api.get('/categories', { params }).then((r) => r.data),
  create: (payload) => api.post('/categories', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/categories/${id}`, payload).then((r) => r.data),
  remove: (id, reassignTo = null) =>
    api.delete(`/categories/${id}`, { params: reassignTo ? { reassignTo } : undefined }).then((r) => r.data),
};
