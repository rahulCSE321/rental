import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Image,
    StyleSheet,
    StatusBar,
    ImageBackground,
    SafeAreaView,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { ArrowLeft, ShoppingBag, Tag, Eye, EyeOff, Upload, CheckCircle, X, Shield, User, Mail, Phone, MapPin, Lock } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { NavigationProps } from '../types';
import { uploadService } from '../services/uploadService';
import { authService } from '../services/authService';

const COLORS = {
    primary: '#2badee',
    backgroundDark: '#101c22',
    white: '#ffffff',
    slate300: '#cbd5e1',
    slate400: '#94a3b8',
    slate500: '#5d8396',
    inputBg: '#192b33', // bg-[#192b33]
    inputBorder: '#325567', // border-[#325567]
    placeHolderColor: '#5d8396',
};

// Google Icon SVG
const GoogleIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24">
        <Path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
        <Path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <Path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
        <Path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </Svg>
);

// Apple Icon SVG
const AppleIcon = () => (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="currentColor">
        <Path d="M17.05 20.28c-.96 0-2.04-.6-3.23-.6-1.2 0-2.05.57-3.08.57-1.09 0-2.1-.63-2.9-1.54C6.18 16.89 5 14.47 5 12.1c0-3.71 2.38-5.68 4.7-5.68 1.23 0 2.22.75 3.03.75.76 0 1.96-.8 3.34-.8 1.43 0 2.5.55 3.1 1.45-1.5.91-1.78 2.89-.25 4.12 1.34 1.09 1.49 2.5.64 3.73-.55.82-1.33 1.63-2.51 3.61zm-4.32-15.3c0 1.25-.92 2.5-2.22 2.5-.13-1.43 1.05-2.67 2.22-2.5z" fill="#fff" />
    </Svg>
);

export default function SignupScreen({ setCurrentScreen, setUserRole }: NavigationProps) {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [location, setLocation] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [selectedRole, setSelectedRole] = useState<'buyer' | 'lister'>('buyer');
    const [agreedToTerms, setAgreedToTerms] = useState(false);
    const [aadhaarImageUri, setAadhaarImageUri] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const handlePickAadhaar = async () => {
        try {
            const uri = await uploadService.pickImage();
            if (uri) {
                setAadhaarImageUri(uri);
            }
        } catch (err) {
            Alert.alert('Error', 'Failed to pick image');
        }
    };

    const handleSignup = async () => {
        // Clear previous field errors
        setFieldErrors({});

        // Validation
        if (!fullName || !email || !password || !location) {
            Alert.alert('Error', 'Please fill in all required fields');
            return;
        }

        if (phone && phone.length < 10) {
            Alert.alert('Error', 'Please enter a valid mobile number');
            return;
        }

        if (password.length < 8) {
            Alert.alert('Error', 'Password must be at least 8 characters');
            return;
        }

        if (!agreedToTerms) {
            Alert.alert('Error', 'Please agree to the Terms of Service');
            return;
        }

        setIsSubmitting(true);

        // Split full name into first and last name
        const nameParts = fullName.trim().split(' ');
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(' ') || firstName;

        try {
            // Upload aadhaar image first if provided
            let aadhaarImageUrl: string | undefined;
            if (aadhaarImageUri) {
                try {
                    const uploadResult = await uploadService.uploadImage(aadhaarImageUri);
                    if (uploadResult) {
                        aadhaarImageUrl = uploadResult.url;
                    }
                } catch {
                    // Continue without aadhaar image if upload fails
                }
            }

            const response = await authService.register({
                email: email.trim().toLowerCase(),
                password,
                firstName,
                lastName,
                phone: phone.trim() || undefined,
                username: username.trim() || undefined,
                role: selectedRole,
                city: location.trim(),
                aadhaarImageUrl,
            });

            if (response.success) {
                Alert.alert(
                    'Registration Submitted! 🎉',
                    'You will be notified when your data is approved by the admin. You can log in after approval.',
                    [{ text: 'OK', onPress: () => setCurrentScreen('Login') }]
                );
            }
        } catch (err: any) {
            // Check for field-specific errors from backend
            if (err.response?.data?.fieldErrors) {
                setFieldErrors(err.response.data.fieldErrors);
            } else {
                const message = err.response?.data?.message || 'Registration failed. Please try again.';
                Alert.alert('Registration Failed', message);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            <ImageBackground
                source={require('../assets/authScreen/auth_background_v2.png')}
                style={styles.backgroundImage}
                resizeMode="cover"
            >
                <View style={styles.overlay} />

                <SafeAreaView style={styles.safeArea}>
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => setCurrentScreen('Login')} style={styles.backButton}>
                            <ArrowLeft color={COLORS.white} size={28} />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Create Account</Text>
                        <View style={{ width: 40 }} />
                    </View>

                    <KeyboardAvoidingView
                        style={styles.keyboardView}
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    >
                        <ScrollView
                            contentContainerStyle={styles.scrollContent}
                            showsVerticalScrollIndicator={false}
                        >
                            <View style={styles.mainContent}>
                                <View style={styles.glassContainer}>
                                    <View style={styles.titleContainer}>
                                        <Text style={styles.pageTitle}>Join the community</Text>
                                        <Text style={styles.pageSubtitle}>Start renting or lending items today.</Text>
                                    </View>

                                    <View style={styles.form}>
                                        {/* Full Name */}
                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>Full Name</Text>
                                            <View style={styles.inputWrapper}>
                                                <View style={styles.inputIcon}>
                                                    <User size={18} color={COLORS.primary} />
                                                </View>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="Enter your full name"
                                                    placeholderTextColor={COLORS.placeHolderColor}
                                                    value={fullName}
                                                    onChangeText={setFullName}
                                                />
                                            </View>
                                        </View>

                                        {/* Email */}
                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>Email</Text>
                                            <View style={[styles.inputWrapper, fieldErrors.email && styles.inputWrapperError]}>
                                                <View style={styles.inputIcon}>
                                                    <Mail size={18} color={fieldErrors.email ? '#ef4444' : COLORS.primary} />
                                                </View>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="example@email.com"
                                                    placeholderTextColor={COLORS.placeHolderColor}
                                                    value={email}
                                                    onChangeText={(text) => { setEmail(text); if (fieldErrors.email) { setFieldErrors(prev => { const n = {...prev}; delete n.email; return n; }); } }}
                                                    keyboardType="email-address"
                                                    autoCapitalize="none"
                                                />
                                            </View>
                                            {fieldErrors.email && <Text style={styles.fieldErrorText}>{fieldErrors.email}</Text>}
                                        </View>

                                        {/* Mobile Number */}
                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>Mobile Number</Text>
                                            <View style={[styles.inputWrapper, fieldErrors.phone && styles.inputWrapperError]}>
                                                <View style={styles.inputIcon}>
                                                    <Phone size={18} color={fieldErrors.phone ? '#ef4444' : COLORS.primary} />
                                                </View>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="+91 9876543210"
                                                    placeholderTextColor={COLORS.placeHolderColor}
                                                    value={phone}
                                                    onChangeText={(text) => { setPhone(text); if (fieldErrors.phone) { setFieldErrors(prev => { const n = {...prev}; delete n.phone; return n; }); } }}
                                                    keyboardType="phone-pad"
                                                />
                                            </View>
                                            {fieldErrors.phone && <Text style={styles.fieldErrorText}>{fieldErrors.phone}</Text>}
                                        </View>

                                        {/* Username */}
                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>Username</Text>
                                            <View style={[styles.inputWrapper, fieldErrors.username && styles.inputWrapperError]}>
                                                <View style={styles.inputIcon}>
                                                    <User size={18} color={fieldErrors.username ? '#ef4444' : COLORS.primary} />
                                                </View>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="Choose a username"
                                                    placeholderTextColor={COLORS.placeHolderColor}
                                                    value={username}
                                                    onChangeText={(text) => { setUsername(text); if (fieldErrors.username) { setFieldErrors(prev => { const n = {...prev}; delete n.username; return n; }); } }}
                                                    autoCapitalize="none"
                                                />
                                            </View>
                                            {fieldErrors.username && <Text style={styles.fieldErrorText}>{fieldErrors.username}</Text>}
                                        </View>

                                        {/* Location */}
                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>Location</Text>
                                            <View style={styles.inputWrapper}>
                                                <View style={styles.inputIcon}>
                                                    <MapPin size={18} color={COLORS.primary} />
                                                </View>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="e.g. Mumbai , Maharashtra"
                                                    placeholderTextColor={COLORS.placeHolderColor}
                                                    value={location}
                                                    onChangeText={setLocation}
                                                />
                                            </View>
                                        </View>

                                        {/* Password */}
                                        <View style={styles.inputGroup}>
                                            <Text style={styles.label}>Password</Text>
                                            <View style={styles.inputWrapper}>
                                                <View style={styles.inputIcon}>
                                                    <Lock size={18} color={COLORS.primary} />
                                                </View>
                                                <TextInput
                                                    style={styles.input}
                                                    placeholder="Min. 8 characters"
                                                    placeholderTextColor={COLORS.placeHolderColor}
                                                    value={password}
                                                    onChangeText={setPassword}
                                                    secureTextEntry={!showPassword}
                                                />
                                                <TouchableOpacity
                                                    style={styles.eyeIcon}
                                                    onPress={() => setShowPassword(!showPassword)}
                                                >
                                                    {showPassword ? <EyeOff color={COLORS.placeHolderColor} size={20} /> : <Eye color={COLORS.placeHolderColor} size={20} />}
                                                </TouchableOpacity>
                                            </View>
                                        </View>

                                        {/* Role Selection */}
                                        <View style={styles.roleSection}>
                                            <Text style={styles.roleLabel}>I want to...</Text>
                                            <View style={styles.roleGrid}>
                                                {/* Rent Items Card */}
                                                <TouchableOpacity
                                                    style={[
                                                        styles.roleCard,
                                                        selectedRole === 'buyer' && styles.roleCardSelected
                                                    ]}
                                                    onPress={() => setSelectedRole('buyer')}
                                                    activeOpacity={0.9}
                                                >
                                                    <View style={[
                                                        styles.roleIconCircle,
                                                        selectedRole === 'buyer' ? styles.roleIconCircleActive : styles.roleIconCircleInactive
                                                    ]}>
                                                        <ShoppingBag
                                                            color={selectedRole === 'buyer' ? COLORS.primary : COLORS.slate400}
                                                            size={28}
                                                        />
                                                    </View>
                                                    <Text style={styles.roleTitle}>Rent Items</Text>
                                                    <Text style={styles.roleSubtitle}>Browse & Book</Text>
                                                </TouchableOpacity>

                                                {/* List Items Card */}
                                                <TouchableOpacity
                                                    style={[
                                                        styles.roleCard,
                                                        selectedRole === 'lister' && styles.roleCardSelected
                                                    ]}
                                                    onPress={() => setSelectedRole('lister')}
                                                    activeOpacity={0.9}
                                                >
                                                    <View style={[
                                                        styles.roleIconCircle,
                                                        selectedRole === 'lister' ? styles.roleIconCircleActive : styles.roleIconCircleInactive
                                                    ]}>
                                                        <Tag
                                                            color={selectedRole === 'lister' ? COLORS.primary : COLORS.slate400}
                                                            size={28}
                                                        />
                                                    </View>
                                                    <Text style={styles.roleTitle}>List Items</Text>
                                                    <Text style={styles.roleSubtitle}>Lend & Earn</Text>
                                                </TouchableOpacity>
                                            </View>
                                            <Text style={styles.roleFooterText}>Select at least one to set up your primary profile mode.</Text>
                                        </View>

                                        {/* Aadhaar Upload */}
                                        <View style={styles.aadhaarSection}>
                                            <View style={styles.aadhaarHeader}>
                                                <Shield color={COLORS.primary} size={20} />
                                                <Text style={styles.aadhaarLabel}>Aadhaar Card Upload</Text>
                                            </View>
                                            <Text style={styles.aadhaarSubtext}>Upload your Aadhaar card for admin verification</Text>

                                            {aadhaarImageUri ? (
                                                <View style={styles.aadhaarPreviewContainer}>
                                                    <Image source={{ uri: aadhaarImageUri }} style={styles.aadhaarPreview} />
                                                    <TouchableOpacity
                                                        style={styles.aadhaarRemoveBtn}
                                                        onPress={() => setAadhaarImageUri(null)}
                                                    >
                                                        <X color="#fff" size={14} />
                                                    </TouchableOpacity>
                                                </View>
                                            ) : (
                                                <TouchableOpacity style={styles.aadhaarUploadBtn} onPress={handlePickAadhaar}>
                                                    <Upload color={COLORS.primary} size={24} />
                                                    <Text style={styles.aadhaarUploadText}>Upload Aadhaar Card</Text>
                                                    <Text style={styles.aadhaarUploadHint}>JPG, PNG • Max 5MB</Text>
                                                </TouchableOpacity>
                                            )}
                                        </View>

                                        {/* Terms */}
                                        <TouchableOpacity
                                            style={styles.termsRow}
                                            onPress={() => setAgreedToTerms(!agreedToTerms)}
                                            activeOpacity={1}
                                        >
                                            <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]} />
                                            <Text style={styles.termsText}>
                                                I agree to the <Text style={styles.linkText}>Terms of Service</Text> and <Text style={styles.linkText}>Privacy Policy</Text>.
                                            </Text>
                                        </TouchableOpacity>

                                        {/* Sign Up Button */}
                                        <TouchableOpacity
                                            style={[styles.signupBtn, isSubmitting && styles.signupBtnDisabled]}
                                            onPress={handleSignup}
                                            activeOpacity={0.9}
                                            disabled={isSubmitting}
                                        >
                                            {isSubmitting ? (
                                                <ActivityIndicator color={COLORS.white} />
                                            ) : (
                                                <Text style={styles.signupBtnText}>Sign Up</Text>
                                            )}
                                        </TouchableOpacity>

                                        {/* Divider */}
                                        <View style={styles.divider}>
                                            <View style={styles.dividerLine} />
                                            <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
                                            <View style={styles.dividerLine} />
                                        </View>

                                        {/* Social Buttons */}
                                        {/* <View style={styles.socialGrid}>
                                            <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8}>
                                                <GoogleIcon />
                                                <Text style={styles.socialBtnText}>Google</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity style={[styles.socialBtn, { backgroundColor: COLORS.white }]} activeOpacity={0.8}>
                                                <AppleIcon />
                                                <Text style={[styles.socialBtnText, { color: '#000' }]}>Apple</Text>
                                            </TouchableOpacity>
                                        </View> */}
                                    </View>
                                </View>

                                {/* Login Link */}
                                <View style={styles.footerLink}>
                                    <Text style={styles.footerText}>Already have an account? </Text>
                                    <TouchableOpacity onPress={() => setCurrentScreen('Login')}>
                                        <Text style={styles.loginLink}>Log In</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </ScrollView>
                    </KeyboardAvoidingView>
                </SafeAreaView>
            </ImageBackground>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.backgroundDark,
    },
    backgroundImage: {
        flex: 1,
        width: '100%',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(16, 28, 34, 0.95)', // Dark overlay as per code.html bg-overlay logic matches dark bg color dominance
    },
    safeArea: {
        flex: 1,
    },
    keyboardView: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 16,
    },
    backButton: {
        width: 40,
        height: 40,
        alignItems: 'flex-start',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: COLORS.white,
        letterSpacing: -0.3,
    },
    scrollContent: {
        flexGrow: 1,
        maxWidth: 480,
        alignSelf: 'center',
        width: '100%',
        paddingBottom: 40,
    },
    mainContent: {
        paddingHorizontal: 20,
    },
    glassContainer: {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderRadius: 32,
        padding: 24,
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.15)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
    },
    titleContainer: {
        marginBottom: 24,
    },
    pageTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: COLORS.white,
        marginBottom: 6,
        letterSpacing: -1,
    },
    pageSubtitle: {
        fontSize: 15,
        color: '#92b7c9',
        fontWeight: '500',
    },
    form: {
        gap: 16,
    },
    inputGroup: {
        gap: 8,
    },
    label: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.white,
        opacity: 0.9,
        marginLeft: 4,
    },
    inputWrapper: {
        width: '100%',
        height: 52,
        backgroundColor: 'rgba(0, 0, 0, 0.25)',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        flexDirection: 'row',
        alignItems: 'center',
    },
    inputWrapperError: {
        borderColor: '#ef4444',
        borderWidth: 1.5,
    },
    fieldErrorText: {
        color: '#ef4444',
        fontSize: 12,
        fontWeight: '600',
        marginLeft: 4,
        marginTop: 2,
    },
    input: {
        flex: 1,
        paddingRight: 16,
        color: COLORS.white,
        fontSize: 14,
        fontWeight: '600',
    },
    inputIcon: {
        width: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 14,
        height: 52,
    },
    passwordInput: {
        flex: 1,
        height: '100%',
        paddingHorizontal: 16,
        color: COLORS.white,
        fontSize: 15,
        fontWeight: '500',
    },
    eyeIcon: {
        padding: 12,
        marginRight: 4,
    },
    roleSection: {
        marginTop: 8,
    },
    roleLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.white,
        marginBottom: 12,
        marginLeft: 4,
    },
    roleGrid: {
        flexDirection: 'row',
        gap: 12,
    },
    roleCard: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 18,
        padding: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    roleCardSelected: {
        backgroundColor: 'rgba(43, 173, 238, 0.1)', // bg-primary/10
        borderColor: COLORS.primary,
    },
    roleIconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    roleIconCircleActive: {
        backgroundColor: 'rgba(43, 173, 238, 0.2)', // bg-primary/20
    },
    roleIconCircleInactive: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)', // bg-white/5
    },
    roleTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: COLORS.white,
    },
    roleSubtitle: {
        fontSize: 11,
        color: '#92b7c9',
        marginTop: 4,
    },
    roleFooterText: {
        fontSize: 11,
        color: COLORS.placeHolderColor,
        textAlign: 'center',
        marginTop: 12,
        fontStyle: 'italic',
    },
    termsRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: 8,
        gap: 12,
    },
    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: COLORS.inputBorder,
        backgroundColor: COLORS.inputBg,
        marginTop: 2,
    },
    checkboxChecked: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    termsText: {
        fontSize: 14,
        color: '#92b7c9',
        flex: 1,
        lineHeight: 20,
    },
    linkText: {
        fontWeight: '600',
        color: COLORS.primary,
    },
    signupBtn: {
        backgroundColor: COLORS.primary,
        height: 52,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    signupBtnDisabled: {
        opacity: 0.7,
    },
    signupBtnText: {
        fontSize: 16,
        fontWeight: '800',
        color: COLORS.white,
        letterSpacing: 0.5,
    },
    divider: {
        marginVertical: 24,
        flexDirection: 'row',
        alignItems: 'center',
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    dividerText: {
        color: COLORS.placeHolderColor,
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 1.5,
        marginHorizontal: 12,
    },
    socialGrid: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 32,
    },
    socialBtn: {
        flex: 1,
        height: 52,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 14,
    },
    socialBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: COLORS.white,
    },
    footerLink: {
        flexDirection: 'row',
        justifyContent: 'center',
        paddingBottom: 24,
    },
    footerText: {
        color: '#92b7c9',
        fontSize: 14,
    },
    loginLink: {
        color: COLORS.primary,
        fontWeight: 'bold',
        fontSize: 14,
        textDecorationLine: 'underline',
    },
    aadhaarSection: {
        marginTop: 8,
        gap: 8,
    },
    aadhaarHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    aadhaarLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.white,
        flex: 1,
    },
    aadhaarSubtext: {
        fontSize: 12,
        color: '#92b7c9',
        marginLeft: 4,
    },
    aadhaarUploadBtn: {
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: 'rgba(43, 173, 238, 0.3)',
        borderRadius: 16,
        paddingVertical: 24,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: 'rgba(43, 173, 238, 0.05)',
    },
    aadhaarUploadText: {
        color: COLORS.primary,
        fontSize: 14,
        fontWeight: '700',
    },
    aadhaarUploadHint: {
        color: '#5d8396',
        fontSize: 11,
    },
    aadhaarPreviewContainer: {
        position: 'relative',
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    aadhaarPreview: {
        width: '100%',
        height: 180,
        resizeMode: 'cover',
    },
    aadhaarRemoveBtn: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(239, 68, 68, 0.9)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    aadhaarVerifiedBadge: {
        position: 'absolute',
        bottom: 8,
        left: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(34, 197, 94, 0.9)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    aadhaarVerifiedText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '700',
    },
    aadhaarErrorText: {
        color: '#ef4444',
        fontSize: 12,
        fontWeight: '500',
        marginLeft: 4,
    },
    aadhaarVerifyingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 4,
    },
    aadhaarVerifyingText: {
        color: COLORS.primary,
        fontSize: 13,
        fontWeight: '600',
    },
});
