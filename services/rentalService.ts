import api from './api';

export interface CreateRentalData {
    listingId: string;
    startDate: string;
    endDate: string;
    message?: string;
}

export interface Rental {
    id: string;
    listingId: string;
    renterId: string;
    ownerId: string;
    startDate: string;
    endDate: string;
    totalPrice: number;
    status: 'PENDING' | 'CONFIRMED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';
    listing: {
        id: string;
        title: string;
        images: { url: string; isPrimary: boolean }[];
    };
    renter: { id: string; firstName: string; lastName: string; avatar?: string };
    owner: { id: string; firstName: string; lastName: string; avatar?: string };
    createdAt: string;
}

class RentalService {
    async createRental(data: CreateRentalData): Promise<Rental | null> {
        try {
            const response = await api.post('/rentals', data);
            return response.data.data.rental;
        } catch (error) {
            console.error('Error creating rental:', error);
            throw error;
        }
    }

    async getUserRentals(page = 1, limit = 10): Promise<{ rentals: Rental[]; pagination: any }> {
        try {
            const response = await api.get('/rentals', {
                params: { page, limit },
            });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching rentals:', error);
            return { rentals: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } };
        }
    }

    async getLendingRentals(page = 1, limit = 50): Promise<{ rentals: Rental[]; pagination: any }> {
        try {
            const response = await api.get('/rentals', {
                params: { type: 'lending', page, limit },
            });
            return response.data.data;
        } catch (error) {
            console.error('Error fetching lending rentals:', error);
            return { rentals: [], pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
        }
    }

    async updateRentalStatus(id: string, status: string): Promise<Rental | null> {
        try {
            const response = await api.patch(`/rentals/${id}/status`, { status });
            return response.data.data.rental;
        } catch (error) {
            console.error('Error updating rental status:', error);
            throw error;
        }
    }

    async cancelRental(id: string): Promise<boolean> {
        try {
            await api.put(`/rentals/${id}/cancel`);
            return true;
        } catch (error) {
            console.error('Error cancelling rental:', error);
            return false;
        }
    }
}

export const rentalService = new RentalService();
