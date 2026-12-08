import client from './client.js';

export const projectsApi = {
  list: (params) => client.get('/projects', { params }).then((res) => res.data), // { data, meta }
  get: (id) => client.get(`/projects/${id}`).then((res) => res.data.data),
  create: (data) => client.post('/projects', data).then((res) => res.data.data),
  update: (id, data) => client.put(`/projects/${id}`, data).then((res) => res.data.data),
  remove: (id) => client.delete(`/projects/${id}`),
};
