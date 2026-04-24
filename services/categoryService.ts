import api from './api';

export interface Category {
    id: string;
    name: string;
    slug: string;
    description?: string;
    icon?: string;
    parentId?: string;
    children?: Category[];
    _count?: {
        listings: number;
    };
}

class CategoryService {
    async getCategories(): Promise<Category[]> {
        try {
            const response = await api.get<{ success: boolean; data: { categories: Category[] } }>('/categories');
            return response.data.data.categories;
        } catch (error: any) {
            if (error.response?.status !== 401) {
                console.error('Error fetching categories:', error);
            }
            return [];
        }
    }

    async getCategory(idOrSlug: string): Promise<Category | null> {
        try {
            const response = await api.get<{ success: boolean; data: { category: Category } }>(`/categories/${idOrSlug}`);
            return response.data.data.category;
        } catch (error: any) {
            if (error.response?.status !== 401) {
                console.error('Error fetching category:', error);
            }
            return null;
        }
    }

    async getCategoryListings(idOrSlug: string, page = 1, limit = 10): Promise<{ listings: any[]; pagination: any }> {
        try {
            const response = await api.get(`/categories/${idOrSlug}/listings`, {
                params: { page, limit },
            });
            return response.data.data;
        } catch (error: any) {
            if (error.response?.status !== 401) {
                console.error('Error fetching category listings:', error);
            }
            return { listings: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } };
        }
    }
}

export const categoryService = new CategoryService();
