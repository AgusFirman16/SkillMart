const BASE_URL = (import.meta.env.VITE_API_URL || 'https://skill-mart-six.vercel.app').replace(/\/$/, '');

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('skillmart_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Terjadi kesalahan (${response.status})`);
  }
  return data;
}

export const api = {
  // Auth & Akun Premium
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getProfile: () => request('/api/auth/profile'),
  upgradePremium: (plan, paymentMethod = 'QRIS SkillMart') =>
    request('/api/auth/upgrade-premium', { method: 'PUT', body: JSON.stringify({ plan, paymentMethod }) }),

  // Categories
  getCategories: () => request('/api/categories'),
  createCategory: (payload) => request('/api/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateCategory: (id, payload) => request(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCategory: (id) => request(`/api/categories/${id}`, { method: 'DELETE' }),

  // Services
  getServices: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    const qs = query.toString();
    return request(`/api/services${qs ? `?${qs}` : ''}`);
  },
  getServiceById: (id) => request(`/api/services/${id}`),
  createService: (payload) => request('/api/services', { method: 'POST', body: JSON.stringify(payload) }),
  updateService: (id, payload) => request(`/api/services/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteService: (id) => request(`/api/services/${id}`, { method: 'DELETE' }),

  // Orders & Pembayaran SkillMart
  getOrders: () => request('/api/orders'),
  createOrder: (payload) => request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  payOrder: (id, paymentMethod) => request(`/api/orders/${id}/pay`, { method: 'PUT', body: JSON.stringify({ paymentMethod }) }),
  updateOrderStatus: (id, status) => request(`/api/orders/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }),
  getRevenueSummary: () => request('/api/orders/revenue/summary'),

  // Reviews
  getAllReviews: () => request('/api/reviews'),
  getReviewsByService: (serviceId) => request(`/api/reviews/${serviceId}`),
  createReview: (payload) => request('/api/reviews', { method: 'POST', body: JSON.stringify(payload) }),
};
