export const BASE_URL = 'http://localhost:3000/';
export const PROD_URL = 'https://helpdeskbackend.orbisindia.org/';

// Use PROD_URL in production build, BASE_URL in development
export const API_URL = import.meta.env.MODE === 'production' ? PROD_URL : BASE_URL;