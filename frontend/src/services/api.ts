import axios from 'axios';

const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

const isAuthEndpoint = (url?: string) => {
  if (!url) return false;
  return /\/auth\/(login|register|refresh|forgot-password|reset-password)/.test(url);
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    // Never retry auth endpoints — avoids amplifying rate limits on failed logins
    if (isAuthEndpoint(original?.url)) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
          localStorage.setItem('accessToken', data.data.accessToken);
          original.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return api(original);
        } catch {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login';
          }
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

export const getErrorMessage = (err: unknown, fallback = 'Something went wrong') => {
  const error = err as { response?: { status?: number; data?: { message?: string } }; message?: string };
  if (error.response?.status === 429) {
    return error.response?.data?.message || 'Too many requests. Please wait a moment and try again.';
  }
  if (error.response?.status === 403) {
    return error.response?.data?.message || 'You do not have permission for this action.';
  }
  if (!error.response) {
    return 'Cannot reach server. Make sure the backend is running on port 5000.';
  }
  return error.response?.data?.message || fallback;
};

export const downloadFile = async (url: string, filename: string) => {
  const token = localStorage.getItem('accessToken');
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const blob = await response.blob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
};
