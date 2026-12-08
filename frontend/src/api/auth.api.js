import client from './client.js';

export const authApi = {
  register: (data) => client.post('/auth/register', data).then((res) => res.data.data), // { user, token }
  login: (data) => client.post('/auth/login', data).then((res) => res.data.data), // { user, token }
  logout: () => client.post('/auth/logout'),
  me: () => client.get('/auth/me').then((res) => res.data.data), // user
};
