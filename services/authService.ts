import api from './api';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterData {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    username?: string;
    role?: 'lister' | 'buyer';
    city?: string;
    aadhaarImageUrl?: string;
}

export interface AuthResponse {
    success: boolean;
    data: {
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            avatar?: string;
            role: string;
            city?: string;
        };
        accessToken: string;
        refreshToken: string;
    };
}

export interface UserProfile {
    id: string;
    email: string;
    phone?: string;
    firstName: string;
    lastName: string;
    avatar?: string;
    bio?: string;
    role: string;
    status: string;
    isVerified: boolean;
    aadhaarVerified?: boolean;
    aadhaarNumber?: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    averageRating: number;
    totalRatings: number;
    createdAt: string;
}

class AuthService {
    async login(credentials: LoginCredentials): Promise<AuthResponse> {
        const response = await api.post<AuthResponse>('/auth/login', credentials);

        if (response.data.success && response.data.data.accessToken) {
            await this.storeTokens(
                response.data.data.accessToken,
                response.data.data.refreshToken
            );
        }

        return response.data;
    }

    async register(data: RegisterData): Promise<AuthResponse> {
        const response = await api.post<AuthResponse>('/auth/register', data);

        if (response.data.success && response.data.data.accessToken) {
            await this.storeTokens(
                response.data.data.accessToken,
                response.data.data.refreshToken
            );
        }

        return response.data;
    }

    async logout(): Promise<void> {
        try {
            const refreshToken = await this.getRefreshToken();
            await api.post('/auth/logout', { refreshToken });
        } catch (error) {
            // Ignore errors - we're logging out anyway
            console.log('Logout API call failed, clearing local tokens');
        } finally {
            await this.clearTokens();
        }
    }

    async getMe(): Promise<UserProfile | null> {
        try {
            const response = await api.get<{ success: boolean; data: { user: UserProfile } }>('/auth/me');
            return response.data.data.user;
        } catch (error) {
            return null;
        }
    }

    async verifyAadhaar(imageUri: string): Promise<{ success: boolean; message: string; data?: any }> {
        try {
            const formData = new FormData();
            const filename = imageUri.split('/').pop() || 'aadhaar.jpg';
            const match = /\.(\w+)$/.exec(filename);
            const type = match ? `image/${match[1]}` : 'image/jpeg';

            formData.append('aadhaarImage', {
                uri: Platform.OS === 'ios' ? imageUri.replace('file://', '') : imageUri,
                name: filename,
                type,
            } as any);

            const response = await api.post('/auth/verify-aadhaar', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 120000, // 2 min for OCR processing
            });

            return response.data;
        } catch (error: any) {
            const message = error.response?.data?.message || 'Aadhaar verification failed';
            return { success: false, message };
        }
    }

    async getAccessToken(): Promise<string | null> {
        try {
            return await SecureStore.getItemAsync('accessToken');
        } catch (error) {
            console.error('Error getting access token:', error);
            return null;
        }
    }

    async getRefreshToken(): Promise<string | null> {
        try {
            return await SecureStore.getItemAsync('refreshToken');
        } catch (error) {
            console.error('Error getting refresh token:', error);
            return null;
        }
    }

    async isAuthenticated(): Promise<boolean> {
        const token = await this.getAccessToken();
        return !!token;
    }

    private async storeTokens(accessToken: string, refreshToken: string): Promise<void> {
        await SecureStore.setItemAsync('accessToken', accessToken);
        await SecureStore.setItemAsync('refreshToken', refreshToken);
    }

    private async clearTokens(): Promise<void> {
        await SecureStore.deleteItemAsync('accessToken');
        await SecureStore.deleteItemAsync('refreshToken');
    }

    // ---- Password Reset ----

    async requestPasswordReset(identifier: string): Promise<{ success: boolean; message: string; data?: any }> {
        try {
            const response = await api.post('/auth/forgot-password', { identifier });
            return response.data;
        } catch (error: any) {
            const message = error.response?.data?.message || 'Failed to send OTP';
            return { success: false, message };
        }
    }

    async verifyOtp(identifier: string, otp: string): Promise<{ success: boolean; message: string; data?: { resetToken: string } }> {
        try {
            const response = await api.post('/auth/verify-otp', { identifier, otp });
            return response.data;
        } catch (error: any) {
            const message = error.response?.data?.message || 'OTP verification failed';
            return { success: false, message };
        }
    }

    async resetPassword(identifier: string, resetToken: string, newPassword: string): Promise<{ success: boolean; message: string }> {
        try {
            const response = await api.post('/auth/reset-password', { identifier, resetToken, newPassword });
            return response.data;
        } catch (error: any) {
            const message = error.response?.data?.message || 'Password reset failed';
            return { success: false, message };
        }
    }

    async resendOtp(identifier: string): Promise<{ success: boolean; message: string; data?: any }> {
        try {
            const response = await api.post('/auth/resend-otp', { identifier });
            return response.data;
        } catch (error: any) {
            const message = error.response?.data?.message || 'Failed to resend OTP';
            return { success: false, message };
        }
    }
}

export const authService = new AuthService();
