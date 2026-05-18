import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Fetch Portfolio settings
export const getPortfolio = async () => {
  const response = await axios.get(`${API_URL}/portfolio`);
  return response.data;
};

// Update Portfolio settings
export const updatePortfolio = async (data: any) => {
  const response = await axios.put(`${API_URL}/portfolio`, data);
  return response.data;
};

// Admin Login Authentication
export const loginAdmin = async (password: string) => {
  const response = await axios.post(`${API_URL}/admin/login`, { password });
  return response.data;
};

// Fetch files list (without heavy base64 data)
export const getFiles = async () => {
  const response = await axios.get(`${API_URL}/files`);
  return response.data;
};

// Fetch a single file (with full base64 data)
export const getFile = async (id: string) => {
  const response = await axios.get(`${API_URL}/files/${id}`);
  return response.data;
};

// Upload a new file
export const uploadFile = async (fileData: { name: string; type: string; size: number; data: string; category?: string }) => {
  const response = await axios.post(`${API_URL}/files`, fileData);
  return response.data;
};

// Delete a file
export const deleteFile = async (id: string) => {
  const response = await axios.delete(`${API_URL}/files/${id}`);
  return response.data;
};
