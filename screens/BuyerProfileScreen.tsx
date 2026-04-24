import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    View, Text, ScrollView, Image, TouchableOpacity, StyleSheet,
    Dimensions, SafeAreaView, Platform, StatusBar, ActivityIndicator,
    RefreshControl, Animated, Modal, TextInput, KeyboardAvoidingView, Alert
} from 'react-native';
import {
    User, LogOut, Heart, Receipt, Camera, Star,
    ChevronRight, Calendar, Tag, ShieldCheck, MapPin, X, Phone, FileText, Edit3, Trash2
} from 'lucide-react-native';
import { COLORS } from '../constants';
import { NavigationProps } from '../types';
import { useAuth } from '../context/AuthContext';
import { rentalService, Rental } from '../services/rentalService';
import { userService } from '../services/userService';
import { uploadService } from '../services/uploadService';

const { width } = Dimensions.get('window');
const HEADER_MAX_HEIGHT = 280;
const HEADER_MIN_HEIGHT = Platform.OS === 'ios' ? 90 : 70;
const HEADER_SCROLL_DISTANCE = HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT;

export default function BuyerProfileScreen({ setCurrentScreen }: NavigationProps) {
    const [activeTab, setActiveTab] = useState<'Bookings' | 'Saved' | 'Past'>('Bookings');
    const { user, logout, refreshUser } = useAuth();
    const scrollY = useRef(new Animated.Value(0)).current;

    const [bookings, setBookings] = useState<Rental[]>([]);
    const [savedItems, setSavedItems] = useState<any[]>([]);
    const [pastRentals, setPastRentals] = useState<Rental[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isUploading, setIsUploading] = useState(false);

    // Edit Profile Modal
    const [showEditModal, setShowEditModal] = useState(false);
    const [editFirstName, setEditFirstName] = useState('');
    const [editLastName, setEditLastName] = useState('');
    const [editPhone, setEditPhone] = useState('');
    const [editBio, setEditBio] = useState('');
    const [editCity, setEditCity] = useState('');
    const [editState, setEditState] = useState('');
    const [editAddress, setEditAddress] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        loadData();
    }, [user]);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const [rentalsRes, favoritesRes] = await Promise.all([
                rentalService.getUserRentals(),
                userService.getFavorites(),
            ]);

            const allRentals = rentalsRes.rentals || [];
            setBookings(allRentals.filter(r => ['PENDING', 'CONFIRMED', 'ACTIVE'].includes(r.status)));
            setPastRentals(allRentals.filter(r => ['COMPLETED', 'CANCELLED'].includes(r.status)));
            setSavedItems(favoritesRes.favorites || []);
        } catch (error) {
            console.error('Error loading buyer data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const onRefresh = useCallback(async () => {
        setIsRefreshing(true);
        await loadData();
        setIsRefreshing(false);
    }, [user]);

    const handleLogout = async () => {
        await logout();
        setCurrentScreen('Landing');
    };

    const handleDeleteAccount = () => {
        Alert.alert(
            'Delete Account',
            'Are you sure you want to permanently delete your account? This action cannot be undone. All your bookings, saved items, messages, and data will be permanently removed.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await userService.deleteAccount();
                            await logout();
                            setCurrentScreen('Landing');
                        } catch (error) {
                            Alert.alert('Error', 'Failed to delete account. Please try again later.');
                        }
                    },
                },
            ]
        );
    };

    const handleUpdateAvatar = async () => {
        try {
            const imageUri = await uploadService.pickImage();
            if (!imageUri) return;

            setIsUploading(true);
            const result = await uploadService.uploadImage(imageUri);

            if (result && result.url) {
                await userService.updateProfile({ avatar: result.url });
                await refreshUser();
                await loadData();
            }
        } catch (error) {
            console.error('Error updating avatar:', error);
            alert('Failed to update profile picture');
        } finally {
            setIsUploading(false);
        }
    };

    const openEditModal = () => {
        setEditFirstName(user?.firstName || '');
        setEditLastName(user?.lastName || '');
        setEditPhone(user?.phone || '');
        setEditBio(user?.bio || '');
        setEditCity(user?.city || '');
        setEditState(user?.state || '');
        setEditAddress(user?.address || '');
        setShowEditModal(true);
    };

    const handleSaveProfile = async () => {
        if (!editFirstName.trim() || !editLastName.trim()) {
            alert('First name and last name are required');
            return;
        }
        setIsSaving(true);
        try {
            await userService.updateProfile({
                firstName: editFirstName.trim(),
                lastName: editLastName.trim(),
                phone: editPhone.trim() || undefined,
                bio: editBio.trim(),
                city: editCity.trim(),
                state: editState.trim(),
                address: editAddress.trim(),
            });
            await refreshUser();
            setShowEditModal(false);
        } catch (error) {
            console.error('Error saving profile:', error);
            alert('Failed to save profile');
        } finally {
            setIsSaving(false);
        }
    };

    const headerTranslateY = scrollY.interpolate({
        inputRange: [0, HEADER_SCROLL_DISTANCE],
        outputRange: [0, -HEADER_SCROLL_DISTANCE],
        extrapolate: 'clamp',
    });

    const imageScale = scrollY.interpolate({
        inputRange: [-HEADER_MAX_HEIGHT, 0],
        outputRange: [2, 1],
        extrapolate: 'clamp',
    });

    const headerOpacity = scrollY.interpolate({
        inputRange: [0, HEADER_SCROLL_DISTANCE / 2, HEADER_SCROLL_DISTANCE],
        outputRange: [1, 1, 0],
        extrapolate: 'clamp',
    });

    const renderEmptyState = (type: string) => {
        const config = {
            Bookings: { icon: Receipt, title: 'No active rentals', sub: 'Your current rental activities will appear here once you start exploring.' },
            Saved: { icon: Heart, title: 'Your wishlist is empty', sub: 'Save items you love to keep track of them and rent later.' },
            Past: { icon: Calendar, title: 'No history yet', sub: 'All your completed rental journeys will be archived here.' },
        }[type] || { icon: Receipt, title: 'Empty', sub: '' };

        const Icon = config.icon;
        return (
            <View style={styles.emptyContainer}>
                <View style={styles.emptyIconCircle}>
                    <Icon color={COLORS.slate400} size={36} strokeWidth={1.5} />
                </View>
                <Text style={styles.emptyTitle}>{config.title}</Text>
                <Text style={styles.emptySub}>{config.sub}</Text>
                {type === 'Bookings' && (
                    <TouchableOpacity style={styles.exploreBtn} onPress={() => setCurrentScreen('Discovery')} activeOpacity={0.9}>
                        <Text style={styles.exploreBtnText}>Discover Amazing Items</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    const renderRentalCard = (rental: Rental) => (
        <TouchableOpacity key={rental.id} style={styles.rentalCard} activeOpacity={0.9}>
            <Image
                source={{ uri: rental.listing?.images?.[0]?.url || 'https://images.unsplash.com/photo-1481349518771-20055b2a7b24?q=80&w=300&auto=format&fit=crop' }}
                style={styles.rentalCardImage}
            />
            <View style={styles.rentalContent}>
                <View style={styles.rentalHeader}>
                    <Text style={styles.rentalCategory}>{(rental.listing as any)?.category?.name?.toUpperCase() || 'PREMIUM RENTAL'}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: rental.status === 'CONFIRMED' ? '#22c55e15' : rental.status === 'PENDING' ? '#f59e0b15' : 'rgba(43, 173, 238, 0.1)' }]}>
                        <Text style={[styles.statusText, { color: rental.status === 'CONFIRMED' ? '#22c55e' : rental.status === 'PENDING' ? '#f59e0b' : COLORS.primary }]}>
                            {rental.status === 'CONFIRMED' ? 'APPROVED' : rental.status}
                        </Text>
                    </View>
                </View>
                <Text style={styles.rentalTitle} numberOfLines={1}>{rental.listing?.title}</Text>
                <View style={styles.rentalFooter}>
                    <View style={styles.rentalDateRow}>
                        <Calendar size={14} color={COLORS.primary} strokeWidth={2.5} />
                        <Text style={styles.rentalDateText}>{new Date(rental.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - {new Date(rental.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</Text>
                    </View>
                    <Text style={styles.rentalPrice}>₹{rental.totalPrice.toLocaleString('en-IN')}</Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    const renderSavedCard = (favorite: any) => {
        const item = favorite.listing || favorite;
        return (
            <TouchableOpacity key={favorite.id} style={styles.savedCard} activeOpacity={0.9}>
                <Image source={{ uri: item.images?.[0]?.url || 'https://images.unsplash.com/photo-1481349518771-20055b2a7b24?q=80&w=300&auto=format&fit=crop' }} style={styles.savedCardImage} />
                <View style={styles.savedCardOverlay}>
                    <View style={styles.savedCardContent}>
                        <Text style={styles.savedCardTitle} numberOfLines={1}>{item.title}</Text>
                        <View style={styles.savedCardPriceRow}>
                            <Tag size={14} color={COLORS.primary} strokeWidth={2.5} />
                            <Text style={styles.savedCardPrice}>₹{(item.pricePerDay || item.pricePerHour).toLocaleString('en-IN')}/day</Text>
                        </View>
                    </View>
                    <TouchableOpacity style={styles.removeSavedBtn} activeOpacity={0.7}>
                        <Heart size={18} color="#f43f5e" fill="#f43f5e" />
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        );
    };

    const userName = user ? `${user.firstName} ${user.lastName}` : 'Valued Renter';
    const memberSince = user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recently';

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            {/* Parallax Header Image */}
            <Animated.View style={[styles.headerBackground, { transform: [{ translateY: headerTranslateY }] }]}>
                <Animated.Image
                    source={{ uri: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=2070&auto=format&fit=crop' }}
                    style={[styles.headerImage, { transform: [{ scale: imageScale }] }]}
                />
                <View style={styles.darkOverlay} />
            </Animated.View>

            {/* Top Navigation */}
            <SafeAreaView style={styles.topNavContainer}>
                <View style={[styles.topNav]}>
                    <TouchableOpacity style={styles.iconCircle} onPress={() => setCurrentScreen('Discovery')}>
                        <ChevronRight color="#fff" size={24} style={{ transform: [{ rotate: '180deg' }] }} strokeWidth={2.5} />
                    </TouchableOpacity>
                    <Animated.Text style={[styles.topTitle, { opacity: scrollY.interpolate({ inputRange: [HEADER_SCROLL_DISTANCE - 40, HEADER_SCROLL_DISTANCE], outputRange: [0, 1], extrapolate: 'clamp' }) }]}>
                        {userName}
                    </Animated.Text>
                    <TouchableOpacity style={styles.iconCircle} onPress={handleLogout}>
                        <LogOut color="#f43f5e" size={22} strokeWidth={2.5} />
                    </TouchableOpacity>
                </View>
            </SafeAreaView>

            <Animated.ScrollView
                onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={COLORS.primary} progressViewOffset={HEADER_MAX_HEIGHT} />}
            >
                {/* Profile Card Overlay */}
                <View style={styles.profileMaster}>
                    <Animated.View style={[styles.glassCard, { opacity: headerOpacity }]}>
                        <View style={styles.avatarSection}>
                            <View style={styles.avatarGlow}>
                                <TouchableOpacity onPress={handleUpdateAvatar} disabled={isUploading} style={styles.avatarTouch}>
                                    <Image source={{ uri: user?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop' }} style={styles.avatar} />
                                    <View style={styles.cameraIcon}>
                                        {isUploading ? <ActivityIndicator size="small" color="#fff" /> : <Camera size={16} color="#fff" strokeWidth={2.5} />}
                                    </View>
                                </TouchableOpacity>
                            </View>
                            <View style={styles.nameSection}>
                                <Text style={styles.nameText} numberOfLines={1}>{userName}</Text>
                                <View style={styles.roleBadge}>
                                    <ShieldCheck size={14} color={COLORS.primary} strokeWidth={2.5} />
                                    <Text style={styles.roleText}>VERIFIED RENTER</Text>
                                </View>
                            </View>
                        </View>
                        <View style={styles.profileMeta}>
                            <View style={styles.metaItem}>
                                <MapPin size={14} color={COLORS.slate400} strokeWidth={2} />
                                <Text style={styles.metaText}>{user?.city ? `${user.city}, ${user.state || 'India'}` : 'Location not set'}</Text>
                            </View>
                            <Text style={styles.memberText}>Active since {memberSince}</Text>
                        </View>
                        <View style={styles.statsBar}>
                            <View style={styles.statItem}>
                                <Text style={styles.statValue}>{bookings.length + pastRentals.length}</Text>
                                <Text style={styles.statLabel}>RENTALS</Text>
                            </View>
                            <View style={[styles.statItem, styles.statDivider]}>
                                <Text style={styles.statValue}>{savedItems.length}</Text>
                                <Text style={styles.statLabel}>WISHLIST</Text>
                            </View>
                            <View style={styles.statItem}>
                                <Text style={styles.statValue}>{user?.totalRatings || 5}</Text>
                                <Text style={styles.statLabel}>RATING</Text>
                            </View>
                        </View>
                    </Animated.View>

                    {/* Content Section */}
                    <View style={styles.contentSection}>
                        <View style={styles.tabsRow}>
                            {(['Bookings', 'Saved', 'Past'] as const).map(tab => (
                                <TouchableOpacity
                                    key={tab}
                                    style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}
                                    onPress={() => setActiveTab(tab)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[styles.tabBtnText, activeTab === tab && styles.tabBtnTextActive]}>
                                        {tab === 'Saved' ? 'WISHLIST' : tab.toUpperCase()}
                                    </Text>
                                    {activeTab === tab && <Animated.View style={styles.tabIndicator} />}
                                </TouchableOpacity>
                            ))}
                        </View>

                        <View style={styles.tabContent}>
                            {isLoading ? (
                                <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 60 }} />
                            ) : (
                                <>
                                    {activeTab === 'Bookings' && (
                                        bookings.length > 0 ? bookings.map(renderRentalCard) : renderEmptyState('Bookings')
                                    )}
                                    {activeTab === 'Saved' && (
                                        savedItems.length > 0 ? (
                                            <View style={styles.savedGrid}>
                                                {savedItems.map(renderSavedCard)}
                                            </View>
                                        ) : renderEmptyState('Saved')
                                    )}
                                    {activeTab === 'Past' && (
                                        pastRentals.length > 0 ? pastRentals.map(renderRentalCard) : renderEmptyState('Past')
                                    )}
                                </>
                            )}
                        </View>

                        {/* Account Actions */}
                        <View style={styles.actionSection}>
                            <Text style={styles.sectionHeader}>PREFERENCES</Text>

                            <TouchableOpacity style={styles.actionRow} onPress={openEditModal} activeOpacity={0.8}>
                                <View style={styles.rowLeft}>
                                    <View style={[styles.rowIcon, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                                        <Edit3 size={20} color="#3b82f6" strokeWidth={2.5} />
                                    </View>
                                    <Text style={styles.rowText}>Edit Personal Info</Text>
                                </View>
                                <ChevronRight size={20} color={COLORS.slate400} strokeWidth={2.5} />
                            </TouchableOpacity>

                            {/* <TouchableOpacity style={styles.actionRow} activeOpacity={0.8}>
                                <View style={styles.rowLeft}>
                                    <View style={[styles.rowIcon, { backgroundColor: 'rgba(168, 85, 247, 0.15)' }]}>
                                        <ShieldCheck size={20} color="#a855f7" strokeWidth={2.5} />
                                    </View>
                                    <Text style={styles.rowText}>Security & Privacy</Text>
                                </View>
                                <ChevronRight size={20} color={COLORS.slate400} strokeWidth={2.5} />
                            </TouchableOpacity> */}

                            <TouchableOpacity style={styles.actionRow} onPress={handleLogout} activeOpacity={0.8}>
                                <View style={styles.rowLeft}>
                                    <View style={[styles.rowIcon, { backgroundColor: 'rgba(244, 63, 94, 0.15)' }]}>
                                        <LogOut size={20} color="#f43f5e" strokeWidth={2.5} />
                                    </View>
                                    <Text style={[styles.rowText, { color: '#f43f5e' }]}>Sign Out</Text>
                                </View>
                                <ChevronRight size={20} color="#f43f5e" strokeWidth={2.5} />
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.deleteAccountRow} onPress={handleDeleteAccount} activeOpacity={0.8}>
                                <View style={styles.rowLeft}>
                                    <View style={[styles.rowIcon, { backgroundColor: 'rgba(239, 68, 68, 0.12)' }]}>
                                        <Trash2 size={20} color="#ef4444" strokeWidth={2.5} />
                                    </View>
                                    <Text style={[styles.rowText, { color: '#ef4444' }]}>Delete Account</Text>
                                </View>
                                <ChevronRight size={20} color="#ef4444" strokeWidth={2.5} />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Animated.ScrollView>

            {/* Edit Profile Modal */}
            <Modal visible={showEditModal} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalKAV}>
                        <View style={styles.modalContainer}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Edit Personal Info</Text>
                                <TouchableOpacity onPress={() => setShowEditModal(false)} style={styles.modalCloseBtn}>
                                    <X color="#fff" size={22} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                                <View style={styles.modalFieldGroup}>
                                    <View style={styles.modalLabelRow}>
                                        <User color={COLORS.primary} size={14} />
                                        <Text style={styles.modalLabel}>First Name</Text>
                                    </View>
                                    <TextInput style={styles.modalInput} value={editFirstName} onChangeText={setEditFirstName} placeholderTextColor="#5d8396" placeholder="First Name" />
                                </View>
                                <View style={styles.modalFieldGroup}>
                                    <View style={styles.modalLabelRow}>
                                        <User color={COLORS.primary} size={14} />
                                        <Text style={styles.modalLabel}>Last Name</Text>
                                    </View>
                                    <TextInput style={styles.modalInput} value={editLastName} onChangeText={setEditLastName} placeholderTextColor="#5d8396" placeholder="Last Name" />
                                </View>
                                <View style={styles.modalFieldGroup}>
                                    <View style={styles.modalLabelRow}>
                                        <Phone color={COLORS.primary} size={14} />
                                        <Text style={styles.modalLabel}>Phone Number</Text>
                                    </View>
                                    <TextInput style={styles.modalInput} value={editPhone} onChangeText={setEditPhone} placeholderTextColor="#5d8396" placeholder="+91 9876543210" keyboardType="phone-pad" />
                                </View>
                                <View style={styles.modalFieldGroup}>
                                    <View style={styles.modalLabelRow}>
                                        <FileText color={COLORS.primary} size={14} />
                                        <Text style={styles.modalLabel}>Bio</Text>
                                    </View>
                                    <TextInput style={[styles.modalInput, styles.modalTextarea]} value={editBio} onChangeText={setEditBio} placeholderTextColor="#5d8396" placeholder="Tell us about yourself..." multiline numberOfLines={3} textAlignVertical="top" />
                                </View>
                                <View style={styles.modalFieldGroup}>
                                    <View style={styles.modalLabelRow}>
                                        <MapPin color={COLORS.primary} size={14} />
                                        <Text style={styles.modalLabel}>City</Text>
                                    </View>
                                    <TextInput style={styles.modalInput} value={editCity} onChangeText={setEditCity} placeholderTextColor="#5d8396" placeholder="City" />
                                </View>
                                <View style={styles.modalFieldGroup}>
                                    <View style={styles.modalLabelRow}>
                                        <MapPin color={COLORS.primary} size={14} />
                                        <Text style={styles.modalLabel}>State</Text>
                                    </View>
                                    <TextInput style={styles.modalInput} value={editState} onChangeText={setEditState} placeholderTextColor="#5d8396" placeholder="State" />
                                </View>
                                <View style={styles.modalFieldGroup}>
                                    <View style={styles.modalLabelRow}>
                                        <MapPin color={COLORS.primary} size={14} />
                                        <Text style={styles.modalLabel}>Address</Text>
                                    </View>
                                    <TextInput style={styles.modalInput} value={editAddress} onChangeText={setEditAddress} placeholderTextColor="#5d8396" placeholder="Street address" />
                                </View>
                                <View style={{ height: 20 }} />
                            </ScrollView>

                            <TouchableOpacity style={[styles.modalSaveBtn, isSaving && { opacity: 0.6 }]} onPress={handleSaveProfile} disabled={isSaving}>
                                {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.modalSaveBtnText}>Save Changes</Text>}
                            </TouchableOpacity>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.backgroundDark },
    headerBackground: { position: 'absolute', top: 0, left: 0, right: 0, height: HEADER_MAX_HEIGHT, overflow: 'hidden', zIndex: 0 },
    headerImage: { width: '100%', height: '100%', resizeMode: 'cover' },
    darkOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
    topNavContainer: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
    topNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: HEADER_MIN_HEIGHT },
    topTitle: { color: '#fff', fontSize: 18, fontWeight: '900', letterSpacing: 0.5 },
    iconCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },

    scrollContent: { paddingTop: HEADER_MAX_HEIGHT - 80 },
    profileMaster: { flex: 1, backgroundColor: COLORS.backgroundDark, borderTopLeftRadius: 45, borderTopRightRadius: 45, paddingBottom: 120 },

    glassCard: {
        marginTop: -120, marginHorizontal: 20, backgroundColor: 'rgba(25, 43, 51, 0.98)',
        borderRadius: 35, padding: 28, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)',
        shadowColor: '#000', shadowOffset: { width: 0, height: 15 }, shadowOpacity: 0.4, shadowRadius: 25, elevation: 15
    },
    avatarSection: { flexDirection: 'row', alignItems: 'center', marginBottom: 25 },
    avatarGlow: { width: 96, height: 96, borderRadius: 48, padding: 4, backgroundColor: 'rgba(43, 173, 238, 0.4)', justifyContent: 'center', alignItems: 'center' },
    avatarTouch: { width: 88, height: 88, borderRadius: 44, overflow: 'hidden', position: 'relative', borderWidth: 2, borderColor: '#fff' },
    avatar: { width: '100%', height: '100%', resizeMode: 'cover' },
    cameraIcon: { position: 'absolute', bottom: 0, right: 0, left: 0, height: 30, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
    nameSection: { marginLeft: 20, flex: 1 },
    nameText: { fontSize: 26, fontWeight: '900', color: '#fff', marginBottom: 8, letterSpacing: -0.5 },
    roleBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(43, 173, 238, 0.15)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, alignSelf: 'flex-start' },
    roleText: { color: COLORS.primary, fontSize: 11, fontWeight: '900', letterSpacing: 1.2 },

    profileMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', paddingTop: 18 },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metaText: { color: COLORS.slate400, fontSize: 13, fontWeight: '700' },
    memberText: { color: 'rgba(255,255,255,0.35)', fontSize: 11, fontWeight: '600' },

    statsBar: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 24, paddingVertical: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', gap: 10 },
    statItem: { flex: 1, alignItems: 'center' },
    statDivider: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    statValue: { fontSize: 22, fontWeight: '900', color: '#fff', marginBottom: 4 },
    statLabel: { fontSize: 10, fontWeight: '900', color: COLORS.primary, letterSpacing: 1.5 },

    contentSection: { paddingHorizontal: 20, marginTop: 35 },
    tabsRow: { flexDirection: 'row', marginBottom: 28, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 20, padding: 6 },
    tabBtn: { flex: 1, paddingVertical: 14, alignItems: 'center', borderRadius: 16, position: 'relative' },
    tabBtnActive: { backgroundColor: 'rgba(43, 173, 238, 0.15)' },
    tabBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.slate400, letterSpacing: 0.5 },
    tabBtnTextActive: { color: COLORS.primary },
    tabIndicator: { position: 'absolute', bottom: 6, width: 24, height: 3, backgroundColor: COLORS.primary, borderRadius: 2 },

    tabContent: { minHeight: 250 },
    rentalCard: {
        flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 28,
        marginBottom: 18, padding: 15, borderWidth: 1.2, borderColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 12, elevation: 8
    },
    rentalCardImage: { width: 90, height: 90, borderRadius: 22 },
    rentalContent: { flex: 1, marginLeft: 18 },
    rentalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
    rentalCategory: { fontSize: 10, fontWeight: '900', color: COLORS.slate400, letterSpacing: 1.2 },
    statusBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 },
    statusText: { fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
    rentalTitle: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 10, letterSpacing: -0.2 },
    rentalFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    rentalDateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    rentalDateText: { fontSize: 12, color: COLORS.slate400, fontWeight: '600' },
    rentalPrice: { fontSize: 18, fontWeight: '900', color: COLORS.primary },

    savedGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
    savedCard: { width: (width - 58) / 2, height: 240, borderRadius: 30, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1.2, borderColor: 'rgba(255,255,255,0.08)' },
    savedCardImage: { width: '100%', height: '100%' },
    savedCardOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.7)', padding: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    savedCardContent: { flex: 1 },
    savedCardTitle: { color: '#fff', fontSize: 14, fontWeight: '800', marginBottom: 6 },
    savedCardPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    savedCardPrice: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '700' },
    removeSavedBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },

    emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
    emptyIconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', marginBottom: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    emptyTitle: { fontSize: 20, fontWeight: '900', color: '#fff', marginBottom: 10 },
    emptySub: { fontSize: 14, color: COLORS.slate400, textAlign: 'center', marginHorizontal: 40, lineHeight: 22, fontWeight: '500' },
    exploreBtn: { marginTop: 25, backgroundColor: COLORS.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: 18, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 8 },
    exploreBtnText: { color: '#fff', fontWeight: '900', fontSize: 15, letterSpacing: 0.5 },

    actionSection: { marginTop: 45 },
    sectionHeader: { fontSize: 12, fontWeight: '900', color: COLORS.slate400, letterSpacing: 2.5, marginBottom: 25, marginLeft: 5 },
    actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.04)', padding: 20, borderRadius: 24, marginBottom: 15, borderWidth: 1.2, borderColor: 'rgba(255,255,255,0.08)', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
    rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 18 },
    rowIcon: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    rowText: { color: '#fff', fontSize: 16, fontWeight: '700' },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
    modalKAV: { flex: 1, justifyContent: 'flex-end' },
    modalContainer: { backgroundColor: '#101c22', borderTopLeftRadius: 40, borderTopRightRadius: 40, paddingHorizontal: 28, paddingTop: 30, paddingBottom: Platform.OS === 'ios' ? 45 : 30, maxHeight: '88%', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.1)', borderBottomWidth: 0 },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 25 },
    modalTitle: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
    modalCloseBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
    modalScroll: { flexGrow: 0 },
    modalFieldGroup: { marginBottom: 20 },
    modalLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
    modalLabel: { fontSize: 14, fontWeight: '800', color: '#92b7c9', letterSpacing: 0.3 },
    modalInput: { backgroundColor: 'rgba(0,0,0,0.4)', borderWidth: 1.5, borderColor: '#325567', borderRadius: 18, paddingHorizontal: 18, paddingVertical: 16, color: '#fff', fontSize: 16, fontWeight: '600' },
    modalTextarea: { minHeight: 100, paddingTop: 16 },
    modalSaveBtn: { backgroundColor: COLORS.primary, height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginTop: 15, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 10 },
    modalSaveBtnText: { fontSize: 17, fontWeight: '900', color: '#fff', letterSpacing: 1 },
    deleteAccountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(239, 68, 68, 0.08)', padding: 20, borderRadius: 24, marginBottom: 15, borderWidth: 1.2, borderColor: 'rgba(239, 68, 68, 0.2)' },
});

