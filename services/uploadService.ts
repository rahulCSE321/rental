import api from './api';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export interface UploadResult {
    url: string;
    publicId: string;
}

class UploadService {
    /**
     * Pick an image from the gallery
     */
    async pickImage(): Promise<string | null> {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            alert('Permission to access gallery is required!');
            return null;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            return result.assets[0].uri;
        }
        return null;
    }

    /**
     * Pick multiple images from the gallery
     */
    async pickMultipleImages(maxImages = 5): Promise<string[]> {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            alert('Permission to access gallery is required!');
            return [];
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsMultipleSelection: true,
            selectionLimit: maxImages,
            quality: 0.8,
        });

        if (!result.canceled && result.assets) {
            return result.assets.map((asset) => asset.uri);
        }
        return [];
    }

    /**
     * Upload a single image to the server (Cloudinary)
     */
    async uploadImage(imageUri: string): Promise<UploadResult | null> {
        try {
            const formData = new FormData();

            const filename = imageUri.split('/').pop() || 'photo.jpg';
            const match = /\.(\w+)$/.exec(filename);
            const type = match ? `image/${match[1]}` : 'image/jpeg';

            formData.append('image', {
                uri: Platform.OS === 'ios' ? imageUri.replace('file://', '') : imageUri,
                name: filename,
                type,
            } as any);

            const response = await api.post('/upload/image', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 60000, // 60s for image uploads
            });

            return response.data.data;
        } catch (error) {
            console.error('Error uploading image:', error);
            throw error;
        }
    }

    /**
     * Upload multiple images to the server (Cloudinary)
     */
    async uploadMultipleImages(imageUris: string[]): Promise<UploadResult[]> {
        try {
            const formData = new FormData();

            imageUris.forEach((uri) => {
                const filename = uri.split('/').pop() || 'photo.jpg';
                const match = /\.(\w+)$/.exec(filename);
                const type = match ? `image/${match[1]}` : 'image/jpeg';

                formData.append('images', {
                    uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
                    name: filename,
                    type,
                } as any);
            });

            const response = await api.post('/upload/images', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 60000, // 60s for image uploads
            });

            return response.data.data.images;
        } catch (error) {
            console.error('Error uploading images:', error);
            throw error;
        }
    }
}

export const uploadService = new UploadService();
