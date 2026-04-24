
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, Image, TouchableOpacity, StyleSheet, Dimensions, SafeAreaView, Platform, StatusBar, ActivityIndicator, RefreshControl, Modal, TextInput, KeyboardAvoidingView, Alert } from 'react-native';
import { Star, Share2, TrendingUp, ShoppingBag, Plus, LogOut, ChevronLeft, Camera, Users, Bell, Check, X, Edit3, Phone, MapPin, FileText, User as UserIcon, Trash2 } from 'lucide-react-native';
import { COLORS, MOCK_WARDROBE_ITEMS } from '../constants';
import { NavigationProps, WardrobeItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/userService';
import { uploadService } from '../services/uploadService';
import { rentalService, Rental } from '../services/rentalService';
import { notificationService, NotificationItem } from '../services/notificationService';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

export default function DashboardScreen({ setCurrentScreen }: NavigationProps) {
    const [activeTab, setActiveTab] = useState<'Wardrobe' | 'Bookings' | 'Saved'>('Wardrobe');
    const { user, logout, refreshUser } = useAuth();

    // Real data state
    const [myListings, setMyListings] = useState<any[]>([]);
    const [myBookings, setMyBookings] = useState<Rental[]>([]);
    const [incomingRequests, setIncomingRequests] = useState<Rental[]>([]);
    const [savedItems, setSavedItems] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [approvingId, setApprovingId] = useState<string | null>(null);
    const [rejectingId, setRejectingId] = useState<string | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const [isUploading, setIsUploading] = useState(false);
    const [useMock, setUseMock] = useState(false);

    // Notifications
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);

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
            if (user?.id) {
                const [listingsRes, bookingsRes, lendingRes, favoritesRes, notifRes] = await Promise.all([
                    userService.getUserListings(user.id),
                    rentalService.getUserRentals(),
                    rentalService.getLendingRentals(),
                    userService.getFavorites(),
                    notificationService.getNotifications(),
                ]);

                setMyListings(listingsRes.listings || []);
                setMyBookings(bookingsRes.rentals || []);
                setIncomingRequests(lendingRes.rentals || []);
                setSavedItems(favoritesRes.favorites || []);
                setNotifications(notifRes.notifications || []);
                setUnreadCount(notifRes.unreadCount || 0);
                setUseMock(listingsRes.listings.length === 0);
            } else {
                setUseMock(true);
            }
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            setUseMock(true);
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
            'Are you sure you want to permanently delete your account? This action cannot be undone. All your listings, bookings, messages, and data will be permanently removed.',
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

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'ACTIVE': case 'active': return '#22c55e';
            case 'RENTED': case 'rented': return COLORS.primary;
            case 'DRAFT': case 'draft': return '#64748b';
            default: return '#64748b';
        }
    };

    const getStatusLabel = (status: string): string => {
        return status.toUpperCase();
    };


    const handleUpdateAvatar = async () => {
        try {
            const imageUri = await uploadService.pickImage();
            if (!imageUri) return;

            setIsUploading(true);
            const result = await uploadService.uploadImage(imageUri);

            if (result && result.url) {
                // Update profile with new avatar
                await userService.updateProfile({ avatar: result.url });
                await refreshUser(); // Refresh global user state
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

    const handleApproveRental = async (rentalId: string) => {
        setApprovingId(rentalId);
        try {
            await rentalService.updateRentalStatus(rentalId, 'CONFIRMED');
            Alert.alert('Approved!', 'Rental request has been approved.');
            await loadData();
        } catch (error) {
            console.error('Error approving rental:', error);
            Alert.alert('Error', 'Failed to approve rental. Please try again.');
        } finally {
            setApprovingId(null);
        }
    };

    const handleRejectRental = async (rentalId: string) => {
        Alert.alert(
            'Reject Request',
            'Are you sure you want to reject this rental request?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reject',
                    style: 'destructive',
                    onPress: async () => {
                        setRejectingId(rentalId);
                        try {
                            await rentalService.updateRentalStatus(rentalId, 'CANCELLED');
                            Alert.alert('Rejected', 'Rental request has been rejected.');
                            await loadData();
                        } catch (error) {
                            console.error('Error rejecting rental:', error);
                            Alert.alert('Error', 'Failed to reject rental.');
                        } finally {
                            setRejectingId(null);
                        }
                    },
                },
            ]
        );
    };

    const userName = user ? `${user.firstName} ${user.lastName}` : 'User';
    const userHandle = user ? `@${user.firstName?.toLowerCase()}${user.lastName?.toLowerCase()}` : '@user';
    const userLocation = user?.city && user?.state ? `${user.city}, ${user.state}` : 'Location not set';

    const pendingRequests = incomingRequests.filter(r => r.status === 'PENDING');
    const confirmedRequests = incomingRequests.filter(r => ['CONFIRMED', 'ACTIVE', 'COMPLETED'].includes(r.status));

    const renderTabContent = () => {
        if (isLoading) {
            return (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            );
        }

        switch (activeTab) {
            case 'Wardrobe': {
                const items = useMock ? MOCK_WARDROBE_ITEMS : myListings;
                return (
                    <View style={styles.gridContainer}>
                        <TouchableOpacity style={styles.addItemCard} onPress={() => setCurrentScreen('CreateListing')}>
                            <Plus color={COLORS.primary} size={32} />
                            <Text style={styles.addItemText}>List New Item</Text>
                        </TouchableOpacity>

                        {items.map((item: any) => {
                            const isMock = useMock;
                            const imageUri = isMock ? item.image : (item.images?.[0]?.url || 'https://via.placeholder.com/200');
                            const title = isMock ? item.title : item.title;
                            const price = isMock ? item.price : item.pricePerDay;
                            const status = isMock ? item.status : item.status;

                            return (
                                <TouchableOpacity key={item.id} style={styles.itemCard}>
                                    <Image source={{ uri: imageUri }} style={styles.itemImage} resizeMode="cover" />
                                    <View style={styles.itemOverlay} />
                                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(status) + 'E6' }]}>
                                        <Text style={styles.statusText}>{getStatusLabel(status)}</Text>
                                    </View>
                                    <View style={styles.itemInfo}>
                                        <Text style={styles.itemTitle} numberOfLines={1}>{title}</Text>
                                        <Text style={styles.itemPrice}>${price}/day</Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                );
            }
            case 'Bookings':
                return (
                    <View>
                        {/* Incoming Rental Requests */}
                        {pendingRequests.length > 0 && (
                            <View style={styles.requestSection}>
                                <Text style={styles.requestSectionTitle}>INCOMING REQUESTS</Text>
                                {pendingRequests.map((rental) => (
                                    <View key={rental.id} style={styles.requestCard}>
                                        <Image
                                            source={{ uri: rental.listing?.images?.[0]?.url || 'https://via.placeholder.com/100' }}
                                            style={styles.requestImage}
                                        />
                                        <View style={styles.requestContent}>
                                            <Text style={styles.requestItemTitle} numberOfLines={1}>{rental.listing?.title}</Text>
                                            <Text style={styles.requestRenter}>
                                                From: {rental.renter?.firstName} {rental.renter?.lastName}
                                            </Text>
                                            <Text style={styles.requestDate}>
                                                {new Date(rental.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} - {new Date(rental.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                                            </Text>
                                            <Text style={styles.requestPrice}>₹{rental.totalPrice}</Text>
                                        </View>
                                        <View style={styles.requestActions}>
                                            <TouchableOpacity
                                                style={styles.approveBtn}
                                                onPress={() => handleApproveRental(rental.id)}
                                                disabled={approvingId === rental.id}
                                                activeOpacity={0.8}
                                            >
                                                {approvingId === rental.id ? (
                                                    <ActivityIndicator size="small" color="#fff" />
                                                ) : (
                                                    <>
                                                        <Check size={16} color="#fff" strokeWidth={3} />
                                                        <Text style={styles.approveBtnText}>Approve</Text>
                                                    </>
                                                )}
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={styles.rejectBtn}
                                                onPress={() => handleRejectRental(rental.id)}
                                                disabled={rejectingId === rental.id}
                                                activeOpacity={0.8}
                                            >
                                                {rejectingId === rental.id ? (
                                                    <ActivityIndicator size="small" color="#ef4444" />
                                                ) : (
                                                    <>
                                                        <X size={16} color="#ef4444" strokeWidth={3} />
                                                        <Text style={styles.rejectBtnText}>Reject</Text>
                                                    </>
                                                )}
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* Confirmed/Active Lending */}
                        {confirmedRequests.length > 0 && (
                            <View style={styles.requestSection}>
                                <Text style={styles.requestSectionTitle}>APPROVED BOOKINGS</Text>
                                {confirmedRequests.map((rental) => (
                                    <View key={rental.id} style={styles.requestCard}>
                                        <Image
                                            source={{ uri: rental.listing?.images?.[0]?.url || 'https://via.placeholder.com/100' }}
                                            style={styles.requestImage}
                                        />
                                        <View style={styles.requestContent}>
                                            <Text style={styles.requestItemTitle} numberOfLines={1}>{rental.listing?.title}</Text>
                                            <Text style={styles.requestRenter}>
                                                Renter: {rental.renter?.firstName} {rental.renter?.lastName}
                                            </Text>
                                            <View style={[styles.confirmedBadge]}>
                                                <Check size={12} color="#22c55e" strokeWidth={3} />
                                                <Text style={styles.confirmedBadgeText}>{rental.status}</Text>
                                            </View>
                                        </View>
                                        <Text style={styles.requestPrice}>₹{rental.totalPrice}</Text>
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* My own bookings as lister */}
                        <View style={styles.gridContainer}>
                            {myBookings.length > 0 ? myBookings.map((rental) => (
                                <TouchableOpacity key={rental.id} style={styles.itemCard}>
                                    <Image
                                        source={{ uri: rental.listing?.images?.[0]?.url || 'https://via.placeholder.com/200' }}
                                        style={styles.itemImage} resizeMode="cover"
                                    />
                                    <View style={styles.itemOverlay} />
                                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(rental.status) + 'E6' }]}>
                                        <Text style={styles.statusText}>{rental.status}</Text>
                                    </View>
                                    <View style={styles.itemInfo}>
                                        <Text style={styles.itemTitle} numberOfLines={1}>{rental.listing?.title}</Text>
                                        <Text style={styles.itemPrice}>₹{rental.totalPrice}</Text>
                                    </View>
                                </TouchableOpacity>
                            )) : pendingRequests.length === 0 && confirmedRequests.length === 0 ? (
                                <View style={styles.emptyTab}>
                                    <Text style={styles.emptyText}>No bookings yet</Text>
                                </View>
                            ) : null}
                        </View>
                    </View>
                );
            case 'Saved':
                return (
                    <View style={styles.gridContainer}>
                        {savedItems.length > 0 ? savedItems.map((fav: any) => (
                            <TouchableOpacity key={fav.id} style={styles.itemCard}>
                                <Image
                                    source={{ uri: fav.listing?.images?.[0]?.url || fav.images?.[0]?.url || 'https://via.placeholder.com/200' }}
                                    style={styles.itemImage} resizeMode="cover"
                                />
                                <View style={styles.itemOverlay} />
                                <View style={styles.itemInfo}>
                                    <Text style={styles.itemTitle} numberOfLines={1}>{fav.listing?.title || fav.title}</Text>
                                    <Text style={styles.itemPrice}>${fav.listing?.pricePerDay || fav.pricePerDay}/day</Text>
                                </View>
                            </TouchableOpacity>
                        )) : (
                            <View style={styles.emptyTab}>
                                <Text style={styles.emptyText}>No saved items</Text>
                            </View>
                        )}
                    </View>
                );
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.headerIcon} onPress={() => setCurrentScreen('UserProfile')}>
                    <ChevronLeft color="#fff" size={24} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Dashboard</Text>
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                    <TouchableOpacity style={styles.bellBtn}>
                        <Bell color="#fff" size={22} />
                        {unreadCount > 0 && (
                            <View style={styles.bellBadge}>
                                <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.settingsBtn} onPress={handleLogout}>
                        <LogOut color="#ef4444" size={24} />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
            >
                {/* Profile Section */}
                <View style={styles.profileSection}>
                    <View style={styles.avatarWrapper}>
                        <TouchableOpacity onPress={handleUpdateAvatar} disabled={isUploading}>
                            <Image
                                source={{ uri: user?.avatar || 'https://via.placeholder.com/128' }}
                                style={styles.profileAvatar}
                            />
                            <View style={styles.cameraBtn}>
                                {isUploading ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <Camera color="#fff" size={14} />
                                )}
                            </View>
                        </TouchableOpacity>
                        {user?.isVerified && (
                            <View style={styles.verifiedBadge}>
                                <Text style={styles.verifiedIcon}>✓</Text>
                            </View>
                        )}
                    </View>

                    <Text style={styles.profileName}>{userName}</Text>
                    <Text style={styles.profileHandle}>{userHandle} • {userLocation}</Text>

                    <View style={styles.ratingContainer}>
                        <Star color="#f59e0b" size={14} fill="#f59e0b" />
                        <Text style={styles.ratingText}>
                            {user?.averageRating?.toFixed(1) || '0.0'} <Text style={styles.ratingCount}>({user?.totalRatings || 0} reviews)</Text>
                        </Text>
                    </View>

                    <View style={styles.profileActions}>
                        <TouchableOpacity style={styles.editProfileBtn} onPress={openEditModal}>
                            <Edit3 color="#fff" size={16} />
                            <Text style={styles.editProfileText}>Edit Profile</Text>
                        </TouchableOpacity>
                        {/* <TouchableOpacity style={styles.shareBtn}>
                            <Share2 color="#fff" size={20} />
                        </TouchableOpacity> */}
                    </View>
                </View>

                {/* Stats Section */}
                <View style={styles.statsSection}>
                    <View style={styles.statCard}>
                        <View style={styles.statHeader}>
                            <Text style={styles.statLabel}>LISTINGS</Text>
                            <TrendingUp color={COLORS.primary} size={18} />
                        </View>
                        <Text style={styles.statValue}>{myListings.length}</Text>
                        <Text style={styles.statSubtext}>Active listings</Text>
                    </View>

                    <View style={styles.statCard}>
                        <View style={styles.statHeader}>
                            <Text style={styles.statLabel}>BOOKINGS</Text>
                            <ShoppingBag color={COLORS.primary} size={18} />
                        </View>
                        <Text style={styles.statValue}>{myBookings.length}</Text>
                        <Text style={styles.statSubtext}>Total bookings</Text>
                    </View>
                </View>

                {/* Notifications Section */}
                {notifications.length > 0 && (
                    <View style={styles.notifSection}>
                        <View style={styles.notifHeader}>
                            <Text style={styles.notifTitle}>Notifications</Text>
                            {unreadCount > 0 && (
                                <TouchableOpacity onPress={async () => {
                                    await notificationService.markAllAsRead();
                                    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
                                    setUnreadCount(0);
                                }}>
                                    <Text style={styles.markAllText}>Mark all read</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                        {notifications.slice(0, 5).map((notif) => (
                            <TouchableOpacity
                                key={notif.id}
                                style={[styles.notifCard, !notif.isRead && styles.notifCardUnread]}
                                onPress={async () => {
                                    if (!notif.isRead) {
                                        await notificationService.markAsRead(notif.id);
                                        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
                                        setUnreadCount(prev => Math.max(0, prev - 1));
                                    }
                                }}
                            >
                                <View style={[styles.notifIcon, notif.type === 'RENTAL_REQUEST' ? styles.notifIconRental : styles.notifIconDefault]}>
                                    <ShoppingBag color="#fff" size={16} />
                                </View>
                                <View style={styles.notifContent}>
                                    <Text style={styles.notifCardTitle}>{notif.title}</Text>
                                    <Text style={styles.notifBody} numberOfLines={2}>{notif.body}</Text>
                                    <Text style={styles.notifTime}>
                                        {new Date(notif.createdAt).toLocaleDateString()} • {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </Text>
                                </View>
                                {!notif.isRead && <View style={styles.notifDot} />}
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {/* Tabs */}
                <View style={styles.tabsContainer}>
                    {(['Wardrobe', 'Bookings', 'Saved'] as const).map((tab) => (
                        <TouchableOpacity
                            key={tab}
                            style={[styles.tab, activeTab === tab && styles.tabActive]}
                            onPress={() => setActiveTab(tab)}
                        >
                            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
                            {activeTab === tab && <View style={styles.tabIndicator} />}
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Tab Content */}
                {renderTabContent()}

                {/* Danger Zone */}
                <View style={styles.dangerZone}>
                    <Text style={styles.dangerZoneTitle}>DANGER ZONE</Text>
                    <TouchableOpacity style={styles.deleteAccountBtn} onPress={handleDeleteAccount}>
                        <Trash2 color="#ef4444" size={18} />
                        <Text style={styles.deleteAccountText}>Delete Account</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            {/* Edit Profile Modal */}
            <Modal visible={showEditModal} animationType="slide" transparent>
                <View style={styles.modalOverlay}>
                    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalKAV}>
                        <View style={styles.modalContainer}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>Edit Profile</Text>
                                <TouchableOpacity onPress={() => setShowEditModal(false)} style={styles.modalCloseBtn}>
                                    <X color="#fff" size={22} />
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                                <View style={styles.modalFieldGroup}>
                                    <View style={styles.modalLabelRow}>
                                        <UserIcon color={COLORS.primary} size={14} />
                                        <Text style={styles.modalLabel}>First Name</Text>
                                    </View>
                                    <TextInput style={styles.modalInput} value={editFirstName} onChangeText={setEditFirstName} placeholderTextColor="#5d8396" placeholder="First Name" />
                                </View>
                                <View style={styles.modalFieldGroup}>
                                    <View style={styles.modalLabelRow}>
                                        <UserIcon color={COLORS.primary} size={14} />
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
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.backgroundDark },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 12,
        paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 12 : 12, paddingBottom: 16,
    },
    headerIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
    settingsBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
    scrollContent: { paddingBottom: 100 },
    profileSection: { alignItems: 'center', paddingHorizontal: 24, paddingVertical: 24 },
    avatarWrapper: { position: 'relative', marginBottom: 16 },
    profileAvatar: { width: 128, height: 128, borderRadius: 64, borderWidth: 4, borderColor: 'rgba(43, 173, 238, 0.2)' },
    cameraBtn: {
        position: 'absolute', bottom: 4, right: 4,
        backgroundColor: COLORS.primary, width: 36, height: 36, borderRadius: 18,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 3, borderColor: COLORS.backgroundDark
    },
    verifiedBadge: { position: 'absolute', top: 4, right: 4, width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.backgroundDark },
    verifiedIcon: { color: '#fff', fontSize: 14, fontWeight: '700' },
    profileName: { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: 4 },
    profileHandle: { fontSize: 14, color: '#92b7c9', marginBottom: 8 },
    ratingContainer: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 16 },
    ratingText: { fontSize: 14, fontWeight: '700', color: '#92b7c9' },
    ratingCount: { fontWeight: '400' },
    profileActions: { flexDirection: 'row', gap: 12, width: '100%', maxWidth: 320 },
    editProfileBtn: { flex: 1, height: 44, backgroundColor: COLORS.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
    editProfileText: { fontSize: 14, fontWeight: '700', color: '#fff' },
    shareBtn: { width: 44, height: 44, backgroundColor: '#233c48', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    statsSection: { flexDirection: 'row', paddingHorizontal: 16, gap: 16 },
    statCard: { flex: 1, backgroundColor: 'transparent', borderWidth: 1, borderColor: '#325567', borderRadius: 12, padding: 20 },
    statHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    statLabel: { fontSize: 10, fontWeight: '600', color: '#92b7c9', letterSpacing: 1 },
    statValue: { fontSize: 24, fontWeight: '700', color: '#fff', marginBottom: 4 },
    statTrend: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    statTrendText: { fontSize: 10, fontWeight: '700', color: '#22c55e' },
    statSubtext: { fontSize: 10, color: '#94a3b8' },
    tabsContainer: { flexDirection: 'row', marginTop: 16, borderBottomWidth: 1, borderBottomColor: '#325567' },
    tab: { flex: 1, alignItems: 'center', paddingVertical: 16, position: 'relative' },
    tabActive: {},
    tabText: { fontSize: 14, fontWeight: '700', color: '#92b7c9' },
    tabTextActive: { color: COLORS.primary },
    tabIndicator: { position: 'absolute', bottom: -1, left: 0, right: 0, height: 3, backgroundColor: COLORS.primary },
    gridContainer: { flexDirection: 'row', flexWrap: 'wrap', padding: 16, gap: 16 },
    addItemCard: { width: CARD_WIDTH, aspectRatio: 1, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: '#325567', backgroundColor: 'rgba(30, 41, 59, 0.5)', alignItems: 'center', justifyContent: 'center', gap: 8 },
    addItemText: { fontSize: 12, fontWeight: '700', color: '#92b7c9' },
    itemCard: { width: CARD_WIDTH, aspectRatio: 1, borderRadius: 12, overflow: 'hidden', position: 'relative' },
    itemImage: { width: '100%', height: '100%' },
    itemOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
    statusBadge: { position: 'absolute', top: 8, right: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
    statusText: { fontSize: 10, fontWeight: '700', color: '#fff', letterSpacing: 0.5 },
    itemInfo: { position: 'absolute', bottom: 12, left: 12, right: 12 },
    itemTitle: { fontSize: 14, fontWeight: '700', color: '#fff' },
    itemPrice: { fontSize: 10, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
    emptyTab: { width: '100%', alignItems: 'center', paddingTop: 40 },
    emptyText: { color: '#94a3b8', fontSize: 16 },
    // Notification styles
    bellBtn: { position: 'relative', width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    bellBadge: { position: 'absolute', top: 2, right: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#ef4444', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: COLORS.backgroundDark },
    bellBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
    notifSection: { marginHorizontal: 16, marginTop: 16 },
    notifHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    notifTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
    markAllText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
    notifCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, backgroundColor: 'rgba(30, 41, 59, 0.4)', marginBottom: 8, borderWidth: 1, borderColor: '#1e293b' },
    notifCardUnread: { backgroundColor: 'rgba(43, 173, 238, 0.08)', borderColor: 'rgba(43, 173, 238, 0.2)' },
    notifIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    notifIconRental: { backgroundColor: COLORS.primary },
    notifIconDefault: { backgroundColor: '#64748b' },
    notifContent: { flex: 1 },
    notifCardTitle: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 2 },
    notifBody: { fontSize: 13, color: '#92b7c9', marginBottom: 4 },
    notifTime: { fontSize: 11, color: '#64748b' },
    notifDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
    // Edit Profile Modal Styles
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
    modalKAV: { flex: 1, justifyContent: 'flex-end' },
    modalContainer: { backgroundColor: '#101c22', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, paddingTop: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24, maxHeight: '85%' },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
    modalTitle: { fontSize: 22, fontWeight: '800', color: '#fff' },
    modalCloseBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
    modalScroll: { flexGrow: 0 },
    modalFieldGroup: { marginBottom: 16 },
    modalLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
    modalLabel: { fontSize: 13, fontWeight: '700', color: '#92b7c9' },
    modalInput: { backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: '#325567', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, color: '#fff', fontSize: 15, fontWeight: '500' },
    modalTextarea: { minHeight: 80, paddingTop: 14 },
    modalSaveBtn: { backgroundColor: COLORS.primary, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 8, shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10 },
    modalSaveBtnText: { fontSize: 16, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
    // Danger Zone
    dangerZone: { marginHorizontal: 16, marginTop: 32, marginBottom: 16, padding: 20, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.2)', backgroundColor: 'rgba(239, 68, 68, 0.05)' },
    dangerZoneTitle: { fontSize: 11, fontWeight: '900', color: '#ef4444', letterSpacing: 2, marginBottom: 16 },
    deleteAccountBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, backgroundColor: 'rgba(239, 68, 68, 0.1)', borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.2)' },
    deleteAccountText: { fontSize: 15, fontWeight: '700', color: '#ef4444' },
    // Request Cards
    requestSection: { paddingHorizontal: 16, paddingTop: 20 },
    requestSectionTitle: { fontSize: 12, fontWeight: '900', color: COLORS.primary, letterSpacing: 2, marginBottom: 16 },
    requestCard: {
        flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1.2, borderColor: 'rgba(255,255,255,0.08)',
        marginBottom: 14, gap: 14,
    },
    requestImage: { width: 70, height: 70, borderRadius: 14 },
    requestContent: { flex: 1 },
    requestItemTitle: { fontSize: 15, fontWeight: '800', color: '#fff', marginBottom: 4 },
    requestRenter: { fontSize: 13, fontWeight: '600', color: '#92b7c9', marginBottom: 4 },
    requestDate: { fontSize: 12, fontWeight: '600', color: COLORS.slate400, marginBottom: 4 },
    requestPrice: { fontSize: 16, fontWeight: '900', color: COLORS.primary },
    requestActions: { gap: 8, alignItems: 'center' },
    approveBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#22c55e',
        paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14,
        shadowColor: '#22c55e', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
    },
    approveBtnText: { fontSize: 13, fontWeight: '800', color: '#fff' },
    rejectBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(239, 68, 68, 0.1)',
        paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(239, 68, 68, 0.3)',
    },
    rejectBtnText: { fontSize: 13, fontWeight: '800', color: '#ef4444' },
    confirmedBadge: {
        flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(34, 197, 94, 0.1)',
        paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, alignSelf: 'flex-start',
    },
    confirmedBadgeText: { fontSize: 11, fontWeight: '800', color: '#22c55e', letterSpacing: 0.5 },
});
