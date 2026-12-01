import api from './axios';

export const chatApi = {
  sendMessage: (data) => api.post('/chat', data),
  getConversations: () => api.get('/chat/conversations'),
  getConversation: (id) => api.get(`/chat/conversations/${id}`),
  closeConversation: (id) => api.post(`/chat/conversations/${id}/close`),
};
