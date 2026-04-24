import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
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
import { Home, Mail, Lock, Smartphone, ChevronLeft, ArrowRight } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { Video, ResizeMode } from 'expo-av';
import { NavigationProps } from '../types';
import RentQarLogo from '../components/RentQarLogo';
import { useAuth } from '../context/AuthContext';

const COLORS = {
    primary: '#2badee',
    backgroundDark: '#101c22',
    white: '#ffffff',
    slate300: '#cbd5e1',
    slate400: '#94a3b8',
};

const GoogleIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24">
        <Path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
        <Path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <Path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
        <Path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </Svg>
);

const AppleIcon = () => (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="#000">
        <Path d="M17.05 20.28c-.96 0-2.04-.6-3.23-.6-1.2 0-2.05.57-3.08.57-1.09 0-2.1-.63-2.9-1.54C6.18 16.89 5 14.47 5 12.1c0-3.71 2.38-5.68 4.7-5.68 1.23 0 2.22.75 3.03.75.76 0 1.96-.8 3.34-.8 1.43 0 2.5.55 3.1 1.45-1.5.91-1.78 2.89-.25 4.12 1.34 1.09 1.49 2.5.64 3.73-.55.82-1.33 1.63-2.51 3.61zm-4.32-15.3c0 1.25-.92 2.5-2.22 2.5-.13-1.43 1.05-2.67 2.22-2.5z" />
    </Svg>
);

export default function LoginScreen({ setCurrentScreen }: NavigationProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { login, isLoading, error, clearError } = useAuth();

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Error', 'Please enter both email and password');
            return;
        }

        try {
            const success = await login({ email: email.trim().toLowerCase(), password: password.trim() });
            if (success) {
                // Role is automatically restored from backend via AuthContext
                setCurrentScreen('Discovery');
            }
        } catch (err: any) {
            Alert.alert('Login Failed', err.message || 'Login failed. Please try again.');
            clearError();
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            <View style={styles.backgroundImage}>
                <Video
                    source={require('../assets/login_background.mp4')}
                    style={StyleSheet.absoluteFill}
                    resizeMode={ResizeMode.COVER}
                    shouldPlay
                    isLooping
                    isMuted
                />
                <View style={styles.overlay} />

                <SafeAreaView style={styles.safeArea}>
                    <KeyboardAvoidingView
                        style={styles.keyboardView}
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    >
                        <ScrollView
                            contentContainerStyle={styles.scrollContent}
                            showsVerticalScrollIndicator={false}
                            bounces={false}
                        >
                            <View style={styles.contentArea}>
                                <View style={styles.header}>
                                    {/* <View style={styles.iconBox}>
                                        <Home color={COLORS.primary} size={40} />
                                    </View> */}
                                    <View style={{ marginBottom: 12 }}>
                                        <RentQarLogo width={160} height={34} />
                                    </View>
                                    <Text style={styles.subtitle}>Lend it. Rent it. Love it.</Text>
                                </View>

                                <View style={styles.formContainer}>
                                    <View style={styles.inputGroup}>
                                        <View style={styles.inputWrapper}>
                                            <View style={styles.inputIcon}>
                                                <Mail size={18} color={COLORS.primary} />
                                            </View>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Email or Username"
                                                placeholderTextColor={COLORS.slate400}
                                                value={email}
                                                onChangeText={setEmail}
                                                autoCapitalize="none"
                                                keyboardType="email-address"
                                            />
                                        </View>
                                        <View style={styles.inputWrapper}>
                                            <View style={styles.inputIcon}>
                                                <Lock size={18} color={COLORS.primary} />
                                            </View>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Password"
                                                placeholderTextColor={COLORS.slate400}
                                                value={password}
                                                onChangeText={setPassword}
                                                secureTextEntry
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.forgotContainer}>
                                        <TouchableOpacity onPress={() => setCurrentScreen('ForgotPassword')}>
                                            <Text style={styles.forgotText}>Forgot Password?</Text>
                                        </TouchableOpacity>
                                    </View>

                                    <TouchableOpacity
                                        style={styles.loginButton}
                                        onPress={handleLogin}
                                        activeOpacity={0.8}
                                        disabled={isLoading}
                                    >
                                        <Text style={styles.loginButtonText}>
                                            {isLoading ? 'Verifying...' : 'Log In'}
                                        </Text>
                                        {!isLoading && <ArrowRight color={COLORS.backgroundDark} size={18} />}
                                    </TouchableOpacity>

                                    {/* <View style={styles.divider}>
                                        <View style={styles.dividerLine} />
                                        <Text style={styles.dividerText}>or</Text>
                                        <View style={styles.dividerLine} />
                                    </View> */}

                                    {/* <View style={styles.socialButtons}>
                                        <TouchableOpacity style={styles.socialButton} activeOpacity={0.8}>
                                            <GoogleIcon />
                                            <Text style={styles.socialButtonText}>Google</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity style={[styles.socialButton, { backgroundColor: COLORS.white }]} activeOpacity={0.8}>
                                            <AppleIcon />
                                            <Text style={[styles.socialButtonText, { color: '#000' }]}>Apple</Text>
                                        </TouchableOpacity>
                                    </View> */}
                                </View>
                            </View>
                        </ScrollView>

                        {/* Footer - Fixed at bottom */}
                        <View style={styles.footer}>
                            <View style={styles.footerContent}>
                                <Text style={styles.footerText}>
                                    Don't have an account?
                                    <Text
                                        style={styles.signupText}
                                        onPress={() => setCurrentScreen('Signup')}
                                    >
                                        Sign Up
                                    </Text>
                                </Text>
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                </SafeAreaView>
            </View>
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
        backgroundColor: 'rgba(16, 28, 34, 0.45)', // Lighter overlay to let the new multi-category asset shine
    },
    safeArea: {
        flex: 1,
    },
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        maxWidth: 448,
        alignSelf: 'center',
        width: '100%',
        paddingBottom: 100,
    },
    contentArea: {
        paddingHorizontal: 24,
        paddingTop: 40,
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
    },
    header: {
        marginBottom: 40,
        alignItems: 'center',
    },
    iconBox: {
        width: 80,
        height: 80,
        backgroundColor: 'rgba(43, 173, 238, 0.15)',
        borderRadius: 24,
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 15,
    },
    title: {
        fontSize: 40,
        fontWeight: '900',
        letterSpacing: -2,
        color: COLORS.white,
    },
    subtitle: {
        fontSize: 16,
        color: COLORS.slate300,
        marginTop: 6,
        fontWeight: '600',
        opacity: 0.9,
    },
    formContainer: {
        width: '100%',
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        padding: 24,
        borderRadius: 32,
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.15)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
    },
    inputGroup: {
        gap: 16,
    },
    inputWrapper: {
        width: '100%',
        height: 60,
        backgroundColor: 'rgba(0, 0, 0, 0.25)',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        flexDirection: 'row',
        alignItems: 'center',
    },
    input: {
        flex: 1,
        paddingRight: 20,
        color: COLORS.white,
        fontSize: 15,
        fontWeight: '600',
    },
    forgotContainer: {
        alignItems: 'flex-end',
        marginTop: 12,
    },
    forgotText: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.primary,
    },
    loginButton: {
        width: '100%',
        height: 60,
        backgroundColor: COLORS.primary,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 16,
        gap: 10,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
    loginButtonDisabled: {
        opacity: 0.7,
    },
    loginButtonText: {
        color: COLORS.backgroundDark,
        fontSize: 16,
        fontWeight: 'bold',
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        marginTop: 8,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    dividerText: {
        marginHorizontal: 16,
        color: COLORS.slate400,
        fontSize: 12,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
    socialButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    socialButton: {
        flex: 1,
        height: 56,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    socialButtonText: {
        fontSize: 14,
        fontWeight: '700',
        color: COLORS.white,
    },
    inputIcon: {
        width: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 32,
        paddingTop: 24,
        paddingBottom: Platform.OS === 'ios' ? 0 : 24,
    },
    footerContent: {
        alignItems: 'center',
        paddingBottom: 20,
    },
    footerText: {
        color: COLORS.slate400,
        fontSize: 14,
    },
    signupText: {
        color: COLORS.primary,
        fontWeight: 'bold',
    },
});
