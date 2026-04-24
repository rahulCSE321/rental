import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, ScrollView, Image, TouchableOpacity, TextInput, StyleSheet, Dimensions, SafeAreaView, Platform, StatusBar, ActivityIndicator, RefreshControl, Alert, NativeSyntheticEvent, NativeScrollEvent, Modal, FlatList } from 'react-native';
import { Search, Heart, Share2, Bookmark, MoreHorizontal, Play, MapPin, X, Navigation, ChevronDown } from 'lucide-react-native';
import { COLORS, MOCK_ITEMS } from '../constants';
import { NavigationProps, Item } from '../types';
import { listingService, Listing } from '../services/listingService';
import { categoryService, Category } from '../services/categoryService';
import { userService } from '../services/userService';
import { messageService } from '../services/messageService';
import { rentalService } from '../services/rentalService';
import { useAuth } from '../context/AuthContext';
import { locationService, LocationData } from '../services/locationService';

const { width } = Dimensions.get('window');

const POPULAR_CITIES = [
  'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai',
  'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow',
  'Chandigarh', 'Goa', 'Kochi', 'Indore', 'Nagpur',
];

function ImageCarousel({ images }: { images: string[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const slideIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    if (slideIndex !== activeIndex) setActiveIndex(slideIndex);
  };

  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {images.map((uri, index) => (
          <Image
            key={index}
            source={{ uri }}
            style={{ width, height: 380 }}
            resizeMode="cover"
          />
        ))}
      </ScrollView>
      {/* Dot indicators */}
      <View style={carouselStyles.dotsContainer}>
        {images.map((_, index) => (
          <View
            key={index}
            style={[
              carouselStyles.dot,
              index === activeIndex && carouselStyles.dotActive,
            ]}
          />
        ))}
      </View>
      {/* Image counter */}
      <View style={carouselStyles.counter}>
        <Text style={carouselStyles.counterText}>{activeIndex + 1}/{images.length}</Text>
      </View>
    </View>
  );
}

const carouselStyles = StyleSheet.create({
  dotsContainer: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  dotActive: {
    width: 18,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  counter: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  counterText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
});

export default function DiscoveryScreen({ setCurrentScreen, setSelectedItem, userRole }: NavigationProps) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [listings, setListings] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [useMock, setUseMock] = useState(false);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [userLocation, setUserLocation] = useState<LocationData | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadListings(activeCategory !== 'all' ? activeCategory : undefined);
  }, [activeCategory, selectedCity, userLocation]);

  const loadCategories = async () => {
    try {
      const cats = await categoryService.getCategories();
      if (cats.length > 0) {
        setCategories(cats);
      }
    } catch (error) {
      console.error('Error loading categories:', error);
    }
  };

  const loadListings = async (categoryId?: string) => {
    setIsLoading(true);
    try {
      const filters: any = { limit: 20 };
      if (categoryId && categoryId !== 'all') {
        filters.categoryId = categoryId;
      }
      if (selectedCity) {
        filters.city = selectedCity;
      }

      let result;
      // If we have lat/lon from 'Use My Location' and no specific city name filter, use nearby endpoint
      if (userLocation && !selectedCity) {
        result = await listingService.getNearbyListings(
          userLocation.latitude,
          userLocation.longitude,
          15, // 15 km radius
        );
      } else if (searchQuery.trim()) {
        result = await listingService.searchListings(searchQuery, filters);
      } else {
        result = await listingService.getListings(filters);
      }

      if (result.listings.length > 0) {
        // Deduplicate by listing ID
        const seen = new Set<string>();
        const uniqueListings = result.listings.filter((l: Listing) => {
          if (seen.has(l.id)) return false;
          seen.add(l.id);
          return true;
        });
        setListings(uniqueListings);
        setUseMock(false);
        loadLikeStatuses(uniqueListings.map((l: Listing) => l.id));
        loadSavedStatuses();
      } else if (!categoryId && !searchQuery.trim() && !selectedCity && !userLocation) {
        setUseMock(true);
      } else {
        setListings([]);
        setUseMock(false);
      }
    } catch (error) {
      console.error('Error loading listings:', error);
      setUseMock(true);
    } finally {
      setIsLoading(false);
    }
  };

  const loadLikeStatuses = async (ids: string[]) => {
    try {
      const statuses = await Promise.all(ids.map(id => listingService.getLikeStatus(id)));
      const newLiked = new Set<string>();
      const newCounts: Record<string, number> = {};
      ids.forEach((id, i) => {
        if (statuses[i].liked) newLiked.add(id);
        newCounts[id] = statuses[i].likeCount;
      });
      setLikedIds(newLiked);
      setLikeCounts(newCounts);
    } catch (error) {
      console.error('Error loading like statuses:', error);
    }
  };

  const loadSavedStatuses = async () => {
    try {
      const result = await userService.getFavorites(1, 100);
      const ids = new Set<string>(result.favorites.map((f: any) => f.id || f.listingId));
      setSavedIds(ids);
    } catch (error) {
      console.error('Error loading saved statuses:', error);
    }
  };

  const handleLike = async (listingId: string) => {
    try {
      const result = await listingService.toggleLike(listingId);
      setLikedIds(prev => {
        const next = new Set(prev);
        if (result.liked) next.add(listingId);
        else next.delete(listingId);
        return next;
      });
      setLikeCounts(prev => ({ ...prev, [listingId]: result.likeCount }));
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const handleSave = async (listingId: string) => {
    try {
      const isSaved = savedIds.has(listingId);
      if (isSaved) {
        await userService.removeFavorite(listingId);
        setSavedIds(prev => { const next = new Set(prev); next.delete(listingId); return next; });
      } else {
        await userService.addFavorite(listingId);
        setSavedIds(prev => new Set(prev).add(listingId));
      }
    } catch (error) {
      console.error('Error toggling save:', error);
    }
  };

  const handleRentNow = async (listing: Listing) => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to rent items');
      return;
    }
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() + 1);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 3);

      await rentalService.createRental({
        listingId: listing.id,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        message: `I'd like to rent "${listing.title}"`,
      });

      // Send auto-message to lister
      const rentalMessages = [
        `Hi! I just submitted a rental request for "${listing.title}". Looking forward to hearing from you! 🎉`,
        `Hey there! I'm interested in renting "${listing.title}". I've sent a rental request — let me know if you have any questions!`,
        `Hello! I'd love to rent "${listing.title}". Just placed a request. Can you confirm availability?`,
        `Hi! I just requested to rent "${listing.title}". Excited to try it out! Let me know the next steps 😊`,
        `Hey! Rental request sent for "${listing.title}". Please let me know if it's available for the dates I chose!`,
      ];
      const randomMsg = rentalMessages[Math.floor(Math.random() * rentalMessages.length)];

      try {
        const convResult = await messageService.createConversation({
          recipientId: listing.ownerId,
        });
        if (convResult.conversation?.id) {
          const productImage = listing.images?.[0]?.url;
          await messageService.sendMessage(convResult.conversation.id, randomMsg, {
            type: 'RENTAL_REQUEST',
            attachmentUrl: productImage || undefined,
          });
        }
      } catch (msgError) {
        console.error('Failed to send rental message:', msgError);
      }

      Alert.alert('Success!', 'Your rental request has been sent to the owner.');
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to create rental request');
    }
  };

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadCategories();
    await loadListings(activeCategory !== 'all' ? activeCategory : undefined);
    setIsRefreshing(false);
  }, [activeCategory]);

  const handleSearch = () => {
    loadListings(activeCategory !== 'all' ? activeCategory : undefined);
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
      securityDeposit: listing.securityDeposit || undefined,
      pricePerHour: listing.pricePerHour || undefined,
    };
    setSelectedItem(item);
    setCurrentScreen('ItemDetails');
  };

  const displayItems = useMock ? MOCK_ITEMS : [];

  const categoryChips = categories.length > 0
    ? [{ id: 'all', name: 'All' }, ...categories]
    : [
      { id: 'all', name: 'All' },
      { id: 'weddings', name: 'Weddings' },
      { id: 'sports', name: 'Sports' },
      { id: 'photography', name: 'Photography' },
      { id: 'tech', name: 'Tech' },
    ];

  const renderListingCard = (listing: Listing) => (
    <TouchableOpacity
      key={listing.id}
      style={styles.card}
      onPress={() => handleItemPress(listing)}
      activeOpacity={0.95}
    >
      {/* Owner Row - Top */}
      <View style={styles.ownerRow}>
        <Image source={{ uri: listing.owner.avatar || 'https://via.placeholder.com/40' }} style={styles.ownerAvatar} />
        <View style={styles.ownerTextWrap}>
          <Text style={styles.ownerName}>{listing.owner.firstName} {listing.owner.lastName?.charAt(0)}.</Text>
          <Text style={styles.ownerLocation}>
            {listing.city ? `${listing.city}, ${listing.state || ''}` : 'Available'}
          </Text>
        </View>
        <TouchableOpacity style={styles.moreBtn}>
          <MoreHorizontal color="#64748b" size={20} />
        </TouchableOpacity>
      </View>

      {/* Product Image Carousel */}
      <View style={styles.imageContainer}>
        {listing.images && listing.images.length > 1 ? (
          <ImageCarousel images={listing.images.map(img => img.url)} />
        ) : (
          <Image source={{ uri: listing.images?.[0]?.url || 'https://via.placeholder.com/300' }} style={styles.cardImage} resizeMode="cover" />
        )}
        {listing.status === 'ACTIVE' && (
          <View style={styles.newBadge}>
            <Text style={styles.newBadgeText}>NEW ARRIVAL</Text>
          </View>
        )}
      </View>

      {/* Action Bar */}
      <View style={styles.actionBar}>
        <View style={styles.actionBarLeft}>
          <TouchableOpacity onPress={() => handleLike(listing.id)} style={styles.likeBtn}>
            <Heart color="#f43f5e" size={22} fill={likedIds.has(listing.id) ? '#f43f5e' : 'transparent'} />
            {(likeCounts[listing.id] || 0) > 0 && (
              <Text style={styles.likeCount}>{likeCounts[listing.id]}</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity><Share2 color="#fff" size={22} /></TouchableOpacity>
        </View>
        <TouchableOpacity onPress={() => handleSave(listing.id)}>
          <Bookmark color={savedIds.has(listing.id) ? COLORS.primary : '#fff'} size={22} fill={savedIds.has(listing.id) ? COLORS.primary : 'transparent'} />
        </TouchableOpacity>
      </View>

      {/* Category & Title */}
      <View style={styles.cardDetails}>
        <Text style={styles.categoryLabel}>{(listing.category?.name || 'GENERAL').toUpperCase()}</Text>
        <Text style={styles.cardTitle} numberOfLines={1}>{listing.title}</Text>

        {/* Price Row */}
        <View style={styles.priceRow}>
          <Text style={styles.priceText}>
            <Text style={styles.priceDollar}>${listing.pricePerDay || 0}</Text>
            <Text style={styles.priceUnit}> /day</Text>
          </Text>
          {userRole === 'buyer' && (
            <TouchableOpacity style={styles.rentNowBtn} onPress={() => handleRentNow(listing)}>
              <Text style={styles.rentNowText}>Rent Now</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>


    </TouchableOpacity>
  );

  const renderMockCard = (item: Item) => (
    <TouchableOpacity
      key={item.id}
      style={styles.card}
      onPress={() => { setSelectedItem(item); setCurrentScreen('ItemDetails'); }}
      activeOpacity={0.95}
    >
      {/* Owner Row - Top */}
      <View style={styles.ownerRow}>
        <Image source={{ uri: item.owner.avatar }} style={styles.ownerAvatar} />
        <View style={styles.ownerTextWrap}>
          <Text style={styles.ownerName}>{item.owner.name}</Text>
          <Text style={styles.ownerLocation}>{item.owner.location || 'Toronto, ON'}</Text>
        </View>
        <TouchableOpacity style={styles.moreBtn}>
          <MoreHorizontal color="#64748b" size={20} />
        </TouchableOpacity>
      </View>

      {/* Product Image */}
      <View style={styles.imageContainer}>
        <Image source={{ uri: item.image }} style={styles.cardImage} resizeMode="cover" />
        <View style={styles.newBadge}>
          <Text style={styles.newBadgeText}>NEW ARRIVAL</Text>
        </View>
      </View>

      {/* Action Bar */}
      <View style={styles.actionBar}>
        <View style={styles.actionBarLeft}>
          <TouchableOpacity style={styles.likeBtn}>
            <Heart color="#f43f5e" size={22} />
          </TouchableOpacity>
          <TouchableOpacity><Share2 color="#fff" size={22} /></TouchableOpacity>
        </View>
        <TouchableOpacity><Bookmark color="#fff" size={22} /></TouchableOpacity>
      </View>

      {/* Category & Title */}
      <View style={styles.cardDetails}>
        <Text style={styles.categoryLabel}>{(item.category || 'RENTAL').toUpperCase()}</Text>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>

        {/* Price Row */}
        <View style={styles.priceRow}>
          <Text style={styles.priceText}>
            <Text style={styles.priceDollar}>${item.price}</Text>
            <Text style={styles.priceUnit}> {item.priceUnit}</Text>
          </Text>
          {userRole === 'buyer' && (
            <TouchableOpacity style={styles.rentNowBtn}>
              <Text style={styles.rentNowText}>Rent Now</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>


    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Immersive Background Header Decor */}
      <View style={styles.headerBackgroundDecor} />

      <SafeAreaView style={styles.safeContainer}>
        {/* Floating Integrated Header */}
        <View style={styles.headerWrapper}>
          <View style={styles.headerTop}>
            <Text style={styles.mainTitle}>Discovery</Text>
            <TouchableOpacity
              style={styles.locationTrigger}
              onPress={() => setShowCityPicker(true)}
              activeOpacity={0.8}
            >
              <MapPin color={COLORS.primary} size={14} />
              <Text style={styles.locationTitle} numberOfLines={1}>
                {isLoadingLocation ? '...' : selectedCity || userLocation?.city || 'Everywhere'}
              </Text>
              <Navigation color={COLORS.primary} size={12} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchBarContainer}>
            <View style={styles.glassSearch}>
              <Search color={COLORS.slate400} size={18} />
              <TextInput
                placeholder="Search rentals, gear, fashion..."
                placeholderTextColor={COLORS.slate400}
                style={styles.premiumSearchInput}
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => { setSearchQuery(''); loadListings(); }}>
                  <X color={COLORS.slate400} size={18} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        {/* Premium Category Navigation */}
        <View style={styles.categoriesWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {categoryChips.map((cat: any) => {
              if (cat.id === 'all') {
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.premiumChip,
                      { flexDirection: 'row', alignItems: 'center', gap: 6 },
                      activeCategory === cat.id && styles.premiumChipActive
                    ]}
                    onPress={() => setShowCategoryPicker(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={[
                      styles.premiumChipText,
                      activeCategory === cat.id && styles.premiumChipTextActive
                    ]}>
                      All Categories
                    </Text>
                    <ChevronDown color={activeCategory === cat.id ? '#fff' : COLORS.slate400} size={14} />
                  </TouchableOpacity>
                );
              }
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.premiumChip,
                    activeCategory === cat.id && styles.premiumChipActive
                  ]}
                  onPress={() => setActiveCategory(cat.id)}
                  activeOpacity={0.8}
                >
                  <Text style={[
                    styles.premiumChipText,
                    activeCategory === cat.id && styles.premiumChipTextActive
                  ]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Product Showcase Feed */}
        {isLoading ? (
          <View style={styles.centeredContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Curating your feed...</Text>
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.feedScroll}
            refreshControl={
              <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
            }
          >
            {listings.length > 0 ? (
              <View style={styles.listingGrid}>
                {listings.map((listing) => (
                  <TouchableOpacity
                    key={listing.id}
                    style={styles.premiumCard}
                    onPress={() => handleItemPress(listing)}
                    activeOpacity={0.9}
                  >
                    {/* Main image / Carousel */}
                    <View style={styles.cardCover}>
                      {listing.images && listing.images.length > 1 ? (
                        <ImageCarousel images={listing.images.map(img => img.url)} />
                      ) : (
                        <Image
                          source={{ uri: listing.images?.[0]?.url || 'https://via.placeholder.com/300' }}
                          style={styles.fullImage}
                          resizeMode="cover"
                        />
                      )}

                      {/* Floating Category Badge */}
                      <View style={styles.cardCategoryBadge}>
                        <Text style={styles.cardCategoryText}>
                          {(listing.category?.name || 'Item').toUpperCase()}
                        </Text>
                      </View>

                      {/* Glass Info Overlay - Bottom */}
                      <View style={styles.glassOverlay}>
                        <View style={styles.overlayContent}>
                          <View style={styles.overlayLeft}>
                            <Text style={styles.productTitle} numberOfLines={1}>{listing.title}</Text>
                            <View style={styles.ownerBrief}>
                              <Image
                                source={{ uri: listing.owner.avatar || 'https://via.placeholder.com/20' }}
                                style={styles.tinyAvatar}
                              />
                              <Text style={styles.ownerBriefText}>
                                {listing.owner.firstName} • {listing.city || 'Available'}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.overlayRight}>
                            <Text style={styles.priceMain}>₹{listing.pricePerDay || listing.pricePerHour}</Text>
                            <Text style={styles.priceDuration}>/day</Text>
                          </View>
                        </View>
                      </View>

                      {/* Like/Save Bubble */}
                      <TouchableOpacity
                        style={styles.saveBubble}
                        onPress={() => handleSave(listing.id)}
                      >
                        <Bookmark
                          color={savedIds.has(listing.id) ? COLORS.primary : '#fff'}
                          size={18}
                          fill={savedIds.has(listing.id) ? COLORS.primary : 'transparent'}
                        />
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : useMock ? (
              <View style={styles.listingGrid}>
                {displayItems.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.premiumCard}
                    onPress={() => { setSelectedItem(item); setCurrentScreen('ItemDetails'); }}
                    activeOpacity={0.9}
                  >
                    <View style={styles.cardCover}>
                      <Image source={{ uri: item.image }} style={styles.fullImage} resizeMode="cover" />
                      <View style={styles.cardCategoryBadge}>
                        <Text style={styles.cardCategoryText}>{(item.category || 'Rental').toUpperCase()}</Text>
                      </View>
                      <View style={styles.glassOverlay}>
                        <View style={styles.overlayContent}>
                          <View style={styles.overlayLeft}>
                            <Text style={styles.productTitle} numberOfLines={1}>{item.title}</Text>
                            <Text style={styles.ownerBriefText}>{item.owner.name} • Toronto</Text>
                          </View>
                          <View style={styles.overlayRight}>
                            <Text style={styles.priceMain}>${item.price}</Text>
                            <Text style={styles.priceDuration}>/day</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <Image
                  source={{ uri: 'https://cdn-icons-png.flaticon.com/512/6134/6134065.png' }}
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyText}>Nothing currently here</Text>
                <Text style={styles.emptySubtext}>Try adjusting your filters or search terms</Text>
                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={() => {
                    setSelectedCity(null);
                    setUserLocation(null);
                    setActiveCategory('all');
                    setSearchQuery('');
                  }}
                >
                  <Text style={styles.resetBtnText}>Clear All Filters</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        )}
      </SafeAreaView>

      {/* Glass City Picker Modal */}
      <Modal visible={showCityPicker} animationType="slide" transparent>
        <View style={styles.glassModalOverlay}>
          <View style={styles.premiumModalContainer}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Set your location</Text>
              <TouchableOpacity onPress={() => setShowCityPicker(false)} style={styles.modalCloseBtn}>
                <X color="#fff" size={20} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.gpsButton}
              onPress={async () => {
                setShowCityPicker(false);
                setIsLoadingLocation(true);
                try {
                  const loc = await locationService.getCurrentLocation();
                  if (loc) {
                    setUserLocation(loc);
                    setSelectedCity(null);
                  }
                } catch (error) {
                  Alert.alert('Error', 'Failed to get location');
                } finally {
                  setIsLoadingLocation(false);
                }
              }}
              activeOpacity={0.8}
            >
              <View style={styles.gpsIconWrap}>
                <Navigation color="#fff" size={20} />
              </View>
              <View style={styles.gpsTextWrap}>
                <Text style={styles.gpsMainText}>Near me</Text>
                <Text style={styles.gpsSubText}>Use your current GPS location</Text>
              </View>
            </TouchableOpacity>

            <Text style={styles.sectionLabel}>Popular Cities</Text>
            <FlatList
              data={POPULAR_CITIES}
              keyExtractor={(item) => item}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.cityCard,
                    selectedCity === item && styles.cityCardActive,
                  ]}
                  onPress={() => {
                    setSelectedCity(item);
                    setUserLocation(null);
                    setShowCityPicker(false);
                  }}
                >
                  <Text style={[
                    styles.cityCardText,
                    selectedCity === item && styles.cityCardTextActive,
                  ]}>{item}</Text>
                  {selectedCity === item && <View style={styles.activeIndicator} />}
                </TouchableOpacity>
              )}
              numColumns={2}
              columnWrapperStyle={{ gap: 10 }}
            />
          </View>
        </View>
      </Modal>

      {/* Category Picker Modal */}
      <Modal visible={showCategoryPicker} animationType="slide" transparent>
        <View style={styles.glassModalOverlay}>
          <View style={styles.premiumModalContainer}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Category</Text>
              <TouchableOpacity onPress={() => setShowCategoryPicker(false)} style={styles.modalCloseBtn}>
                <X color="#fff" size={20} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
              {categoryChips.map((cat: any) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.cityCard,
                    activeCategory === cat.id && styles.cityCardActive,
                    { height: 56, marginBottom: 12 }
                  ]}
                  onPress={() => {
                    setActiveCategory(cat.id);
                    setShowCategoryPicker(false);
                  }}
                >
                  <Text style={[
                    styles.cityCardText,
                    activeCategory === cat.id && styles.cityCardTextActive,
                    { fontSize: 16 }
                  ]}>{cat.name}</Text>
                  {activeCategory === cat.id && <View style={styles.activeIndicator} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.backgroundDark },
  safeContainer: { flex: 1 },
  headerBackgroundDecor: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 280,
    backgroundColor: 'rgba(43, 173, 238, 0.05)',
    borderBottomLeftRadius: 60, borderBottomRightRadius: 60,
  },

  /* Integrated Header */
  headerWrapper: { paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 0 : 10 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  mainTitle: { fontSize: 28, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },
  locationTrigger: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  locationTitle: { color: '#fff', fontSize: 13, fontWeight: '700', maxWidth: 100 },

  searchBarContainer: { marginBottom: 20 },
  glassSearch: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(25, 43, 51, 0.8)',
    borderRadius: 18, paddingHorizontal: 16, height: 50, gap: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10,
  },
  premiumSearchInput: { flex: 1, color: '#fff', fontSize: 15, fontWeight: '500' },

  /* Categories */
  categoriesWrapper: { marginBottom: 24 },
  categoryScroll: { paddingHorizontal: 20, gap: 12 },
  premiumChip: {
    paddingHorizontal: 20, paddingVertical: 10, borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)'
  },
  premiumChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  premiumChipText: { color: COLORS.slate400, fontSize: 14, fontWeight: '700' },
  premiumChipTextActive: { color: '#fff' },

  /* Feed & Cards */
  feedScroll: { paddingBottom: 100 },
  listingGrid: { paddingHorizontal: 20, gap: 24 },
  premiumCard: {
    borderRadius: 28, overflow: 'hidden',
    backgroundColor: '#192b33',
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20,
    elevation: 8,
  },
  cardCover: { width: '100%', height: 400, position: 'relative' },
  fullImage: { width: '100%', height: '100%' },

  cardCategoryBadge: {
    position: 'absolute', top: 16, left: 16,
    backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)'
  },
  cardCategoryText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 1 },

  glassOverlay: {
    position: 'absolute', bottom: 12, left: 12, right: 12,
    backgroundColor: 'rgba(16, 28, 34, 0.75)',
    borderRadius: 20, padding: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  overlayContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overlayLeft: { flex: 1, marginRight: 10 },
  productTitle: { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 6 },
  ownerBrief: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tinyAvatar: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  ownerBriefText: { color: COLORS.slate400, fontSize: 12, fontWeight: '500' },
  overlayRight: { alignItems: 'flex-end' },
  priceMain: { color: COLORS.primary, fontSize: 20, fontWeight: '900' },
  priceDuration: { color: COLORS.slate400, fontSize: 11, fontWeight: '500' },

  saveBubble: {
    position: 'absolute', top: 16, right: 16,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)'
  },

  /* Empty State */
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 60, paddingHorizontal: 40 },
  emptyIcon: { width: 80, height: 80, opacity: 0.5, marginBottom: 20 },
  emptyText: { color: '#fff', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  emptySubtext: { color: COLORS.slate400, fontSize: 15, textAlign: 'center', marginTop: 8, lineHeight: 22 },
  resetBtn: {
    marginTop: 24, backgroundColor: COLORS.primary,
    paddingHorizontal: 24, paddingVertical: 12, borderRadius: 15
  },
  resetBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  /* Loading */
  centeredContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 400 },
  loadingText: { color: COLORS.slate400, marginTop: 16, fontSize: 15, fontWeight: '500' },

  /* Premium Modal */
  glassModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  premiumModalContainer: {
    backgroundColor: '#192b33', borderTopLeftRadius: 35, borderTopRightRadius: 35,
    padding: 24, minHeight: '60%',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)'
  },
  modalHandle: {
    width: 40, height: 5, backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3, alignSelf: 'center', marginBottom: 20
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#fff' },
  modalCloseBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center'
  },
  gpsButton: {
    flexDirection: 'row', alignItems: 'center', padding: 16,
    backgroundColor: 'rgba(43, 173, 238, 0.15)', borderRadius: 20, gap: 15, marginBottom: 30,
    borderWidth: 1, borderColor: 'rgba(43, 173, 238, 0.3)'
  },
  gpsIconWrap: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
  },
  gpsMainText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  gpsSubText: { color: 'rgba(43, 173, 238, 0.8)', fontSize: 12, fontWeight: '500' },
  sectionLabel: { color: COLORS.slate400, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 },
  cityCard: {
    flex: 1, height: 50, backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 10,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', position: 'relative'
  },
  cityCardActive: { backgroundColor: 'rgba(43, 173, 238, 0.1)', borderColor: COLORS.primary },
  cityCardText: { color: COLORS.slate400, fontSize: 14, fontWeight: '700' },
  cityCardTextActive: { color: '#fff' },
  activeIndicator: { position: 'absolute', top: 8, right: 8, width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary },

  /* Legacy card styles (renderListingCard / renderMockCard) */
  card: {
    backgroundColor: '#192b33', borderRadius: 24, marginBottom: 20, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
  },
  ownerRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  ownerAvatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  ownerTextWrap: { flex: 1 },
  ownerName: { color: '#fff', fontSize: 14, fontWeight: '700' },
  ownerLocation: { color: COLORS.slate400, fontSize: 12, fontWeight: '500' },
  moreBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  imageContainer: { width: '100%', height: 380, position: 'relative' },
  cardImage: { width: '100%', height: '100%' },
  newBadge: {
    position: 'absolute', top: 12, left: 12,
    backgroundColor: 'rgba(43, 173, 238, 0.9)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
  },
  newBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  actionBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10 },
  actionBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  likeCount: { color: '#fff', fontSize: 13, fontWeight: '600' },
  cardDetails: { paddingHorizontal: 14, paddingBottom: 16 },
  categoryLabel: { color: COLORS.primary, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 4 },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 8 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  priceText: { fontSize: 16, color: '#fff' },
  priceDollar: { fontWeight: '900', color: COLORS.primary, fontSize: 20 },
  priceUnit: { fontWeight: '500', color: COLORS.slate400, fontSize: 13 },
  rentNowBtn: {
    backgroundColor: COLORS.primary, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12,
  },
  rentNowText: { color: '#fff', fontWeight: '800', fontSize: 14 },

  /* GPS Modal */
  gpsTextWrap: { flex: 1 },
});
