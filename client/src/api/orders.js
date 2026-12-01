import api from './axios';

export const ordersApi = {
  getOrders: (params) => api.get('/orders', { params }),
  getOrder: (orderId) => api.get(`/orders/${encodeURIComponent(orderId)}`),
};
