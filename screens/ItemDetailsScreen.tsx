import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet, Dimensions, Alert, ActivityIndicator, TextInput, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { ChevronLeft, Share2, Heart, Star, Calendar, ArrowRight, ShieldCheck, MessageSquare, ChevronRight } from 'lucide-react-native';
import { COLORS, MOCK_ITEMS } from '../constants';
import { NavigationProps, Conversation } from '../types';
import { useAuth } from '../context/AuthContext';
import { reviewService, Review } from '../services/reviewService';
import { rentalService } from '../services/rentalService';
import { userService } from '../services/userService';
import { messageService } from '../services/messageService';

const { width } = Dimensions.get('window');

export default function ItemDetailsScreen({ setCurrentScreen, selectedItem, setViewingProfileId, userRole, setSelectedConversation, goBack }: NavigationProps) {
  const item = selectedItem || MOCK_ITEMS[3];
  const { user } = useAuth();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isRenting, setIsRenting] = useState(false);
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [rentType, setRentType] = useState<'daily' | 'hourly'>('daily');

  // Date picker state
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const defaultReturn = new Date(tomorrow);
  defaultReturn.setDate(defaultReturn.getDate() + 3);
  const [pickupDate, setPickupDate] = useState(tomorrow);
  const [returnDate, setReturnDate] = useState(defaultReturn);
  const [showPickupPicker, setShowPickupPicker] = useState(false);
  const [showReturnPicker, setShowReturnPicker] = useState(false);

  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const images = item.images || [item.image];

  useEffect(() => {
    loadReviews();
  }, [item.id]);

  const loadReviews = async () => {
    try {
      const data = await reviewService.getListingReviews(item.id);
      setReviews(data.reviews || []);
    } catch (error) {
      console.error('Error loading reviews:', error);
    }
  };

  const handleFavorite = async () => {
    setIsFavorite(!isFavorite);
    try {
      if (isFavorite) {
        await userService.removeFavorite(item.id);
      } else {
        await userService.addFavorite(item.id);
      }
    } catch (error) {
      setIsFavorite(isFavorite); // Revert on error
    }
  };

  const handleRentNow = async () => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to rent items');
      return;
    }

    setIsRenting(true);
    try {
      await rentalService.createRental({
        listingId: item.id,
        startDate: pickupDate.toISOString(),
        endDate: returnDate.toISOString(),
        message: `I'd like to rent "${item.title}"`,
      });

      // Send auto-message to lister with dates and product image
      const formatDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: rentType === 'hourly' ? '2-digit' : undefined, minute: rentType === 'hourly' ? '2-digit' : undefined });
      
      const durationHours = Math.max(1, Math.ceil((returnDate.getTime() - pickupDate.getTime()) / (1000 * 60 * 60)));
      const durationDays = Math.max(1, Math.ceil(durationHours / 24));
      
      const durationText = rentType === 'hourly' ? `${durationHours} hour${durationHours > 1 ? 's' : ''}` : `${durationDays} day${durationDays > 1 ? 's' : ''}`;

      const rentalMessages = [
        `Hi! I just submitted a rental request for "${item.title}" 🎉\n📅 Pick-up: ${formatDate(pickupDate)}\n📅 Return: ${formatDate(returnDate)}\n⏱ Duration: ${durationText}\nLooking forward to hearing from you!`,
        `Hey! I'd love to rent "${item.title}"\n📅 Dates: ${formatDate(pickupDate)} → ${formatDate(returnDate)} (${durationText})\nLet me know if it's available! 😊`,
        `Hello! Rental request sent for "${item.title}"\n📅 Pick-up: ${formatDate(pickupDate)}\n📅 Return: ${formatDate(returnDate)}\nPlease confirm availability!`,
      ];
      const randomMsg = rentalMessages[Math.floor(Math.random() * rentalMessages.length)];

      try {
        const convResult = await messageService.createConversation({
          recipientId: item.owner.id,
        });
        if (convResult.conversation?.id) {
          await messageService.sendMessage(convResult.conversation.id, randomMsg, {
            type: 'RENTAL_REQUEST',
            attachmentUrl: images[0] || undefined,
          });
        }
      } catch (msgError) {
        console.error('Failed to send rental message:', msgError);
        // Don't fail the rental if messaging fails
      }

      Alert.alert('Success!', 'Your rental request has been sent to the owner.');
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to create rental request');
    } finally {
      setIsRenting(false);
    }
  };

  const handleChat = async () => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to message the owner');
      return;
    }

    setIsStartingChat(true);
    try {
      const result = await messageService.createConversation({
        recipientId: item.owner.id,
      });

      if (setSelectedConversation && result.conversation) {
        const mapped: Conversation = {
          id: result.conversation.id,
          user: {
            id: item.owner.id,
            name: item.owner.name,
            avatar: item.owner.avatar || 'https://via.placeholder.com/40',
          },
          lastMessage: '',
          timestamp: '',
          unread: false,
          online: false,
          item: {
            id: item.id,
            title: item.title,
            image: images[0] || 'https://via.placeholder.com/48',
          },
        };
        setSelectedConversation(mapped);
        setCurrentScreen('Chat');
      }
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to start conversation');
    } finally {
      setIsStartingChat(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Absolute Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.circleBtn} onPress={() => goBack ? goBack() : setCurrentScreen('Discovery')}>
          <ChevronLeft color="#fff" size={24} />
        </TouchableOpacity>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.circleBtn} onPress={handleFavorite}>
            <Heart color="#fff" size={20} fill={isFavorite ? '#f43f5e' : 'transparent'} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.circleBtn}><Share2 color="#fff" size={20} /></TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: userRole === 'buyer' ? 120 : 20 }}>
        {/* Hero Image */}
        <View style={styles.heroContainer}>
          <Image source={{ uri: images[activeImageIndex] }} style={styles.heroImage} resizeMode="cover" />
          {images.length > 1 && (
            <>
              {activeImageIndex > 0 && (
                <TouchableOpacity 
                  style={styles.sliderArrowLeft} 
                  onPress={() => setActiveImageIndex(prev => prev - 1)}
                >
                  <ChevronLeft color="#fff" size={24} />
                </TouchableOpacity>
              )}
              {activeImageIndex < images.length - 1 && (
                <TouchableOpacity 
                  style={styles.sliderArrowRight} 
                  onPress={() => setActiveImageIndex(prev => prev + 1)}
                >
                  <ChevronRight color="#fff" size={24} />
                </TouchableOpacity>
              )}
              <View style={styles.dots}>
                {images.map((_: string, i: number) => (
                  <TouchableOpacity key={i} onPress={() => setActiveImageIndex(i)}>
                    <View style={[styles.dot, i === activeImageIndex && styles.dotActive]} />
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
          <View style={styles.overlay} />
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{item.title}</Text>
            <View style={styles.ratingBox}>
              <Star fill={COLORS.primary} color={COLORS.primary} size={16} />
              <Text style={styles.ratingText}>{item.rating}</Text>
            </View>
          </View>
          <Text style={styles.price}>
            ₹{item.price} <Text style={styles.priceUnit}>{item.priceUnit}</Text>
          </Text>
          {item.securityDeposit != null && item.securityDeposit > 0 && (
            <Text style={styles.securityDeposit}>Security Deposit: ₹{item.securityDeposit}</Text>
          )}

          {/* Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
            {[item.category || 'Rental', 'Available'].map((t) => (
              <View key={t} style={styles.tag}>
                <Text style={styles.tagText}>{t}</Text>
              </View>
            ))}
          </ScrollView>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About this item</Text>
            <Text style={styles.description}>
              {item.description || 'High quality item available for rent. Contact the owner for more details.'}
            </Text>
          </View>

          {/* Owner Card */}
          <View style={styles.ownerCard}>
            <View style={styles.ownerInfo}>
              <Image source={{ uri: item.owner.avatar || 'https://via.placeholder.com/44' }} style={styles.ownerAvatar} />
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={styles.ownerName}>{item.owner.name}</Text>
                  <ShieldCheck size={16} color={COLORS.primary} fill={COLORS.primary} />
                </View>
                <Text style={styles.ownerStats}>
                  {item.owner.verified ? 'Verified' : 'Owner'} • {reviews.length} Reviews
                </Text>
              </View>
            </View>
            {userRole === 'buyer' && (
              <TouchableOpacity onPress={() => {
                setViewingProfileId(item.owner.id);
                setCurrentScreen('UserProfile');
              }}>
                <Text style={styles.viewProfile}>View Profile</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Dates */}
          {userRole === 'buyer' && (
            <View style={styles.section}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.sectionTitle}>Rental Duration</Text>
              {item.pricePerHour && (
                <View style={{ flexDirection: 'row', backgroundColor: '#1e293b', borderRadius: 8, padding: 4 }}>
                  <TouchableOpacity
                    style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, backgroundColor: rentType === 'daily' ? COLORS.primary : 'transparent' }}
                    onPress={() => setRentType('daily')}
                  >
                    <Text style={{ color: rentType === 'daily' ? '#fff' : COLORS.slate400, fontSize: 12, fontWeight: '600' }}>Daily</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, backgroundColor: rentType === 'hourly' ? COLORS.primary : 'transparent' }}
                    onPress={() => setRentType('hourly')}
                  >
                    <Text style={{ color: rentType === 'hourly' ? '#fff' : COLORS.slate400, fontSize: 12, fontWeight: '600' }}>Hourly</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
            <View style={styles.dateRow}>
              <TouchableOpacity style={styles.dateBox} onPress={() => setShowPickupPicker(true)}>
                <Text style={styles.dateLabel}>PICK-UP</Text>
                <View style={styles.dateValRow}>
                  <Text style={styles.dateVal}>{pickupDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: rentType === 'hourly' ? '2-digit' : undefined, minute: rentType === 'hourly' ? '2-digit' : undefined })}</Text>
                  <Calendar size={16} color={COLORS.primary} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.dateBox} onPress={() => setShowReturnPicker(true)}>
                <Text style={styles.dateLabel}>RETURN</Text>
                <View style={styles.dateValRow}>
                  <Text style={styles.dateVal}>{returnDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: rentType === 'hourly' ? '2-digit' : undefined, minute: rentType === 'hourly' ? '2-digit' : undefined })}</Text>
                  <Calendar size={16} color={COLORS.primary} />
                </View>
              </TouchableOpacity>
              </View>

            {showPickupPicker && (
              <DateTimePicker
                value={pickupDate}
                mode={rentType === 'hourly' ? 'datetime' : 'date'}
                display="default"
                minimumDate={new Date()}
                  onChange={(event, selectedDate) => {
                    setShowPickupPicker(Platform.OS === 'ios');
                    if (selectedDate) {
                      setPickupDate(selectedDate);
                      // Ensure return date is always after pickup date
                      if (selectedDate >= returnDate) {
                        const newReturn = new Date(selectedDate);
                        newReturn.setDate(newReturn.getDate() + 1);
                        setReturnDate(newReturn);
                      }
                    }
                  }}
                />
              )}

            {showReturnPicker && (
              <DateTimePicker
                value={returnDate}
                mode={rentType === 'hourly' ? 'datetime' : 'date'}
                display="default"
                minimumDate={pickupDate}
                  onChange={(event, selectedDate) => {
                    setShowReturnPicker(Platform.OS === 'ios');
                    if (selectedDate) setReturnDate(selectedDate);
                  }}
                />
              )}

            <Text style={{ color: COLORS.primary, fontSize: 13, fontWeight: '600', marginTop: 4 }}>
              {rentType === 'hourly' ? (
                `${Math.max(1, Math.ceil((returnDate.getTime() - pickupDate.getTime()) / (1000 * 60 * 60)))} hour(s) • ₹${(item.pricePerHour || item.price) * Math.max(1, Math.ceil((returnDate.getTime() - pickupDate.getTime()) / (1000 * 60 * 60)))} total`
              ) : (
                `${Math.max(1, Math.ceil((returnDate.getTime() - pickupDate.getTime()) / (1000 * 60 * 60 * 24)))} day(s) • ₹${item.price * Math.max(1, Math.ceil((returnDate.getTime() - pickupDate.getTime()) / (1000 * 60 * 60 * 24)))} total`
              )}
            </Text>
          </View>
          )}

          {/* Reviews Section */}
          <View style={styles.section}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={styles.sectionTitle}>Reviews ({reviews.length})</Text>
              {reviews.length > 0 && <Text style={styles.viewProfile}>See All</Text>}
            </View>
            {reviews.length > 0 ? (
              reviews.slice(0, 2).map(review => (
                <View key={review.id} style={styles.reviewCard}>
                  <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                    <Image
                      source={{ uri: review.reviewer.avatar || 'https://via.placeholder.com/32' }}
                      style={{ width: 32, height: 32, borderRadius: 16 }}
                    />
                    <View>
                      <Text style={{ fontWeight: '700', color: '#fff' }}>
                        {review.reviewer.firstName} {review.reviewer.lastName}
                      </Text>
                      <View style={{ flexDirection: 'row' }}>
                        {[1, 2, 3, 4, 5].map(i => (
                          <Star key={i} size={10} fill={i <= review.rating ? '#eab308' : 'transparent'} color="#eab308" />
                        ))}
                      </View>
                    </View>
                  </View>
                  {review.comment && (
                    <Text style={{ color: COLORS.slate400, fontSize: 13, fontStyle: 'italic', marginTop: 8 }}>
                      "{review.comment}"
                    </Text>
                  )}
                </View>
              ))
            ) : (
              <Text style={{ color: COLORS.slate400, fontSize: 13, marginTop: 4 }}>No reviews yet</Text>
            )}

            {/* Write Review */}
            {userRole === 'buyer' && (
              <View style={{ marginTop: 12 }}>
                {!showReviewForm ? (
                  <TouchableOpacity
                    style={{ backgroundColor: COLORS.primary, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 10, alignSelf: 'flex-start' }}
                    onPress={() => setShowReviewForm(true)}
                  >
                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>Write a Review</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ backgroundColor: '#1e293b', padding: 14, borderRadius: 12, gap: 10 }}>
                    <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Rate this item</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {[1, 2, 3, 4, 5].map(i => (
                        <TouchableOpacity key={i} onPress={() => setReviewRating(i)}>
                          <Star size={28} fill={i <= reviewRating ? '#eab308' : 'transparent'} color="#eab308" />
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TextInput
                      style={{ backgroundColor: '#0f1e2e', color: '#fff', borderRadius: 10, padding: 12, fontSize: 14, minHeight: 70, textAlignVertical: 'top', borderWidth: 1, borderColor: '#325567' }}
                      placeholder="Write your review..."
                      placeholderTextColor="#64748b"
                      multiline
                      value={reviewComment}
                      onChangeText={setReviewComment}
                    />
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity
                        style={{ flex: 1, backgroundColor: '#325567', paddingVertical: 10, borderRadius: 10, alignItems: 'center' }}
                        onPress={() => { setShowReviewForm(false); setReviewRating(0); setReviewComment(''); }}
                      >
                        <Text style={{ color: '#fff', fontWeight: '600' }}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={{ flex: 2, backgroundColor: reviewRating > 0 ? COLORS.primary : '#325567', paddingVertical: 10, borderRadius: 10, alignItems: 'center', opacity: reviewRating > 0 ? 1 : 0.5 }}
                        disabled={reviewRating === 0 || isSubmittingReview}
                        onPress={async () => {
                          if (reviewRating === 0) return;
                          setIsSubmittingReview(true);
                          try {
                            await reviewService.createListingReview({ listingId: item.id, rating: reviewRating, comment: reviewComment.trim() || undefined });
                            Alert.alert('Thank you!', 'Your review has been submitted.');
                            setShowReviewForm(false); setReviewRating(0); setReviewComment('');
                            loadReviews();
                          } catch (error: any) {
                            Alert.alert('Error', error?.response?.data?.message || 'Failed to submit review');
                          } finally {
                            setIsSubmittingReview(false);
                          }
                        }}
                      >
                        {isSubmittingReview ? (
                          <ActivityIndicator color="#fff" size="small" />
                        ) : (
                          <Text style={{ color: '#fff', fontWeight: '700' }}>Submit Review</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar - Only show for buyers */}
      {userRole === 'buyer' && (
        <View style={styles.bottomBar}>
          <View>
            <Text style={styles.bottomLabel}>Price per {rentType === 'hourly' ? 'hour' : 'day'}</Text>
            <Text style={styles.bottomPrice}>₹{rentType === 'hourly' ? (item.pricePerHour || item.price) : item.price}</Text>
            {item.securityDeposit != null && item.securityDeposit > 0 && (
              <Text style={styles.bottomDeposit}>+ ₹{item.securityDeposit} deposit</Text>
            )}
          </View>
          <View style={styles.bottomActions}>
            <TouchableOpacity style={styles.chatBtn} onPress={handleChat} disabled={isStartingChat}>
              {isStartingChat ? (
                <ActivityIndicator color={COLORS.primary} size="small" />
              ) : (
                <MessageSquare color={COLORS.primary} size={22} />
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.mainBtn} onPress={handleRentNow} disabled={isRenting}>
              {isRenting ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Text style={styles.mainBtnText}>Rent Now</Text>
                  <ArrowRight color="#fff" size={20} />
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.backgroundDark },
  header: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
    flexDirection: 'row', justifyContent: 'space-between',
    paddingTop: 50, paddingHorizontal: 20
  },
  headerRight: { flexDirection: 'row', gap: 10 },
  circleBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroContainer: { width: '100%', height: 450, position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  overlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 100, backgroundColor: 'transparent' },
  dots: {
    position: 'absolute', bottom: 30, width: '100%',
    flexDirection: 'row', justifyContent: 'center', gap: 6
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { backgroundColor: '#fff' },
  sliderArrowLeft: {
    position: 'absolute', left: 16, top: '50%', marginTop: -20,
    width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center', zIndex: 10
  },
  sliderArrowRight: {
    position: 'absolute', right: 16, top: '50%', marginTop: -20,
    width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center', zIndex: 10
  },
  content: { padding: 20, gap: 16, marginTop: -20, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: COLORS.backgroundDark },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 24, fontWeight: '700', color: '#fff', flex: 1, marginRight: 10 },
  ratingBox: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { color: COLORS.primary, fontWeight: '700', fontSize: 16 },
  price: { fontSize: 22, color: COLORS.primary, fontWeight: '700' },
  priceUnit: { fontSize: 14, color: COLORS.slate500, fontWeight: '400' },
  securityDeposit: { fontSize: 13, color: '#f59e0b', fontWeight: '600', marginTop: 2 },
  chipsScroll: { flexDirection: 'row', gap: 8 },
  tag: { backgroundColor: '#1e293b', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, marginRight: 8 },
  tagText: { color: '#e2e8f0', fontSize: 13, fontWeight: '500' },
  section: { marginTop: 10, gap: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  description: { color: COLORS.slate400, lineHeight: 22, fontSize: 14 },
  ownerCard: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: 'rgba(30, 41, 59, 0.5)', padding: 12, borderRadius: 12,
    borderWidth: 1, borderColor: '#1e293b'
  },
  ownerInfo: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  ownerAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: COLORS.primary },
  ownerName: { color: '#fff', fontWeight: '700', fontSize: 14 },
  ownerStats: { color: COLORS.slate500, fontSize: 11 },
  viewProfile: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  dateRow: { flexDirection: 'row', gap: 12 },
  dateBox: {
    flex: 1, backgroundColor: COLORS.cardDark, padding: 12, borderRadius: 8,
    borderWidth: 1, borderColor: '#1e293b'
  },
  dateLabel: { fontSize: 10, color: COLORS.slate400, fontWeight: '700', marginBottom: 6 },
  dateValRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateVal: { color: '#fff', fontWeight: '700', fontSize: 14 },
  reviewCard: { marginTop: 8, backgroundColor: '#192b33', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#325567' },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.backgroundDark, borderTopWidth: 1, borderTopColor: '#1e293b',
    padding: 16, paddingBottom: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'
  },
  bottomLabel: { color: COLORS.slate400, fontSize: 12 },
  bottomPrice: { color: '#fff', fontSize: 24, fontWeight: '700' },
  bottomDeposit: { color: '#f59e0b', fontSize: 11, fontWeight: '600' },
  bottomActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chatBtn: {
    width: 50, height: 50, borderRadius: 14, borderWidth: 2, borderColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(43, 173, 238, 0.1)',
  },
  mainBtn: {
    backgroundColor: COLORS.primary, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 24, height: 50, borderRadius: 14, gap: 8
  },
  mainBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
