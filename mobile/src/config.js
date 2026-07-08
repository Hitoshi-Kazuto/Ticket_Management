import { Platform } from 'react-native';

// Use the emulator-friendly host by default, but allow an override for a physical phone.
const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL || 
  (Platform.OS === 'android' ? 'http://10.0.2.2:3000/' : 'http://localhost:3000/');

export const DEV_URL = configuredBaseUrl.endsWith('/') ? configuredBaseUrl : `${configuredBaseUrl}/`;
export const PROD_URL = 'https://helpdeskbackend.orbisindia.org/';

export const API_URL = __DEV__ ? DEV_URL : PROD_URL;
