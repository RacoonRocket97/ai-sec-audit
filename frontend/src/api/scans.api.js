import client from './client.js';

export const scansApi = {
  // multipart upload; onProgress receives 0-100
  upload: (projectId, file, onProgress) => {
    const form = new FormData();
    form.append('archive', file);
    return client
      .post(`/projects/${projectId}/scans`, form, {
        timeout: 120000,
        onUploadProgress: (e) => {
          if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
        },
      })
      .then((res) => res.data.data);
  },
  listForProject: (projectId, params) =>
    client.get(`/projects/${projectId}/scans`, { params }).then((res) => res.data), // { data, meta }
  get: (id) => client.get(`/scans/${id}`).then((res) => res.data.data),
  remove: (id) => client.delete(`/scans/${id}`),
};

export const ACTIVE_SCAN_STATUSES = ['queued', 'running'];
