import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token has expired or is invalid, drop it and go back to the login page.
// (Login/register failures are normal 401s and must not trigger this.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    const isAuthForm = url.startsWith('/auth/login') || url.startsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthForm) {
      localStorage.removeItem('token');
      window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

// Turns any failed request into one readable message for the UI
export const getErrorMessage = (error) => {
  const data = error.response?.data;
  if (data?.details?.length) return data.details.map((d) => d.message).join('. ');
  if (data?.message) return data.message;
  if (error.request) return 'Cannot reach the server. Please check your connection.';
  return error.message || 'Something went wrong';
};

export default api;
