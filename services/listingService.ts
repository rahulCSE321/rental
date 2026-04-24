import api from './api';

export interface ListingImage {
    id: string;
    url: string;
    isPrimary: boolean;
}

export interface ListingOwner {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
    averageRating?: number;
}

export interface Listing {
    id: string;
    title: string;
    description: string;
    categoryId: string;
    category?: { name: string; slug: string };
    pricePerHour?: number;
    pricePerDay?: number;
    pricePerWeek?: number;
    pricePerMonth?: number;
    securityDeposit?: number;
    condition?: string;
    brand?: string;
    images: ListingImage[];
    owner: ListingOwner;
    ownerId: string;
    status: string;
    averageRating: number;
    totalRatings: number;
    viewCount: number;
    instantBooking: boolean;
    latitude?: number;
    longitude?: number;
    address?: string;
    city?: string;
    state?: string;
    createdAt: string;
}

export interface ListingFilters {
    page?: number;
    limit?: number;
    categoryId?: string;
    minPrice?: number;
    maxPrice?: number;
    condition?: string;
    city?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export interface CreateListingData {
    title: string;
    description: string;
    categoryId: string;
    pricePerDay: number;
    pricePerHour?: number;
    pricePerWeek?: number;
    pricePerMonth?: number;
    securityDeposit?: number;
    condition?: string;
    brand?: string;
    modelNumber?: string;
    instantBooking?: boolean;
    images?: string[];
    latitude?: number;
    longitude?: number;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
    };
}

class ListingService {
    async getListings(filters: ListingFilters = {}): Promise<{ listings: Listing[]; pagination: any }> {
        try {
            const response = await api.get('/listings', { params: filters });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching listings:', error);
            return { listings: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } };
        }
    }

    async getNearbyListings(lat: number, lng: number, radius = 10, page = 1, limit = 20): Promise<{ listings: Listing[]; pagination: any }> {
        try {
            const response = await api.get('/listings/nearby', {
                params: { lat, lng, radius, page, limit },
            });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching nearby listings:', error);
            return { listings: [], pagination: { page: 1, limit, total: 0, pages: 0 } };
        }
    }

    async getListing(id: string): Promise<Listing | null> {
        try {
            const response = await api.get(`/listings/${id}`);
            return response.data.data.listing;
        } catch (error) {
            console.error('Error fetching listing:', error);
            return null;
        }
    }

    async searchListings(query: string, filters: ListingFilters = {}): Promise<{ listings: Listing[]; pagination: any }> {
        try {
            const response = await api.get('/listings/search', {
                params: { q: query, ...filters },
            });
            return response.data.data;
        } catch (error) {
            console.error('Error searching listings:', error);
            return { listings: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } };
        }
    }

    async createListing(data: CreateListingData): Promise<Listing | null> {
        try {
            const response = await api.post('/listings', data);
            return response.data.data.listing;
        } catch (error) {
            console.error('Error creating listing:', error);
            throw error;
        }
    }

    async updateListing(id: string, data: Partial<CreateListingData>): Promise<Listing | null> {
        try {
            const response = await api.put(`/listings/${id}`, data);
            return response.data.data.listing;
        } catch (error) {
            console.error('Error updating listing:', error);
            throw error;
        }
    }

    async deleteListing(id: string): Promise<boolean> {
        try {
            await api.delete(`/listings/${id}`);
            return true;
        } catch (error) {
            console.error('Error deleting listing:', error);
            return false;
        }
    }

    async toggleLike(listingId: string): Promise<{ liked: boolean; likeCount: number }> {
        try {
            const response = await api.post(`/listings/${listingId}/like`);
            return response.data.data;
        } catch (error) {
            console.error('Error toggling like:', error);
            throw error;
        }
    }

    async getLikeStatus(listingId: string): Promise<{ liked: boolean; likeCount: number }> {
        try {
            const response = await api.get(`/listings/${listingId}/like-status`);
            return response.data.data;
        } catch (error: any) {
            // Don't log 401s as they just mean the user isn't logged in
            if (error.response?.status !== 401) {
                console.error('Error getting like status:', error);
            }
            return { liked: false, likeCount: 0 };
        }
    }
}

export const listingService = new ListingService();
