// The single configured HTTP client. Every API module uses it,
// so the base URL and error handling live in one place.
import axios from 'axios';

export const TOKEN_KEY = 'aisec_token';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
});

// Attach the JWT (if logged in) to every request.
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turn every failure into one predictable error shape:
// err.message (text for the user), err.status, err.code, err.details (field errors)
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const res = error.response;
    let message = res?.data?.error?.message;
    if (!message) {
      message = error.code === 'ECONNABORTED'
        ? 'The request timed out. Please try again.'
        : 'Cannot reach the server. Is the backend running?';
    }
    const normalized = new Error(message);
    normalized.status = res?.status ?? 0;
    normalized.code = res?.data?.error?.code ?? 'NETWORK_ERROR';
    normalized.details = res?.data?.error?.details ?? [];
    normalized.data = res?.data;

    // Expired / invalid token: let the AuthContext (Stage 3) log the user out.
    if (res?.status === 401) window.dispatchEvent(new Event('aisec:unauthorized'));

    return Promise.reject(normalized);
  },
);

export default client;
