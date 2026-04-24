import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, Image, TouchableOpacity, StyleSheet, Dimensions, SafeAreaView, Platform, StatusBar, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { ChevronLeft, MoreHorizontal, MapPin, Star, MessageCircle, UserPlus, UserCheck, Pencil, Trash2 } from 'lucide-react-native';
import { COLORS, MOCK_WARDROBE_ITEMS } from '../constants';
import { NavigationProps, Conversation, Item } from '../types';
import { useAuth } from '../context/AuthContext';
import { userService, UserProfileFull } from '../services/userService';
import { reviewService, Review } from '../services/reviewService';
import { messageService } from '../services/messageService';
import { listingService } from '../services/listingService';

const { width } = Dimensions.get('window');
const CONTENT_PADDING = 32;
const COLUMN_GAP = 8;
const ITEM_SIZE = (width - CONTENT_PADDING - (COLUMN_GAP * 2)) / 3;

export default function UserProfileScreen({ setCurrentScreen, userRole, viewingProfileId, setSelectedConversation, setEditingListingId, setSelectedItem, goBack }: NavigationProps) {
    const [activeTab, setActiveTab] = useState<'Listings' | 'Reviews'>('Listings');
    const { user: authUser } = useAuth();

    // Profile data
    const [profile, setProfile] = useState<UserProfileFull | null>(null);
    const [listings, setListings] = useState<any[]>([]);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [useMock, setUseMock] = useState(false);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followerCount, setFollowerCount] = useState(0);

    const profileId = viewingProfileId || authUser?.id;
    const isOwnProfile = !viewingProfileId || viewingProfileId === authUser?.id;

    useEffect(() => {
        loadProfileData();
    }, [profileId]);

    const loadProfileData = async () => {
        if (!profileId) {
            setUseMock(true);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const [profileData, listingsData, reviewsData] = await Promise.all([
                userService.getProfile(profileId),
                userService.getUserListings(profileId),
                reviewService.getUserReviews(profileId),
            ]);

            if (profileData) {
                setProfile(profileData);
                setListings(listingsData.listings || []);
                setReviews(reviewsData.reviews || []);
                setIsFollowing(profileData.isFollowing || false);
                setFollowerCount(profileData.followerCount || 0);
                setUseMock(false);
            } else {
                setUseMock(true);
            }
        } catch (error) {
            console.error('Error loading profile:', error);
            setUseMock(true);
        } finally {
            setIsLoading(false);
        }
    };

    const onRefresh = useCallback(async () => {
        setIsRefreshing(true);
        await loadProfileData();
        setIsRefreshing(false);
    }, [profileId]);

    const handleItemPress = (item: any) => {
        if (!setSelectedItem) return;

        if (!useMock) {
            const mappedItem: Item = {
                id: item.id,
                title: item.title,
                category: item.category?.name || '',
                price: item.pricePerDay || item.pricePerHour || 0,
                priceUnit: item.pricePerDay ? '/ day' : '/ hour',
                image: item.images?.[0]?.url || 'https://via.placeholder.com/300',
                images: item.images?.map((img: any) => img.url),
                owner: {
                    id: profileId,
                    name: displayName,
                    avatar: displayAvatar,
                    verified: true,
                },
                rating: item.averageRating || 0,
                description: item.description,
                securityDeposit: item.securityDeposit || undefined,
            };
            setSelectedItem(mappedItem);
        } else {
            setSelectedItem(item);
        }
        setCurrentScreen('ItemDetails');
    };

    // Display values - use real data or fallbacks
    const displayName = profile ? `${profile.firstName} ${profile.lastName}` : (authUser ? `${authUser.firstName} ${authUser.lastName}` : 'Lister');
    const displayAvatar = profile?.avatar || authUser?.avatar || 'https://via.placeholder.com/100';
    const displayLocation = profile?.city ? `${profile.city}${profile.state ? `, ${profile.state}` : ''}` : 'Location not set';
    const displayRating = profile?.averageRating?.toFixed(1) || '0.0';
    const displayTotalRatings = profile?.totalRatings || 0;
    const displayListingCount = listings.length || profile?._count?.listings || 0;
    const displayItems = useMock ? MOCK_WARDROBE_ITEMS.slice(0, 9) : listings;

    if (isLoading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Parallax Cover Image */}
            <View style={styles.coverContainer}>
                <Image
                    source={{ uri: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=2070&auto=format&fit=crop' }}
                    style={styles.coverImage}
                />
                <View style={[styles.overlay, { backgroundColor: 'rgba(16, 28, 34, 0.4)' }]} />
            </View>

            <SafeAreaView style={styles.safeContainer}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => goBack ? goBack() : setCurrentScreen('Discovery')}
                        style={styles.headerIconBtn}
                    >
                        <ChevronLeft color="#fff" size={24} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{isOwnProfile ? 'My Profile' : 'Lister Profile'}</Text>
                    <TouchableOpacity
                        onPress={() => isOwnProfile && userRole === 'lister' ? setCurrentScreen('Dashboard') : null}
                        style={styles.headerIconBtn}
                    >
                        {isOwnProfile && <MoreHorizontal color="#fff" size={24} />}
                    </TouchableOpacity>
                </View>

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                    refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
                >
                    {/* Glassmorphic Profile Card */}
                    <View style={styles.glassCard}>
                        <View style={styles.profileMain}>
                            <View style={styles.avatarWrapper}>
                                <Image source={{ uri: displayAvatar }} style={styles.avatar} />
                                {(profile?.averageRating || 0) >= 4.5 && (
                                    <View style={styles.verifiedBadge}>
                                        <Text style={styles.checkMark}>✓</Text>
                                    </View>
                                )}
                            </View>

                            <View style={styles.profileDetails}>
                                <Text style={styles.name}>{displayName}</Text>
                                <View style={styles.locationContainer}>
                                    <MapPin color={COLORS.primary} size={14} />
                                    <Text style={styles.locationText}>{displayLocation}</Text>
                                </View>
                            </View>
                        </View>

                        {/* Action Buttons */}
                        {!isOwnProfile && (
                            <View style={styles.actionRow}>
                                <TouchableOpacity style={styles.primaryAction} onPress={async () => {
                                    if (!profileId) return;
                                    try {
                                        const result = await messageService.createConversation({ recipientId: profileId });
                                        if (setSelectedConversation && result.conversation) {
                                            const mapped: Conversation = {
                                                id: result.conversation.id,
                                                user: { id: profileId, name: displayName, avatar: displayAvatar },
                                                lastMessage: '',
                                                timestamp: new Date().toISOString(),
                                                item: { id: '', title: '', image: '' },
                                            };
                                            setSelectedConversation(mapped);
                                            setCurrentScreen('Chat');
                                        }
                                    } catch (error) {
                                        Alert.alert('Error', 'Failed to start conversation');
                                    }
                                }}>
                                    <MessageCircle size={18} color="#fff" />
                                    <Text style={styles.primaryActionText}>Message</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.secondaryAction, isFollowing && styles.followingAction]}
                                    onPress={async () => {
                                        if (!profileId) return;
                                        if (isFollowing) {
                                            const success = await userService.unfollowUser(profileId);
                                            if (success) { setIsFollowing(false); setFollowerCount(prev => Math.max(0, prev - 1)); }
                                        } else {
                                            const success = await userService.followUser(profileId);
                                            if (success) { setIsFollowing(true); setFollowerCount(prev => prev + 1); }
                                        }
                                    }}
                                >
                                    {isFollowing ? <UserCheck size={18} color="#fff" /> : <UserPlus size={18} color="#fff" />}
                                    <Text style={styles.secondaryActionText}>{isFollowing ? 'Following' : 'Follow'}</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {isOwnProfile && (
                            <View style={styles.actionRow}>
                                <TouchableOpacity style={styles.primaryAction} onPress={() => setCurrentScreen('Dashboard')}>
                                    <Text style={styles.primaryActionText}>Manage Dashboard</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>

                    {/* Stats Section */}
                    <View style={styles.statsRow}>
                        <View style={styles.statItem}>
                            <Text style={styles.statCount}>{displayListingCount}</Text>
                            <Text style={styles.statName}>Items</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Text style={styles.statCount}>{followerCount}</Text>
                            <Text style={styles.statName}>Followers</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <View style={styles.ratingBox}>
                                <Text style={styles.statCount}>{displayRating}</Text>
                                <Star color="#FFD700" size={14} fill="#FFD700" style={{ marginLeft: 2, marginBottom: 2 }} />
                            </View>
                            <Text style={styles.statName}>{displayTotalRatings} Reviews</Text>
                        </View>
                    </View>

                    {/* Content Section */}
                    <View style={styles.contentCard}>
                        {/* Custom Tabs */}
                        <View style={styles.tabsWrapper}>
                            <TouchableOpacity
                                style={[styles.tabItem, activeTab === 'Listings' && styles.tabItemActive]}
                                onPress={() => setActiveTab('Listings')}
                            >
                                <Text style={[styles.tabItemText, activeTab === 'Listings' && styles.tabItemTextActive]}>
                                    Wardrobe
                                </Text>
                                {activeTab === 'Listings' && <View style={styles.tabIndicator} />}
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.tabItem, activeTab === 'Reviews' && styles.tabItemActive]}
                                onPress={() => setActiveTab('Reviews')}
                            >
                                <Text style={[styles.tabItemText, activeTab === 'Reviews' && styles.tabItemTextActive]}>
                                    Reviews
                                </Text>
                                {activeTab === 'Reviews' && <View style={styles.tabIndicator} />}
                            </TouchableOpacity>
                        </View>

                        {/* Tab Content */}
                        <View style={styles.tabContent}>
                            {activeTab === 'Listings' && (
                                <View style={styles.grid}>
                                    {displayItems.length > 0 ? displayItems.map((item: any) => {
                                        const imageUri = useMock ? item.image : (item.images?.[0]?.url || 'https://via.placeholder.com/200');
                                        const price = useMock ? item.price : (item.pricePerDay || 0);
                                        return (
                                            <TouchableOpacity 
                                                key={item.id} 
                                                style={styles.gridCard}
                                                onPress={() => handleItemPress(item)}
                                                activeOpacity={0.9}
                                            >
                                                <Image source={{ uri: imageUri }} style={styles.gridImg} />
                                                <View style={styles.gridPrice}>
                                                    <Text style={styles.gridPriceText}>₹{price}</Text>
                                                </View>
                                                {isOwnProfile && !useMock && (
                                                    <View style={styles.itemActions}>
                                                        <TouchableOpacity
                                                            style={styles.itemActionBtn}
                                                            onPress={() => {
                                                                setEditingListingId?.(item.id);
                                                                setCurrentScreen('EditListing');
                                                            }}
                                                        >
                                                            <Pencil color="#fff" size={14} />
                                                        </TouchableOpacity>
                                                        <TouchableOpacity
                                                            style={[styles.itemActionBtn, styles.deleteActionBtn]}
                                                            onPress={() => {
                                                                Alert.alert(
                                                                    'Delete Listing',
                                                                    `Are you sure you want to delete "${item.title}"?`,
                                                                    [
                                                                        { text: 'Cancel', style: 'cancel' },
                                                                        {
                                                                            text: 'Delete',
                                                                            style: 'destructive',
                                                                            onPress: async () => {
                                                                                const success = await listingService.deleteListing(item.id);
                                                                                if (success) {
                                                                                    setListings(prev => prev.filter((l: any) => l.id !== item.id));
                                                                                } else {
                                                                                    Alert.alert('Error', 'Failed to delete listing');
                                                                                }
                                                                            },
                                                                        },
                                                                    ]
                                                                );
                                                            }}
                                                        >
                                                            <Trash2 color="#fff" size={14} />
                                                        </TouchableOpacity>
                                                    </View>
                                                )}
                                            </TouchableOpacity>
                                        );
                                    }) : (
                                        <View style={styles.emptyWrap}>
                                            <Text style={styles.emptyMsg}>No items listed yet.</Text>
                                        </View>
                                    )}
                                </View>
                            )}

                            {activeTab === 'Reviews' && (
                                <View style={styles.reviewsWrapper}>
                                    {reviews.length > 0 ? reviews.map((review) => (
                                        <View key={review.id} style={styles.reviewElement}>
                                            <View style={styles.reviewHeader}>
                                                <Image
                                                    source={{ uri: review.reviewer.avatar || 'https://via.placeholder.com/40' }}
                                                    style={styles.reviewerPic}
                                                />
                                                <View style={styles.reviewMeta}>
                                                    <Text style={styles.reviewerTitle}>{review.reviewer.firstName} {review.reviewer.lastName}</Text>
                                                    <View style={styles.reviewStars}>
                                                        {[1, 2, 3, 4, 5].map(s => (
                                                            <Star key={s} color="#FFD700" size={10} fill={s <= review.rating ? '#FFD700' : 'transparent'} />
                                                        ))}
                                                    </View>
                                                </View>
                                                <Text style={styles.reviewDate}>2d ago</Text>
                                            </View>
                                            {review.comment && <Text style={styles.reviewMsg}>{review.comment}</Text>}
                                        </View>
                                    )) : (
                                        <View style={styles.emptyWrap}>
                                            <Text style={styles.emptyMsg}>No reviews yet.</Text>
                                        </View>
                                    )}
                                </View>
                            )}
                        </View>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.backgroundDark },
    safeContainer: { flex: 1 },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    /* Parallax Cover */
    coverContainer: { position: 'absolute', top: 0, left: 0, right: 0, height: 260 },
    coverImage: { width: '100%', height: '100%', resizeMode: 'cover' },
    overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },

    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, height: 50,
        marginTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    headerIconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.3)' },
    headerTitle: { fontSize: 16, fontWeight: '800', color: '#fff', textTransform: 'uppercase', letterSpacing: 1 },

    scrollContent: { paddingTop: 60, paddingBottom: 40 },

    /* Glass Card */
    glassCard: {
        marginHorizontal: 16,
        backgroundColor: 'rgba(25, 43, 51, 0.85)',
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    profileMain: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    avatarWrapper: { position: 'relative' },
    avatar: { width: 90, height: 90, borderRadius: 45, borderWidth: 4, borderColor: COLORS.primary },
    verifiedBadge: {
        position: 'absolute', bottom: 4, right: 4,
        width: 26, height: 26, borderRadius: 13,
        backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
        borderWidth: 3, borderColor: '#192b33'
    },
    checkMark: { color: '#fff', fontSize: 13, fontWeight: '900' },
    profileDetails: { marginLeft: 16, flex: 1 },
    name: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 6 },
    locationContainer: { flexDirection: 'row', alignItems: 'center' },
    locationText: { color: COLORS.slate400, fontSize: 14, marginLeft: 4, fontWeight: '500' },

    actionRow: { flexDirection: 'row', gap: 12 },
    primaryAction: {
        flex: 1, height: 48, backgroundColor: COLORS.primary,
        borderRadius: 14, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'center', gap: 8
    },
    primaryActionText: { color: '#fff', fontWeight: '800', fontSize: 15 },
    secondaryAction: {
        width: 120, height: 48, backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 14, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', gap: 8
    },
    followingAction: { backgroundColor: 'rgba(43, 173, 238, 0.2)', borderColor: COLORS.primary },
    secondaryActionText: { color: '#fff', fontWeight: '700', fontSize: 14 },

    /* Stats */
    statsRow: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 24, paddingVertical: 24
    },
    statItem: { alignItems: 'center' },
    statCount: { fontSize: 20, fontWeight: '800', color: '#fff' },
    statName: { fontSize: 12, fontWeight: '600', color: COLORS.slate400, marginTop: 4, textTransform: 'uppercase' },
    statDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.1)' },
    ratingBox: { flexDirection: 'row', alignItems: 'center' },

    /* Content Card */
    contentCard: {
        backgroundColor: '#192b33',
        borderTopLeftRadius: 32, borderTopRightRadius: 32,
        minHeight: 500, paddingTop: 24
    },
    tabsWrapper: {
        flexDirection: 'row', paddingHorizontal: 24, marginBottom: 20,
        gap: 32
    },
    tabItem: { paddingVertical: 8, position: 'relative' },
    tabItemActive: { },
    tabIndicator: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: 3, backgroundColor: COLORS.primary, borderRadius: 2
    },
    tabItemText: { fontSize: 16, fontWeight: '700', color: COLORS.slate400 },
    tabItemTextActive: { color: '#fff' },

    tabContent: { paddingHorizontal: 16 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: COLUMN_GAP, paddingBottom: 20 },
    gridCard: {
        width: ITEM_SIZE, height: ITEM_SIZE * 1.3,
        borderRadius: 12, overflow: 'hidden', position: 'relative'
    },
    gridImg: { width: '100%', height: '100%', resizeMode: 'cover' },
    gridPrice: {
        position: 'absolute', top: 10, right: 10,
        backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 8,
        paddingVertical: 4, borderRadius: 8,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)'
    },
    gridPriceText: { color: '#fff', fontSize: 12, fontWeight: '800' },
    itemActions: {
        position: 'absolute', bottom: 8, left: 8, right: 8,
        flexDirection: 'row', justifyContent: 'flex-end', gap: 6,
    },
    itemActionBtn: {
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: 'rgba(43, 173, 238, 0.85)',
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3, shadowRadius: 4, elevation: 4,
    },
    deleteActionBtn: {
        backgroundColor: 'rgba(239, 68, 68, 0.85)',
    },

    reviewsWrapper: { gap: 16 },
    reviewElement: {
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 20, padding: 16,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)'
    },
    reviewHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
    reviewerPic: { width: 44, height: 44, borderRadius: 22, marginRight: 12 },
    reviewMeta: { flex: 1 },
    reviewerTitle: { color: '#fff', fontWeight: '700', fontSize: 15 },
    reviewStars: { flexDirection: 'row', gap: 2, marginTop: 4 },
    reviewDate: { color: COLORS.slate400, fontSize: 12 },
    reviewMsg: { color: 'rgba(255,255,255,0.7)', fontSize: 14, lineHeight: 22 },

    emptyWrap: { width: '100%', alignItems: 'center', paddingVertical: 60 },
    emptyMsg: { color: COLORS.slate400, fontSize: 15, fontWeight: '500' },
});
