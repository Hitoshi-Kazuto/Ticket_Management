import axios from 'axios';
import { API_URL } from '../config';

export const fetchDropdownValues = async (token) => {
  const response = await axios.get(`${API_URL}api/dropdown-values`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};
