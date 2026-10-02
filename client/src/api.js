import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ecomarket_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Expired/invalid token: drop it so the UI falls back to logged-out state
    if (err.response?.status === 401 && localStorage.getItem('ecomarket_token')) {
      localStorage.removeItem('ecomarket_token');
      localStorage.removeItem('ecomarket_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const formatPrice = (cents) =>
  `$${(cents / 100).toFixed(2)}`;

export default api;
