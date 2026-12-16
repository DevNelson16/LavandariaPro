import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor de pedidos
api.interceptors.request.use((config) => {
  const storedAuth = sessionStorage.getItem('lavandariapro_auth');

  if (storedAuth) {
    try {
      const authData = JSON.parse(storedAuth);

      if (authData.access_token) {
        config.headers.Authorization = `Bearer ${authData.access_token}`;
      }
    } catch {
      sessionStorage.removeItem('lavandariapro_auth');
    }
  }

  return config;
});

// Interceptor de respostas
api.interceptors.response.use(
  (response) => response,

  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url;

      // Não tratar credenciais incorretas como sessão expirada
      if (!requestUrl?.includes('/auth/login')) {
        sessionStorage.removeItem('lavandariapro_auth');

        sessionStorage.setItem(
          'lavandariapro_session_expired',
          'true',
        );

        if (window.location.pathname !== '/') {
          window.location.assign('/');
        }
      }
    }

    return Promise.reject(error);
  },
);

export default api;