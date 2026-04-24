import api from './api';

export interface Review {
    id: string;
    rating: number;
    comment?: string;
    reviewer: {
        id: string;
        firstName: string;
        lastName: string;
        avatar?: string;
    };
    listing?: {
        id: string;
        title: string;
    };
    createdAt: string;
}

export interface CreateReviewData {
    rentalId?: string;
    listingId?: string;
    rating: number;
    comment?: string;
}

class ReviewService {
    async createReview(data: CreateReviewData): Promise<Review | null> {
        try {
            const response = await api.post('/reviews', data);
            return response.data.data.review;
        } catch (error) {
            console.error('Error creating review:', error);
            throw error;
        }
    }

    async createListingReview(data: { listingId: string; rating: number; comment?: string }): Promise<Review | null> {
        try {
            const response = await api.post('/reviews/listing', data);
            return response.data.data.review;
        } catch (error) {
            console.error('Error creating listing review:', error);
            throw error;
        }
    }

    async getListingReviews(listingId: string, page = 1, limit = 10): Promise<{ reviews: Review[]; ratingDistribution: any; pagination: any }> {
        try {
            const response = await api.get(`/reviews/listing/${listingId}`, {
                params: { page, limit },
            });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching listing reviews:', error);
            return {
                reviews: [],
                ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
                pagination: { page: 1, limit: 10, total: 0, pages: 0 },
            };
        }
    }

    async getUserReviews(userId: string, page = 1, limit = 10): Promise<{ reviews: Review[]; pagination: any }> {
        try {
            const response = await api.get(`/reviews/user/${userId}`, {
                params: { page, limit },
            });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching user reviews:', error);
            return { reviews: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } };
        }
    }
}

export const reviewService = new ReviewService();
