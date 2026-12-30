import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Interceptor de pedidos
api.interceptors.request.use(config => {
  const storedAuth = sessionStorage.getItem('lavandariapro_auth')

  if (storedAuth) {
    try {
      const authData = JSON.parse(storedAuth)

      if (authData.access_token) {
        config.headers.Authorization = `Bearer ${authData.access_token}`
      }
    } catch {
      sessionStorage.removeItem('lavandariapro_auth')
    }
  }

  return config
})

// Interceptor de respostas
api.interceptors.response.use(
  response => response,

  error => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url;

      // Não tratar erros de autenticação como sessões expiradas
      const isAuthenticationRequest =
        requestUrl?.includes('/auth/login') ||
        requestUrl?.includes('/auth/customer/login') ||
        requestUrl?.includes('/auth/customer/activate');

      if (!isAuthenticationRequest) {
        const isCustomerRoute = window.location.pathname.startsWith('/cliente');

        sessionStorage.removeItem('lavandariapro_auth');

        sessionStorage.setItem('lavandariapro_session_expired', 'true');

        const loginPath = isCustomerRoute ? '/cliente/login' : '/login';

        if (window.location.pathname !== loginPath) {
          window.location.assign(loginPath);
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api
