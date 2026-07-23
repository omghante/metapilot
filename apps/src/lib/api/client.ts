import axios from 'axios';

// Create a customized Axios instance
const rawBaseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const baseURL = rawBaseURL.endsWith('/') ? rawBaseURL.slice(0, -1) : rawBaseURL;

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add the access token to headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    // Don't attach token for login endpoints to avoid 401s from stale tokens
    if (token && !config.url?.includes('/auth/login/')) {
      config.headers.Authorization = `Bearer ${token}`; // Use Bearer for JWT
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiration (401)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Check if error is 401 (Unauthorized) and we haven't retried yet
    // Do NOT retry for login requests
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/login/')) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        // No refresh token, but don't redirect if we're already on a public page or login
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/auth/login') && window.location.pathname !== '/') {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          sessionStorage.setItem('authCallbackUrl', window.location.pathname);
          window.location.href = '/auth/login';
        }
        return Promise.reject(error);
      }

      try {
        // Attempt to refresh the token
        const response = await axios.post(`${baseURL}/auth/refresh/`, {
          refresh: refreshToken,
        });

        const { access } = response.data;

        // Store new access token
        localStorage.setItem('accessToken', access);

        // Update authorization header with new token
        api.defaults.headers.common['Authorization'] = `Bearer ${access}`;
        originalRequest.headers['Authorization'] = `Bearer ${access}`;

        // Retry the original request
        return api(originalRequest);
      } catch (refreshError) {
        // If refresh fails, clear tokens and redirect to login
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');

        if (typeof window !== 'undefined' && !window.location.pathname.includes('/auth/login') && window.location.pathname !== '/') {
          sessionStorage.setItem('authCallbackUrl', window.location.pathname);
          window.location.href = '/auth/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
