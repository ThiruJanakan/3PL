import axios from 'axios';

// Create axios instance
const api = axios.create({
  baseURL: '', // Using relative path since Vite config proxies '/api' to 'http://localhost:5000'
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('tpl_space_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle authentication errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token expired or invalid, clear localStorage and redirect to login
      localStorage.removeItem('tpl_space_token');
      localStorage.removeItem('tpl_space_user');
      
      // Dispatch custom event to notify App.jsx to reset auth state
      window.dispatchEvent(new Event('auth-expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
