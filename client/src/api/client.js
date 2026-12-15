import axios from 'axios';

// Persistent per-browser userId for MongoDB user-specific state
const getUserId = () => {
  let id = localStorage.getItem('news_user_id');
  if (!id) {
    id = 'user_' + Math.random().toString(36).slice(2, 10);
    localStorage.setItem('news_user_id', id);
  }
  return id;
};

export const api = axios.create({
  baseURL: 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  config.headers['x-user-id'] = getUserId();
  return config;
});