import client from './client.js';

export const adminApi = {
  stats: () => client.get('/admin/stats').then((res) => res.data.data),
  listUsers: (params) => client.get('/admin/users', { params }).then((res) => res.data), // { data, meta }
  updateUser: (id, changes) => client.patch(`/admin/users/${id}`, changes).then((res) => res.data.data),
  deleteUser: (id) => client.delete(`/admin/users/${id}`),
  listScans: (params) => client.get('/admin/scans', { params }).then((res) => res.data), // { data, meta }
};
