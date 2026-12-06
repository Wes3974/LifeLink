import * as SecureStore from 'expo-secure-store';

// Replace this with your computer's LAN IPv4 address for testing on a physical phone.
// Example: http://192.168.1.25:4000/api
export const API_BASE_URL = 'http://192.168.8.213:4000/api';

export async function apiRequest(path, options = {}) {
  const token = await SecureStore.getItemAsync('lifelink_token');
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('Cannot reach the LifeLink server. Check that the backend is running, your phone and PC share Wi-Fi, and API_BASE_URL contains your PC IPv4 address.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'The server returned an error.');
  return data;
}
