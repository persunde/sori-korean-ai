import axios from 'axios';
import { ENV } from '@/constants/env';
import { getAccessToken } from './api-client';

export const axiosClient = axios.create({
  baseURL: ENV.EXPO_PUBLIC_BACKEND_URL,
  headers: { 'Content-Type': 'application/json' },
});

axiosClient.interceptors.request.use((config) => {
  config.headers.Authorization = `Bearer ${getAccessToken()}`;
  return config;
});
