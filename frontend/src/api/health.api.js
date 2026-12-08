import client from './client.js';

export const healthApi = {
  get: () => client.get('/health').then((res) => res.data.data),
};
