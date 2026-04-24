import React, { useState, useEffect } from 'react';
import {
   View, Text, ScrollView, TouchableOpacity, TextInput, Image,
   StyleSheet, Dimensions, SafeAreaView, Platform, StatusBar,
   ActivityIndicator, Alert, Switch, KeyboardAvoidingView,
} from 'react-native';
import { ChevronLeft, Camera, X, Plus, MapPin, IndianRupee, Check } from 'lucide-react-native';
import { COLORS } from '../constants';
import { NavigationProps } from '../types';
import { categoryService, Category } from '../services/categoryService';
import { uploadService } from '../services/uploadService';
import { listingService, CreateListingData } from '../services/listingService';

const { width } = Dimensions.get('window');

export default function CreateListingScreen({ setCurrentScreen }: NavigationProps) {
   // Form state
   const [title, setTitle] = useState('');
   const [description, setDescription] = useState('');
   const [selectedCategoryId, setSelectedCategoryId] = useState('');
   const [pricePerDay, setPricePerDay] = useState('');
   const [pricePerHour, setPricePerHour] = useState('');
   const [securityDeposit, setSecurityDeposit] = useState('');
   const [condition, setCondition] = useState('LIKE_NEW');
   const [instantBooking, setInstantBooking] = useState(false);
   const [city, setCity] = useState('');
   const [state, setState] = useState('');
   const [brand, setBrand] = useState('');

   // Images
   const [imageUris, setImageUris] = useState<string[]>([]);
   const [uploadedUrls, setUploadedUrls] = useState<{ url: string; isPrimary: boolean }[]>([]);

   // Categories
   const [categories, setCategories] = useState<Category[]>([]);

   // UI state
   const [currentStep, setCurrentStep] = useState(0);
   const [isUploading, setIsUploading] = useState(false);
   const [isSubmitting, setIsSubmitting] = useState(false);

   const conditions = [
      { value: 'NEW', label: 'New' },
      { value: 'LIKE_NEW', label: 'Like New' },
      { value: 'GOOD', label: 'Good' },
      { value: 'FAIR', label: 'Fair' },
   ];

   useEffect(() => {
      loadCategories();
   }, []);

   const loadCategories = async () => {
      try {
         const cats = await categoryService.getCategories();
         if (cats.length > 0) {
            setCategories(cats);
         } else {
            // Fallback if API returns empty
            setCategories([
               { id: 'cat_wedding', name: 'Weddings', slug: 'weddings' },
               { id: 'cat_sports', name: 'Sports', slug: 'sports' },
               { id: 'cat_tech', name: 'Electronics', slug: 'electronics' },
               { id: 'cat_clothing', name: 'Clothing', slug: 'clothing' },
               { id: 'cat_party', name: 'Parties', slug: 'parties' },
               { id: 'cat_travel', name: 'Travel', slug: 'travel' },
               { id: 'cat_photo', name: 'Photography', slug: 'photography' },
               { id: 'cat_other', name: 'Other', slug: 'other' },
            ] as any);
         }
      } catch (error) {
         console.error('Error loading categories:', error);
         // Fallback on error
         setCategories([
            { id: 'cat_wedding', name: 'Weddings', slug: 'weddings' },
            { id: 'cat_sports', name: 'Sports', slug: 'sports' },
            { id: 'cat_tech', name: 'Electronics', slug: 'electronics' },
            { id: 'cat_clothing', name: 'Clothing', slug: 'clothing' },
            { id: 'cat_party', name: 'Parties', slug: 'parties' },
            { id: 'cat_other', name: 'Other', slug: 'other' },
         ] as any);
      }
   };

   const handlePickImages = async () => {
      try {
         const uris = await uploadService.pickMultipleImages(5 - imageUris.length);
         if (uris.length > 0) {
            setImageUris(prev => [...prev, ...uris].slice(0, 5));
         }
      } catch (error) {
         Alert.alert('Error', 'Failed to pick images');
      }
   };

   const handleRemoveImage = (index: number) => {
      setImageUris(prev => prev.filter((_, i) => i !== index));
      setUploadedUrls(prev => prev.filter((_, i) => i !== index));
   };

   const handleUploadImages = async () => {
      if (imageUris.length === 0) return;

      setIsUploading(true);
      try {
         const uploaded: { url: string; isPrimary: boolean }[] = [];
         for (let i = 0; i < imageUris.length; i++) {
            const result = await uploadService.uploadImage(imageUris[i]);
            if (result) {
               uploaded.push({ url: result.url, isPrimary: i === 0 });
            }
         }
         setUploadedUrls(uploaded);
         Alert.alert('Success', `${uploaded.length} image(s) uploaded successfully!`);
      } catch (error) {
         Alert.alert('Error', 'Failed to upload images. Please try again.');
      } finally {
         setIsUploading(false);
      }
   };

   const handlePublish = async () => {
      // Validate
      if (!title.trim()) { Alert.alert('Error', 'Please enter a title'); return; }
      if (!description.trim()) { Alert.alert('Error', 'Please enter a description'); return; }
      if (!selectedCategoryId) { Alert.alert('Error', 'Please select a category'); return; }
      if (!pricePerDay || isNaN(Number(pricePerDay))) { Alert.alert('Error', 'Please enter a valid price'); return; }

      // Upload images if not already uploaded
      let images = uploadedUrls;
      if (imageUris.length > 0 && uploadedUrls.length === 0) {
         setIsUploading(true);
         try {
            const uploaded: { url: string; isPrimary: boolean }[] = [];
            for (let i = 0; i < imageUris.length; i++) {
               const result = await uploadService.uploadImage(imageUris[i]);
               if (result) {
                  uploaded.push({ url: result.url, isPrimary: i === 0 });
               }
            }
            images = uploaded;
            setUploadedUrls(uploaded);
         } catch {
            Alert.alert('Error', 'Failed to upload images');
            setIsUploading(false);
            return;
         }
         setIsUploading(false);
      }

      setIsSubmitting(true);
      try {
         const data: CreateListingData = {
            title: title.trim(),
            description: description.trim(),
            categoryId: selectedCategoryId,
            pricePerDay: Number(pricePerDay),
            pricePerHour: pricePerHour ? Number(pricePerHour) : undefined,
            securityDeposit: securityDeposit ? Number(securityDeposit) : undefined,
            condition,
            instantBooking,
            images: images.length > 0 ? images.map(img => img.url) : undefined,
            city: city.trim() || undefined,
            state: state.trim() || undefined,
            brand: brand.trim() || undefined,
         };

         await listingService.createListing(data);
         Alert.alert('Success', 'Listing published successfully!', [
            { text: 'OK', onPress: () => setCurrentScreen('Discovery') },
         ]);
      } catch (error: any) {
         const message = error.response?.data?.message || 'Failed to create listing';
         Alert.alert('Error', message);
      } finally {
         setIsSubmitting(false);
      }
   };

   const steps = ['Media', 'Details', 'Location'];

   return (
      <SafeAreaView style={styles.container}>
         {/* Header */}
         <View style={styles.header}>
            <TouchableOpacity onPress={() => setCurrentScreen('Discovery')}>
               <ChevronLeft color="#fff" size={24} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Create Listing</Text>
            <View style={{ width: 24 }} />
         </View>

         {/* Step Indicator */}
         <View style={styles.stepRow}>
            {steps.map((step, i) => (
               <TouchableOpacity key={step} style={styles.stepItem} onPress={() => setCurrentStep(i)}>
                  <View style={[styles.stepDot, currentStep >= i && styles.stepDotActive]}>
                     {currentStep > i ? <Check color="#fff" size={12} /> : <Text style={[styles.stepNumber, currentStep >= i && styles.stepNumberActive]}>{i + 1}</Text>}
                  </View>
                  <Text style={[styles.stepLabel, currentStep >= i && styles.stepLabelActive]}>{step}</Text>
                  {i < steps.length - 1 && <View style={[styles.stepLine, currentStep > i && styles.stepLineActive]} />}
               </TouchableOpacity>
            ))}
         </View>

         <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
               {/* Step 1: Media */}
               {currentStep === 0 && (
                  <View style={styles.section}>
                     <Text style={styles.sectionTitle}>Add Photos</Text>
                     <Text style={styles.sectionSubtitle}>Add up to 5 photos. First photo will be the cover.</Text>

                     <View style={styles.imageGrid}>
                        {imageUris.map((uri, index) => (
                           <View key={index} style={styles.imageWrapper}>
                              <Image source={{ uri }} style={styles.imageThumb} />
                              <TouchableOpacity style={styles.removeBtn} onPress={() => handleRemoveImage(index)}>
                                 <X color="#fff" size={14} />
                              </TouchableOpacity>
                              {index === 0 && (
                                 <View style={styles.coverBadge}>
                                    <Text style={styles.coverText}>COVER</Text>
                                 </View>
                              )}
                           </View>
                        ))}
                        {imageUris.length < 5 && (
                           <TouchableOpacity style={styles.addImageBtn} onPress={handlePickImages}>
                              <Camera color={COLORS.primary} size={28} />
                              <Text style={styles.addImageText}>Add Photo</Text>
                           </TouchableOpacity>
                        )}
                     </View>

                     {/* {imageUris.length > 0 && uploadedUrls.length === 0 && (
                        <TouchableOpacity
                           style={[styles.uploadBtn, isUploading && styles.btnDisabled]}
                           onPress={handleUploadImages}
                           disabled={isUploading}
                        >
                           {isUploading ? (
                              <ActivityIndicator color="#fff" size="small" />
                           ) : (
                              <Text style={styles.uploadBtnText}>Upload {imageUris.length} Photo(s)</Text>
                           )}
                        </TouchableOpacity>
                     )} */}
                     {uploadedUrls.length > 0 && (
                        <View style={styles.uploadedBadge}>
                           <Check color="#22c55e" size={16} />
                           <Text style={styles.uploadedText}>{uploadedUrls.length} photo(s) uploaded</Text>
                        </View>
                     )}
                  </View>
               )}

               {/* Step 2: Details */}
               {currentStep === 1 && (
                  <View style={styles.section}>
                     <Text style={styles.sectionTitle}>Listing Details</Text>

                     <Text style={styles.fieldLabel}>Title</Text>
                     <TextInput
                        style={styles.input}
                        placeholder="e.g., Sony A7R IV Camera Kit"
                        placeholderTextColor="#64748b"
                        value={title}
                        onChangeText={setTitle}
                     />

                     <Text style={styles.fieldLabel}>Brand</Text>
                     <TextInput
                        style={styles.input}
                        placeholder="e.g., Sony, Apple"
                        placeholderTextColor="#64748b"
                        value={brand}
                        onChangeText={setBrand}
                     />

                     <Text style={styles.fieldLabel}>Description</Text>
                     <TextInput
                        style={[styles.input, styles.textArea]}
                        placeholder="Describe your item, its condition, and what's included..."
                        placeholderTextColor="#64748b"
                        value={description}
                        onChangeText={setDescription}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                     />

                     <Text style={styles.fieldLabel}>Category</Text>
                     <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                        {categories.map(cat => (
                           <TouchableOpacity
                              key={cat.id}
                              style={[styles.categoryChip, selectedCategoryId === cat.id && styles.categoryChipActive]}
                              onPress={() => setSelectedCategoryId(cat.id)}
                           >
                              <Text style={[styles.categoryChipText, selectedCategoryId === cat.id && styles.categoryChipTextActive]}>
                                 {cat.name}
                              </Text>
                           </TouchableOpacity>
                        ))}
                        {categories.length === 0 && (
                           <Text style={styles.categoryEmptyText}>Loading categories...</Text>
                        )}
                     </ScrollView>

                     <Text style={styles.fieldLabel}>Price per Day (₹)</Text>
                     <View style={styles.priceInputRow}>
                        <IndianRupee color={COLORS.primary} size={20} />
                        <TextInput
                           style={styles.priceInput}
                           placeholder="0.00"
                           placeholderTextColor="#64748b"
                           value={pricePerDay}
                           onChangeText={setPricePerDay}
                           keyboardType="decimal-pad"
                        />
                     </View>

                     <Text style={styles.fieldLabel}>Price per Hour (₹) [Optional]</Text>
                     <View style={styles.priceInputRow}>
                        <IndianRupee color={COLORS.primary} size={20} />
                        <TextInput
                           style={styles.priceInput}
                           placeholder="0.00"
                           placeholderTextColor="#64748b"
                           value={pricePerHour}
                           onChangeText={setPricePerHour}
                           keyboardType="decimal-pad"
                        />
                     </View>

                     <Text style={styles.fieldLabel}>Security Deposit (₹)</Text>
                     <View style={styles.priceInputRow}>
                        <IndianRupee color="#f59e0b" size={20} />
                        <TextInput
                           style={styles.priceInput}
                           placeholder="0.00 (optional)"
                           placeholderTextColor="#64748b"
                           value={securityDeposit}
                           onChangeText={setSecurityDeposit}
                           keyboardType="decimal-pad"
                        />
                     </View>

                     <Text style={styles.fieldLabel}>Condition</Text>
                     <View style={styles.conditionRow}>
                        {conditions.map(c => (
                           <TouchableOpacity
                              key={c.value}
                              style={[styles.conditionChip, condition === c.value && styles.conditionChipActive]}
                              onPress={() => setCondition(c.value)}
                           >
                              <Text style={[styles.conditionText, condition === c.value && styles.conditionTextActive]}>{c.label}</Text>
                           </TouchableOpacity>
                        ))}
                     </View>

                     <View style={styles.switchRow}>
                        <View>
                           <Text style={styles.switchLabel}>Instant Booking</Text>
                           <Text style={styles.switchSub}>Allow renters to book instantly</Text>
                        </View>
                        <Switch
                           value={instantBooking}
                           onValueChange={setInstantBooking}
                           trackColor={{ false: '#333', true: COLORS.primary + '60' }}
                           thumbColor={instantBooking ? COLORS.primary : '#ccc'}
                        />
                     </View>
                  </View>
               )}

               {/* Step 3: Location */}
               {currentStep === 2 && (
                  <View style={styles.section}>
                     <Text style={styles.sectionTitle}>Location</Text>
                     <Text style={styles.sectionSubtitle}>Help renters find items near them</Text>

                     <Text style={styles.fieldLabel}>City</Text>
                     <View style={styles.locationInputRow}>
                        <MapPin color={COLORS.primary} size={18} />
                        <TextInput
                           style={styles.locationInput}
                           placeholder="e.g., Mumbai"
                           placeholderTextColor="#64748b"
                           value={city}
                           onChangeText={setCity}
                        />
                     </View>

                     <Text style={styles.fieldLabel}>State</Text>
                     <TextInput
                        style={styles.input}
                        placeholder="e.g., Maharashtra"
                        placeholderTextColor="#64748b"
                        value={state}
                        onChangeText={setState}
                     />
                  </View>
               )}
            </ScrollView>
         </KeyboardAvoidingView>

         {/* Bottom Actions */}
         <View style={styles.bottomActions}>
            {currentStep > 0 && (
               <TouchableOpacity style={styles.backBtn} onPress={() => setCurrentStep(currentStep - 1)}>
                  <Text style={styles.backBtnText}>Back</Text>
               </TouchableOpacity>
            )}
            {currentStep < steps.length - 1 ? (
               <TouchableOpacity
                  style={[styles.nextBtn, currentStep === 0 && { flex: 1 }]}
                  onPress={() => setCurrentStep(currentStep + 1)}
               >
                  <Text style={styles.nextBtnText}>Next</Text>
               </TouchableOpacity>
            ) : (
               <TouchableOpacity
                  style={[styles.publishBtn, isSubmitting && styles.btnDisabled]}
                  onPress={handlePublish}
                  disabled={isSubmitting}
               >
                  {isSubmitting ? (
                     <ActivityIndicator color="#fff" size="small" />
                  ) : (
                     <Text style={styles.publishBtnText}>Publish Listing</Text>
                  )}
               </TouchableOpacity>
            )}
         </View>
      </SafeAreaView>
   );
}

const THUMB_SIZE = (width - 56 - 24) / 3;

const styles = StyleSheet.create({
   container: { flex: 1, backgroundColor: COLORS.backgroundDark },
   header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 16, paddingVertical: 12,
      paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 12 : 12,
      borderBottomWidth: 1, borderBottomColor: '#325567',
   },
   headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
   stepRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 20, paddingHorizontal: 32 },
   stepItem: { flexDirection: 'row', alignItems: 'center' },
   stepDot: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#233c48', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#325567' },
   stepDotActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
   stepNumber: { color: '#64748b', fontSize: 12, fontWeight: '700' },
   stepNumberActive: { color: '#fff' },
   stepLabel: { color: '#64748b', fontSize: 11, fontWeight: '600', marginLeft: 6, marginRight: 6 },
   stepLabelActive: { color: COLORS.primary },
   stepLine: { width: 30, height: 2, backgroundColor: '#325567' },
   stepLineActive: { backgroundColor: COLORS.primary },
   scrollContent: { paddingHorizontal: 20, paddingBottom: 120 },
   section: { gap: 12 },
   sectionTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
   sectionSubtitle: { fontSize: 13, color: '#94a3b8', marginTop: -8 },
   imageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
   imageWrapper: { width: THUMB_SIZE, height: THUMB_SIZE, borderRadius: 12, overflow: 'hidden', position: 'relative' },
   imageThumb: { width: '100%', height: '100%' },
   removeBtn: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center' },
   coverBadge: { position: 'absolute', bottom: 6, left: 6, backgroundColor: COLORS.primary, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
   coverText: { color: '#fff', fontSize: 9, fontWeight: '700' },
   addImageBtn: {
      width: THUMB_SIZE, height: THUMB_SIZE, borderRadius: 12,
      borderWidth: 2, borderStyle: 'dashed', borderColor: '#325567',
      backgroundColor: 'rgba(30,41,59,0.5)', alignItems: 'center', justifyContent: 'center', gap: 4,
   },
   addImageText: { color: '#92b7c9', fontSize: 11, fontWeight: '600' },
   uploadBtn: { backgroundColor: COLORS.primary, borderRadius: 12, height: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
   uploadBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
   uploadedBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
   uploadedText: { color: '#22c55e', fontSize: 13, fontWeight: '600' },
   btnDisabled: { opacity: 0.6 },
   fieldLabel: { color: '#92b7c9', fontWeight: '600', fontSize: 13, marginTop: 4 },
   input: { backgroundColor: '#1e293b', color: '#fff', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, borderWidth: 1, borderColor: '#325567' },
   textArea: { minHeight: 100, textAlignVertical: 'top' },
   categoryScroll: { marginBottom: 4 },
   categoryChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#1e293b', marginRight: 8, borderWidth: 1, borderColor: '#325567' },
   categoryChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
   categoryChipText: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
   categoryChipTextActive: { color: '#fff' },
   categoryEmptyText: { color: '#64748b', fontSize: 13, fontStyle: 'italic' },
   priceInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', borderRadius: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: '#325567', gap: 8 },
   priceInput: { flex: 1, color: '#fff', fontSize: 18, fontWeight: '700', paddingVertical: 14 },
   conditionRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
   conditionChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#1e293b', borderWidth: 1, borderColor: '#325567' },
   conditionChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
   conditionText: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
   conditionTextActive: { color: '#fff' },
   switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
   switchLabel: { color: '#fff', fontWeight: '700', fontSize: 15 },
   switchSub: { color: '#64748b', fontSize: 12, marginTop: 2 },
   locationInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', borderRadius: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: '#325567', gap: 10 },
   locationInput: { flex: 1, color: '#fff', fontSize: 15, paddingVertical: 14 },
   bottomActions: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 16, paddingBottom: 32, gap: 12, borderTopWidth: 1, borderTopColor: '#325567' },
   backBtn: { flex: 1, height: 50, borderRadius: 14, backgroundColor: '#233c48', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#325567' },
   backBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
   nextBtn: { flex: 2, height: 50, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
   nextBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
   publishBtn: { flex: 2, height: 50, borderRadius: 14, backgroundColor: '#22c55e', alignItems: 'center', justifyContent: 'center' },
   publishBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
