import axios from 'axios';
import { API_URL } from '../config';

export const loginUser = async (username, password) => {
  const response = await axios.post(`${API_URL}api/login`, { username, password });
  return response.data;
};
