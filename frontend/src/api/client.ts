import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
});

// Request interceptor: attach JWT token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: validate content-type and handle auth errors
apiClient.interceptors.response.use(
  (response) => {
    // Guard: if the server returned HTML instead of JSON, VITE_API_URL is wrong.
    const ct = response.headers['content-type'] || '';
    if (ct.includes('text/html') && typeof response.data === 'string') {
      return Promise.reject(
        new Error(
          'Сервер вернул HTML вместо JSON. Проверьте переменную VITE_API_URL — ' +
          'она должна указывать на бэкенд, а не на фронтенд.'
        )
      );
    }
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.error;
    const shouldLogout =
      status === 401 &&
      (message === 'Недействительный токен авторизации' ||
        message === 'Токен авторизации не предоставлен');

    if (shouldLogout) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data: { email: string; password: string; name: string }) =>
    apiClient.post('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    apiClient.post('/auth/login', data),

  me: () => apiClient.get('/auth/me'),

  bypassLogin: (data: { token: string; email: string }) =>
    apiClient.post('/auth/bypass-login', data),

  updateProfile: (data: { name?: string; email?: string }) =>
    apiClient.put('/auth/profile', data),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiClient.put('/auth/password', data),

  deleteAccount: (data: { password: string }) =>
    apiClient.delete('/auth/account', { data }),
};

export interface UploadMetadata {
  title?: string;
  authors?: Array<{ name: string; customId?: string }>;
  organization?: string;
  department?: string;
  supervisorName?: string;
  docType?: 'dissertation' | 'article' | 'coursework' | 'other';
  languages?: string[];
}

// Documents API
export const documentsAPI = {
  upload: (
    file: File,
    meta?: UploadMetadata,
    onProgress?: (percent: number) => void
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    if (meta?.title)          formData.append('title',          meta.title);
    if (meta?.authors)        formData.append('authors',        JSON.stringify(meta.authors));
    if (meta?.organization)   formData.append('organization',   meta.organization);
    if (meta?.department)     formData.append('department',     meta.department);
    if (meta?.supervisorName) formData.append('supervisorName', meta.supervisorName);
    if (meta?.docType)        formData.append('docType',        meta.docType);
    if (meta?.languages)      formData.append('languages',      JSON.stringify(meta.languages));

    return apiClient.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (event.total && onProgress) {
          const percent = Math.round((event.loaded * 100) / event.total);
          onProgress(percent);
        }
      },
    });
  },

  list: () => apiClient.get('/documents'),

  get: (id: string) => apiClient.get(`/documents/${id}`),

  delete: (id: string) => apiClient.delete(`/documents/${id}`),
};

// Reports API
export const reportsAPI = {
  get: (documentId: string) => apiClient.get(`/reports/${documentId}`),

  // Download PDF — returns binary arraybuffer
  getPdf: (documentId: string) =>
    apiClient.get(`/reports/${documentId}/pdf`, { responseType: 'arraybuffer' }),
};
