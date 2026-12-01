import api from './axios';

export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getConversations: (params) => api.get('/admin/conversations', { params }),
  getProducts: (params) => api.get('/products', { params }),
  getKnowledge: () => api.get('/admin/knowledge'),
};
