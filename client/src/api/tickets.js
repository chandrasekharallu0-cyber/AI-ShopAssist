import api from './axios';

export const ticketApi = {
  // Customer endpoints
  getMyTickets: () => api.get('/tickets'),
  getTicket: (id) => api.get(`/tickets/${encodeURIComponent(id)}`),
  createTicket: (data) => api.post('/tickets', data),

  // Support / Admin endpoints
  getAllTickets: (params) => api.get('/admin/tickets', { params }),
  updateTicket: (id, data) => api.put(`/admin/tickets/${encodeURIComponent(id)}`, data),
  getTicketConversation: (id) => api.get(`/admin/tickets/${encodeURIComponent(id)}/conversation`),
};
