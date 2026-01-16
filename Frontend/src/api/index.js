// src/api/index.js
import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:8000' });

export const uploadFiles = async (files) => {
  const formData = new FormData();
  files.forEach(file => formData.append('file', file));
  const response = await API.post('/upload_doc', formData);
  localStorage.setItem('documind_session', response.data.session_id);
  return response.data;
};

export const askQuestion = async (query) => {
  const sessionId = localStorage.getItem('documind_session');
  const response = await API.post(`/ask?session_id=${sessionId}`, { query });
  return response.data;
};