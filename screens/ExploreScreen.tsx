import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, Image, TouchableOpacity, TextInput, StyleSheet, Dimensions, SafeAreaView, Platform, StatusBar, ActivityIndicator, RefreshControl } from 'react-native';
import { SlidersHorizontal, Search, Heart } from 'lucide-react-native';
import { COLORS, MOCK_EXPLORE_ITEMS, EXPLORE_CATEGORIES } from '../constants';
import { NavigationProps, Item } from '../types';
import { listingService, Listing } from '../services/listingService';
import { categoryService, Category } from '../services/categoryService';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';

const { width } = Dimensions.get('window');
const COLUMN_WIDTH = (width - 48) / 2;

export default function ExploreScreen({ setCurrentScreen, setSelectedItem }: NavigationProps) {
    const { user } = useAuth();
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [favorites, setFavorites] = useState<string[]>([]);
    const [listings, setListings] = useState<Listing[]>([]);
    const [categories, setCategories] = useState<any[]>(EXPLORE_CATEGORIES);
    const [isLoading, setIsLoading] = useState(true);
    const [useMock, setUseMock] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        loadCategories();
        loadListings();
    }, []);

    useEffect(() => {
        loadListings();
    }, [selectedCategory]);

    const loadCategories = async () => {
        try {
            const cats = await categoryService.getCategories();
            if (cats.length > 0) {
                const mapped = [
                    { id: 'all', label: 'All' },
                    ...cats.map(c => ({ id: c.id, label: c.name })),
                ];
                setCategories(mapped);
            }
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    };

    const loadListings = async () => {
        setIsLoading(true);
        try {
            const filters: any = { limit: 20 };
            if (selectedCategory !== 'all') {
                filters.categoryId = selectedCategory;
            }

            let result;
            if (searchQuery.trim()) {
                result = await listingService.searchListings(searchQuery, filters);
            } else {
                result = await listingService.getListings(filters);
            }

            if (result.listings.length > 0) {
                setListings(result.listings);
                setUseMock(false);
            } else if (!searchQuery.trim() && selectedCategory === 'all') {
                setUseMock(true);
            } else {
                setListings([]);
                setUseMock(false);
            }
        } catch {
            setUseMock(true);
        } finally {
            setIsLoading(false);
        }
    };

    const onRefresh = useCallback(async () => {
        setIsRefreshing(true);
        await loadListings();
        setIsRefreshing(false);
    }, [selectedCategory, searchQuery]);

    const handleSearch = () => {
        loadListings();
    };

    const toggleFavorite = async (id: string) => {
        if (favorites.includes(id)) {
            setFavorites(prev => prev.filter(f => f !== id));
            await userService.removeFavorite(id);
        } else {
            setFavorites(prev => [...prev, id]);
            await userService.addFavorite(id);
        }
    };

    const handleItemPress = (listing: Listing) => {
        const item: Item = {
            id: listing.id,
            title: listing.title,
            category: listing.category?.name || '',
            price: listing.pricePerDay || 0,
            priceUnit: '/ day',
            image: listing.images?.[0]?.url || 'https://via.placeholder.com/300',
            images: listing.images?.map(img => img.url),
            owner: {
                id: listing.owner.id,
                name: `${listing.owner.firstName} ${listing.owner.lastName}`,
                avatar: listing.owner.avatar || '',
                verified: true,
            },
            rating: listing.averageRating || 0,
            description: listing.description,
        };
        setSelectedItem(item);
        setCurrentScreen('ItemDetails');
    };

    const getItemHeight = (index: number) => {
        const heights = [260, 220, 180, 220, 260, 180];
        return heights[index % heights.length];
    };

    const displayItems = useMock ? MOCK_EXPLORE_ITEMS : [];

    // Split real listings into masonry columns
    const leftListings = listings.filter((_, i) => i % 2 === 0);
    const rightListings = listings.filter((_, i) => i % 2 === 1);
    const leftMock = displayItems.filter((_: any, i: number) => i % 2 === 0);
    const rightMock = displayItems.filter((_: any, i: number) => i % 2 === 1);

    const renderRealItem = (listing: Listing, index: number) => (
        <TouchableOpacity
            key={listing.id}
            style={[styles.itemCard, { height: getItemHeight(index) }]}
            onPress={() => handleItemPress(listing)}
            activeOpacity={0.9}
        >
            <Image source={{ uri: listing.images?.[0]?.url || 'https://via.placeholder.com/300' }} style={styles.itemImage} resizeMode="cover" />
            <View style={styles.itemOverlay} />
            <TouchableOpacity style={styles.favoriteBtn} onPress={() => toggleFavorite(listing.id)}>
                <Heart color="#fff" size={20} fill={favorites.includes(listing.id) ? COLORS.primary : 'transparent'} />
            </TouchableOpacity>
            <View style={styles.itemInfo}>
                <Text style={styles.itemTitle} numberOfLines={1}>{listing.title}</Text>
                <Text style={styles.itemPrice}>${listing.pricePerDay}/day</Text>
            </View>
        </TouchableOpacity>
    );

    const renderMockItem = (item: any) => (
        <TouchableOpacity key={item.id} style={[styles.itemCard, { height: getItemHeight(parseInt(item.id.replace('e', ''))) }]}>
            <Image source={{ uri: item.image }} style={styles.itemImage} resizeMode="cover" />
            <View style={styles.itemOverlay} />
            <TouchableOpacity style={styles.favoriteBtn} onPress={() => toggleFavorite(item.id)}>
                <Heart color="#fff" size={20} fill={favorites.includes(item.id) ? COLORS.primary : 'transparent'} />
            </TouchableOpacity>
            <View style={styles.itemInfo}>
                <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.itemPrice}>${item.price}/day</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <Text style={styles.headerTitle}>Explore</Text>
                    <TouchableOpacity style={styles.filterBtn}>
                        <SlidersHorizontal color="#fff" size={24} />
                    </TouchableOpacity>
                </View>

                <View style={styles.searchBar}>
                    <Search color="#94a3b8" size={20} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search for items, brands, or styles"
                        placeholderTextColor="#94a3b8"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        onSubmitEditing={handleSearch}
                        returnKeyType="search"
                    />
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categories} contentContainerStyle={styles.categoriesContent}>
                    {categories.map((cat: any) => (
                        <TouchableOpacity
                            key={cat.id}
                            style={[styles.categoryChip, selectedCategory === cat.id && styles.categoryChipActive]}
                            onPress={() => setSelectedCategory(cat.id)}
                        >
                            <Text style={[styles.categoryText, selectedCategory === cat.id && styles.categoryTextActive]}>
                                {cat.label || cat.name}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Grid */}
            {isLoading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <ScrollView
                    style={styles.gridContainer}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.gridContent}
                    refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
                >
                    {listings.length > 0 ? (
                        <View style={styles.masonryGrid}>
                            <View style={styles.column}>{leftListings.map(renderRealItem)}</View>
                            <View style={styles.column}>{rightListings.map(renderRealItem)}</View>
                        </View>
                    ) : useMock ? (
                        <View style={styles.masonryGrid}>
                            <View style={styles.column}>{leftMock.map(renderMockItem)}</View>
                            <View style={styles.column}>{rightMock.map(renderMockItem)}</View>
                        </View>
                    ) : (
                        <View style={styles.emptyContainer}>
                            <Text style={styles.emptyText}>No results found</Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.backgroundDark },
    header: { paddingVertical: 12, paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 12 : 12, backgroundColor: 'rgba(16,28,34,0.8)' },
    headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
    headerTitle: { fontSize: 24, fontWeight: '700', color: '#fff' },
    filterBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
    searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', marginHorizontal: 16, marginVertical: 8, paddingHorizontal: 16, height: 48, borderRadius: 12, gap: 12 },
    searchInput: { flex: 1, fontSize: 16, color: '#fff' },
    categories: { marginTop: 8 },
    categoriesContent: { paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
    categoryChip: { height: 36, paddingHorizontal: 16, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    categoryChipActive: { backgroundColor: COLORS.primary },
    categoryText: { fontSize: 14, fontWeight: '500', color: '#fff' },
    categoryTextActive: { color: '#fff' },
    gridContainer: { flex: 1 },
    gridContent: { paddingHorizontal: 16, paddingBottom: 100 },
    masonryGrid: { flexDirection: 'row', gap: 12 },
    column: { flex: 1, gap: 12 },
    itemCard: { borderRadius: 12, overflow: 'hidden', backgroundColor: '#1e293b', position: 'relative' },
    itemImage: { width: '100%', height: '100%' },
    itemOverlay: { ...StyleSheet.absoluteFillObject },
    favoriteBtn: { position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center' },
    itemInfo: { position: 'absolute', bottom: 12, left: 12, right: 12 },
    itemTitle: { fontSize: 14, fontWeight: '700', color: '#fff' },
    itemPrice: { fontSize: 12, color: 'rgba(255,255,255,0.9)', marginTop: 4 },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
    emptyContainer: { alignItems: 'center', paddingTop: 80 },
    emptyText: { color: '#94a3b8', fontSize: 16 },
});
