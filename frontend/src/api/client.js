import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('taskflow_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    const detailMessage = data?.details?.[0]?.msg || data?.details?.[0]?.message;
    const message = detailMessage || data?.message || 'Có lỗi xảy ra. Vui lòng thử lại.';
    return Promise.reject(new Error(message));
  }
);

export default api;
