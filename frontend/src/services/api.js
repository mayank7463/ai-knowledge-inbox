import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      console.error('Request timeout');
    } else if (error.code === 'ERR_NETWORK') {
      console.error('Network error - is the server running?');
    }
    return Promise.reject(error);
  }
);

export const api = {
  getItems: async () => {
    const response = await apiClient.get('/items');
    return response.data;
  },

  ingestText: async (content) => {
    const response = await apiClient.post('/ingest', { content });
    return response.data;
  },

  ingestUrl: async (url) => {
    const response = await apiClient.post('/ingest/url', { url });
    return response.data;
  },

  query: async (question) => {
    const response = await apiClient.post('/query', { question });
    return response.data;
  },

  deleteAllItems: async () => {
    const response = await apiClient.delete('/items');
    return response.data;
  },

  health: async () => {
    const response = await apiClient.get('/health');
    return response.data;
  },
};