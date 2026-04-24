import api from './api';

export interface UserProfileFull {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
    bio?: string;
    city?: string;
    state?: string;
    averageRating: number;
    totalRatings: number;
    createdAt: string;
    isFollowing?: boolean;
    followerCount?: number;
    followingCount?: number;
    listingCount?: number;
    _count?: {
        listings: number;
    };
}

export interface UpdateProfileData {
    firstName?: string;
    lastName?: string;
    phone?: string;
    bio?: string;
    avatar?: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    latitude?: number;
    longitude?: number;
}

class UserService {
    async getProfile(id: string): Promise<UserProfileFull | null> {
        try {
            const response = await api.get(`/users/${id}`);
            return response.data.data.user;
        } catch (error) {
            console.error('Error fetching user profile:', error);
            return null;
        }
    }

    async updateProfile(data: UpdateProfileData): Promise<any> {
        try {
            const response = await api.put('/users/profile', data);
            return response.data.data.user;
        } catch (error) {
            console.error('Error updating profile:', error);
            throw error;
        }
    }

    async getUserListings(userId: string, page = 1, limit = 10): Promise<{ listings: any[]; pagination: any }> {
        try {
            const response = await api.get(`/users/${userId}/listings`, {
                params: { page, limit },
            });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching user listings:', error);
            return { listings: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } };
        }
    }

    async getUserRentals(type: 'renting' | 'lending' = 'renting', page = 1, limit = 10): Promise<{ rentals: any[]; pagination: any }> {
        try {
            const response = await api.get('/users/me/rentals', {
                params: { type, page, limit },
            });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching user rentals:', error);
            return { rentals: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } };
        }
    }

    async getFavorites(page = 1, limit = 10): Promise<{ favorites: any[]; pagination: any }> {
        try {
            const response = await api.get('/users/me/favorites', {
                params: { page, limit },
            });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching favorites:', error);
            return { favorites: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } };
        }
    }

    async addFavorite(listingId: string): Promise<boolean> {
        try {
            await api.post(`/users/favorites/${listingId}`);
            return true;
        } catch (error) {
            console.error('Error adding favorite:', error);
            return false;
        }
    }

    async removeFavorite(listingId: string): Promise<boolean> {
        try {
            await api.delete(`/users/favorites/${listingId}`);
            return true;
        } catch (error) {
            console.error('Error removing favorite:', error);
            return false;
        }
    }

    async followUser(userId: string): Promise<boolean> {
        try {
            await api.post(`/users/${userId}/follow`);
            return true;
        } catch (error) {
            console.error('Error following user:', error);
            return false;
        }
    }

    async unfollowUser(userId: string): Promise<boolean> {
        try {
            await api.delete(`/users/${userId}/follow`);
            return true;
        } catch (error) {
            console.error('Error unfollowing user:', error);
            return false;
        }
    }

    async deleteAccount(): Promise<boolean> {
        try {
            const response = await api.delete('/users/me/account');
            return response.data.success;
        } catch (error) {
            console.error('Error deleting account:', error);
            throw error;
        }
    }
}

export const userService = new UserService();
