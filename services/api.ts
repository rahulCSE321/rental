import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Use your machine's local IP for physical devices
// localhost only works on iOS Simulator
const DEV_MACHINE_IP = '192.168.22.17';
const API_BASE_URL = Platform.OS === 'web'
    ? 'http://localhost:3000/api'
    : `http://${DEV_MACHINE_IP}:3000/api`;

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000,
});

// --- Token refresh queue ---
let isRefreshing = false;
let failedQueue: Array<{
    resolve: (token: string | null) => void;
    reject: (error: any) => void;
}> = [];

const processQueue = (error: any, token: string | null = null) => {
    failedQueue.forEach(({ resolve, reject }) => {
        if (error) {
            reject(error);
        } else {
            resolve(token);
        }
    });
    failedQueue = [];
};

// --- Callback for when refresh fails (set by AuthContext) ---
let onTokenRefreshFailed: (() => void) | null = null;

export const setOnTokenRefreshFailed = (callback: () => void) => {
    onTokenRefreshFailed = callback;
};

// Request interceptor to add auth token
api.interceptors.request.use(
    async (config) => {
        try {
            const token = await SecureStore.getItemAsync('accessToken');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        } catch (error) {
            console.error('Error getting token from SecureStore:', error);
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor — auto-refresh on 401
api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        // Only attempt refresh for 401s that aren't already retries or auth endpoints
        if (
            error.response?.status !== 401 ||
            originalRequest._retry ||
            originalRequest.url?.includes('/auth/login') ||
            originalRequest.url?.includes('/auth/register') ||
            originalRequest.url?.includes('/auth/refresh')
        ) {
            return Promise.reject(error);
        }

        // If a refresh is already in progress, queue this request
        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                failedQueue.push({ resolve, reject });
            }).then((token) => {
                if (token) {
                    originalRequest.headers.Authorization = `Bearer ${token}`;
                }
                return api(originalRequest);
            });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
            const refreshToken = await SecureStore.getItemAsync('refreshToken');

            if (!refreshToken) {
                // Process queued requests with the original error
                processQueue(error, null);
                isRefreshing = false;
                // Important: reject with the original 401 error, not a new Error!
                return Promise.reject(error);
            }

            // Call the refresh endpoint directly with axios to avoid interceptor loops
            const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
                refreshToken,
            });

            const { accessToken: newAccessToken } = response.data.data;

            // Store the new access token
            await SecureStore.setItemAsync('accessToken', newAccessToken);

            // Update the failed request's auth header
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

            // Process queued requests with new token
            processQueue(null, newAccessToken);

            // Retry the original request
            return api(originalRequest);
        } catch (refreshError) {
            // Refresh failed — clear all tokens and notify
            processQueue(refreshError, null);

            await SecureStore.deleteItemAsync('accessToken');
            await SecureStore.deleteItemAsync('refreshToken');

            // Notify AuthContext to log the user out
            if (onTokenRefreshFailed) {
                onTokenRefreshFailed();
            }

            return Promise.reject(refreshError);
        } finally {
            isRefreshing = false;
        }
    }
);

export default api;
