import * as Location from 'expo-location';

export interface LocationData {
    latitude: number;
    longitude: number;
    city?: string;
    address?: string;
}

class LocationService {
    /**
     * Request location permissions
     */
    async requestPermission(): Promise<boolean> {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            return status === 'granted';
        } catch (error) {
            console.error('Error requesting location permission:', error);
            return false;
        }
    }

    /**
     * Check if location permission is already granted
     */
    async hasPermission(): Promise<boolean> {
        try {
            const { status } = await Location.getForegroundPermissionsAsync();
            return status === 'granted';
        } catch (error) {
            return false;
        }
    }

    /**
     * Get the current location with reverse geocoding
     */
    async getCurrentLocation(): Promise<LocationData | null> {
        try {
            const hasPermission = await this.requestPermission();
            if (!hasPermission) {
                console.warn('[LocationService] Permission denied');
                return null;
            }

            // Use a timeout to prevent hanging forever
            const locationPromise = Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
            });

            const timeoutPromise = new Promise<never>((_, reject) =>
                setTimeout(() => reject(new Error('Location request timed out')), 15000)
            );

            let location;
            try {
                location = await Promise.race([locationPromise, timeoutPromise]);
            } catch (raceError) {
                console.warn('[LocationService] High accuracy failed, trying low accuracy:', raceError);
                // Fallback to last known location
                location = await Location.getLastKnownPositionAsync();
                if (!location) {
                    console.error('[LocationService] No last known position available');
                    return null;
                }
            }

            const { latitude, longitude } = location.coords;
            console.log('[LocationService] Got coordinates:', latitude, longitude);

            // Reverse geocode to get city/address
            let geocode = null;
            try {
                geocode = await this.reverseGeocode(latitude, longitude);
            } catch (geoErr) {
                console.warn('[LocationService] Reverse geocode failed, continuing without address:', geoErr);
            }

            return {
                latitude,
                longitude,
                city: geocode?.city,
                address: geocode?.address,
            };
        } catch (error) {
            console.error('[LocationService] Error getting current location:', error);
            return null;
        }
    }

    /**
     * Reverse geocode coordinates to get city and address
     */
    async reverseGeocode(latitude: number, longitude: number): Promise<{ city?: string; address?: string } | null> {
        try {
            const results = await Location.reverseGeocodeAsync({ latitude, longitude });

            if (results && results.length > 0) {
                const place = results[0];
                const city = place.city || place.subregion || place.region || '';
                const addressParts = [
                    place.name,
                    place.street,
                    place.city,
                    place.region,
                ].filter(Boolean);
                const address = addressParts.join(', ');

                return { city, address };
            }

            return null;
        } catch (error) {
            console.error('Error reverse geocoding:', error);
            return null;
        }
    }
}

export const locationService = new LocationService();
