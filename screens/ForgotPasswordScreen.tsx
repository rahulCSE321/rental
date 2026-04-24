import React, { useState, useRef, useEffect } from 'react';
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
    Alert,
    Animated,
} from 'react-native';
import { ArrowLeft, Mail, Phone, ShieldCheck, Lock, Eye, EyeOff, RotateCcw } from 'lucide-react-native';
import { NavigationProps } from '../types';
import { authService } from '../services/authService';

const COLORS = {
    primary: '#2badee',
    backgroundDark: '#101c22',
    white: '#ffffff',
    slate300: '#cbd5e1',
    slate400: '#94a3b8',
    success: '#22c55e',
    error: '#ef4444',
};

type Step = 'identifier' | 'otp' | 'newPassword';

export default function ForgotPasswordScreen({ setCurrentScreen, goBack }: NavigationProps) {
    const [step, setStep] = useState<Step>('identifier');
    const [identifier, setIdentifier] = useState('');
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [resetToken, setResetToken] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [maskedContact, setMaskedContact] = useState('');
    const [method, setMethod] = useState<'email' | 'phone'>('email');
    const [resendTimer, setResendTimer] = useState(0);
    const [devOtp, setDevOtp] = useState<string | null>(null);

    // Animations
    const fadeAnim = useRef(new Animated.Value(1)).current;
    const slideAnim = useRef(new Animated.Value(0)).current;

    // OTP input refs
    const otpRefs = useRef<(TextInput | null)[]>([]);

    // Resend timer countdown
    useEffect(() => {
        if (resendTimer > 0) {
            const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [resendTimer]);

    const animateTransition = (callback: () => void) => {
        Animated.sequence([
            Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
            Animated.timing(slideAnim, { toValue: 30, duration: 0, useNativeDriver: true }),
        ]).start(() => {
            callback();
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
                Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
            ]).start();
        });
    };

    // Step 1: Request OTP
    const handleRequestOTP = async () => {
        if (!identifier.trim()) {
            Alert.alert('Error', 'Please enter your email or mobile number');
            return;
        }
        setIsLoading(true);
        const result = await authService.requestPasswordReset(identifier.trim());
        setIsLoading(false);

        if (result.success) {
            setMaskedContact(result.data?.maskedContact || identifier);
            setMethod(result.data?.method || 'email');
            if (result.data?.devOtp) setDevOtp(result.data.devOtp);
            setResendTimer(60);
            animateTransition(() => setStep('otp'));
        } else {
            Alert.alert('Error', result.message);
        }
    };

    // Step 2: Verify OTP
    const handleVerifyOTP = async () => {
        const otpString = otp.join('');
        if (otpString.length !== 6) {
            Alert.alert('Error', 'Please enter the complete 6-digit OTP');
            return;
        }
        setIsLoading(true);
        const result = await authService.verifyOtp(identifier.trim(), otpString);
        setIsLoading(false);

        if (result.success && result.data?.resetToken) {
            setResetToken(result.data.resetToken);
            animateTransition(() => setStep('newPassword'));
        } else {
            Alert.alert('Error', result.message);
        }
    };

    // Step 3: Reset password
    const handleResetPassword = async () => {
        if (!newPassword || !confirmPassword) {
            Alert.alert('Error', 'Please fill in both password fields');
            return;
        }
        if (newPassword.length < 8) {
            Alert.alert('Error', 'Password must be at least 8 characters');
            return;
        }
        if (newPassword !== confirmPassword) {
            Alert.alert('Error', 'Passwords do not match');
            return;
        }
        setIsLoading(true);
        const result = await authService.resetPassword(identifier.trim(), resetToken, newPassword);
        setIsLoading(false);

        if (result.success) {
            Alert.alert('Success! 🎉', 'Your password has been reset successfully. Please log in with your new password.', [
                { text: 'Go to Login', onPress: () => setCurrentScreen('Login') },
            ]);
        } else {
            Alert.alert('Error', result.message);
        }
    };

    // Resend OTP
    const handleResend = async () => {
        if (resendTimer > 0) return;
        setIsLoading(true);
        const result = await authService.resendOtp(identifier.trim());
        setIsLoading(false);

        if (result.success) {
            if (result.data?.devOtp) setDevOtp(result.data.devOtp);
            setResendTimer(60);
            setOtp(['', '', '', '', '', '']);
            Alert.alert('OTP Resent', result.message);
        } else {
            Alert.alert('Error', result.message);
        }
    };

    // OTP input handler
    const handleOtpChange = (value: string, index: number) => {
        if (value.length > 1) {
            // Handle paste
            const digits = value.replace(/[^0-9]/g, '').split('').slice(0, 6);
            const newOtp = [...otp];
            digits.forEach((d, i) => {
                if (i + index < 6) newOtp[i + index] = d;
            });
            setOtp(newOtp);
            const nextIndex = Math.min(index + digits.length, 5);
            otpRefs.current[nextIndex]?.focus();
            return;
        }

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        if (value && index < 5) {
            otpRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpKeyPress = (key: string, index: number) => {
        if (key === 'Backspace' && !otp[index] && index > 0) {
            otpRefs.current[index - 1]?.focus();
            const newOtp = [...otp];
            newOtp[index - 1] = '';
            setOtp(newOtp);
        }
    };

    const getStepTitle = () => {
        switch (step) {
            case 'identifier': return 'Forgot Password?';
            case 'otp': return 'Verify OTP';
            case 'newPassword': return 'New Password';
        }
    };

    const getStepSubtitle = () => {
        switch (step) {
            case 'identifier': return 'Enter your registered email or mobile number to receive an OTP.';
            case 'otp': return `Enter the 6-digit code sent to ${maskedContact}`;
            case 'newPassword': return 'Create a strong new password for your account.';
        }
    };

    const renderStep = () => {
        switch (step) {
            case 'identifier':
                return (
                    <View style={styles.stepContainer}>
                        {/* Toggle between email and phone */}
                        <View style={styles.toggleRow}>
                            <TouchableOpacity
                                style={[styles.toggleBtn, method === 'email' && styles.toggleBtnActive]}
                                onPress={() => { setMethod('email'); setIdentifier(''); }}
                            >
                                <Mail size={16} color={method === 'email' ? COLORS.backgroundDark : COLORS.slate400} />
                                <Text style={[styles.toggleText, method === 'email' && styles.toggleTextActive]}>Email</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.toggleBtn, method === 'phone' && styles.toggleBtnActive]}
                                onPress={() => { setMethod('phone'); setIdentifier(''); }}
                            >
                                <Phone size={16} color={method === 'phone' ? COLORS.backgroundDark : COLORS.slate400} />
                                <Text style={[styles.toggleText, method === 'phone' && styles.toggleTextActive]}>Mobile</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.inputWrapper}>
                            <View style={styles.inputIcon}>
                                {method === 'email'
                                    ? <Mail size={18} color={COLORS.primary} />
                                    : <Phone size={18} color={COLORS.primary} />
                                }
                            </View>
                            <TextInput
                                style={styles.input}
                                placeholder={method === 'email' ? 'Enter your email' : 'Enter mobile number'}
                                placeholderTextColor={COLORS.slate400}
                                value={identifier}
                                onChangeText={setIdentifier}
                                keyboardType={method === 'email' ? 'email-address' : 'phone-pad'}
                                autoCapitalize="none"
                                autoFocus
                            />
                        </View>

                        <TouchableOpacity
                            style={[styles.primaryBtn, isLoading && styles.btnDisabled]}
                            onPress={handleRequestOTP}
                            disabled={isLoading}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.primaryBtnText}>
                                {isLoading ? 'Sending OTP...' : 'Send OTP'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                );

            case 'otp':
                return (
                    <View style={styles.stepContainer}>
                        {/* OTP Boxes */}
                        <View style={styles.otpContainer}>
                            {otp.map((digit, index) => (
                                <TextInput
                                    key={index}
                                    ref={(ref) => { otpRefs.current[index] = ref; }}
                                    style={[styles.otpBox, digit ? styles.otpBoxFilled : null]}
                                    value={digit}
                                    onChangeText={(v) => handleOtpChange(v, index)}
                                    onKeyPress={({ nativeEvent }) => handleOtpKeyPress(nativeEvent.key, index)}
                                    keyboardType="number-pad"
                                    maxLength={1}
                                    selectTextOnFocus
                                />
                            ))}
                        </View>

                        {/* Dev OTP hint */}
                        {devOtp && (
                            <View style={styles.devOtpHint}>
                                <Text style={styles.devOtpText}>Dev OTP: {devOtp}</Text>
                            </View>
                        )}

                        {/* Resend */}
                        <View style={styles.resendRow}>
                            <Text style={styles.resendLabel}>Didn't receive the code?</Text>
                            <TouchableOpacity
                                onPress={handleResend}
                                disabled={resendTimer > 0 || isLoading}
                            >
                                <Text style={[styles.resendBtn, resendTimer > 0 && styles.resendDisabled]}>
                                    {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity
                            style={[styles.primaryBtn, isLoading && styles.btnDisabled]}
                            onPress={handleVerifyOTP}
                            disabled={isLoading}
                            activeOpacity={0.8}
                        >
                            <ShieldCheck size={20} color={COLORS.backgroundDark} />
                            <Text style={styles.primaryBtnText}>
                                {isLoading ? 'Verifying...' : 'Verify OTP'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                );

            case 'newPassword':
                return (
                    <View style={styles.stepContainer}>
                        <View style={styles.inputWrapper}>
                            <View style={styles.inputIcon}>
                                <Lock size={18} color={COLORS.primary} />
                            </View>
                            <TextInput
                                style={styles.input}
                                placeholder="New Password (min 8 chars)"
                                placeholderTextColor={COLORS.slate400}
                                value={newPassword}
                                onChangeText={setNewPassword}
                                secureTextEntry={!showPassword}
                                autoFocus
                            />
                            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(!showPassword)}>
                                {showPassword ? <EyeOff size={18} color={COLORS.slate400} /> : <Eye size={18} color={COLORS.slate400} />}
                            </TouchableOpacity>
                        </View>

                        <View style={styles.inputWrapper}>
                            <View style={styles.inputIcon}>
                                <Lock size={18} color={COLORS.primary} />
                            </View>
                            <TextInput
                                style={styles.input}
                                placeholder="Confirm Password"
                                placeholderTextColor={COLORS.slate400}
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry={!showPassword}
                            />
                        </View>

                        {/* Password match indicator */}
                        {confirmPassword.length > 0 && (
                            <View style={styles.matchRow}>
                                <View style={[styles.matchDot, newPassword === confirmPassword ? styles.matchSuccess : styles.matchError]} />
                                <Text style={[styles.matchText, newPassword === confirmPassword ? { color: COLORS.success } : { color: COLORS.error }]}>
                                    {newPassword === confirmPassword ? 'Passwords match' : 'Passwords do not match'}
                                </Text>
                            </View>
                        )}

                        <TouchableOpacity
                            style={[styles.primaryBtn, isLoading && styles.btnDisabled]}
                            onPress={handleResetPassword}
                            disabled={isLoading}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.primaryBtnText}>
                                {isLoading ? 'Resetting...' : 'Reset Password'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                );
        }
    };

    // Step indicator
    const steps: Step[] = ['identifier', 'otp', 'newPassword'];
    const currentStepIndex = steps.indexOf(step);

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
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity
                            style={styles.backBtn}
                            onPress={() => {
                                if (step === 'identifier') {
                                    goBack ? goBack() : setCurrentScreen('Login');
                                } else if (step === 'otp') {
                                    animateTransition(() => setStep('identifier'));
                                } else {
                                    animateTransition(() => setStep('otp'));
                                }
                            }}
                        >
                            <ArrowLeft color={COLORS.white} size={24} />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Reset Password</Text>
                        <View style={{ width: 40 }} />
                    </View>

                    <KeyboardAvoidingView
                        style={{ flex: 1 }}
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    >
                        <ScrollView
                            contentContainerStyle={styles.scrollContent}
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                        >
                            {/* Step Progress */}
                            <View style={styles.progressContainer}>
                                {steps.map((s, i) => (
                                    <React.Fragment key={s}>
                                        <View style={[styles.progressDot, i <= currentStepIndex && styles.progressDotActive]}>
                                            <Text style={[styles.progressNum, i <= currentStepIndex && styles.progressNumActive]}>
                                                {i + 1}
                                            </Text>
                                        </View>
                                        {i < steps.length - 1 && (
                                            <View style={[styles.progressLine, i < currentStepIndex && styles.progressLineActive]} />
                                        )}
                                    </React.Fragment>
                                ))}
                            </View>

                            {/* Glass Card */}
                            <Animated.View style={[
                                styles.glassCard,
                                { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
                            ]}>
                                <Text style={styles.stepTitle}>{getStepTitle()}</Text>
                                <Text style={styles.stepSubtitle}>{getStepSubtitle()}</Text>

                                {renderStep()}
                            </Animated.View>

                            {/* Back to login */}
                            <TouchableOpacity
                                style={styles.loginLink}
                                onPress={() => setCurrentScreen('Login')}
                            >
                                <Text style={styles.loginLinkText}>
                                    Remember your password? <Text style={{ color: COLORS.primary, fontWeight: '800' }}>Log In</Text>
                                </Text>
                            </TouchableOpacity>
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
        backgroundColor: 'rgba(16, 28, 34, 0.85)',
    },
    safeArea: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: COLORS.white,
        letterSpacing: -0.3,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 24,
        paddingBottom: 40,
        maxWidth: 480,
        alignSelf: 'center',
        width: '100%',
    },
    // Progress
    progressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 32,
        marginTop: 8,
    },
    progressDot: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    progressDotActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    progressNum: {
        fontSize: 13,
        fontWeight: '800',
        color: COLORS.slate400,
    },
    progressNumActive: {
        color: COLORS.backgroundDark,
    },
    progressLine: {
        width: 40,
        height: 2,
        backgroundColor: 'rgba(255,255,255,0.1)',
        marginHorizontal: 4,
    },
    progressLineActive: {
        backgroundColor: COLORS.primary,
    },
    // Glass Card
    glassCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        borderRadius: 28,
        padding: 28,
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    stepTitle: {
        fontSize: 26,
        fontWeight: '900',
        color: COLORS.white,
        letterSpacing: -1,
        marginBottom: 8,
    },
    stepSubtitle: {
        fontSize: 14,
        color: COLORS.slate400,
        lineHeight: 20,
        marginBottom: 28,
    },
    stepContainer: {
        gap: 16,
    },
    // Toggle
    toggleRow: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 8,
    },
    toggleBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    toggleBtnActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    toggleText: {
        fontSize: 14,
        fontWeight: '700',
        color: COLORS.slate400,
    },
    toggleTextActive: {
        color: COLORS.backgroundDark,
    },
    // Input
    inputWrapper: {
        width: '100%',
        height: 58,
        backgroundColor: 'rgba(0, 0, 0, 0.25)',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        flexDirection: 'row',
        alignItems: 'center',
    },
    inputIcon: {
        width: 48,
        alignItems: 'center',
        justifyContent: 'center',
    },
    input: {
        flex: 1,
        paddingRight: 16,
        color: COLORS.white,
        fontSize: 15,
        fontWeight: '600',
    },
    eyeBtn: {
        padding: 12,
    },
    // OTP
    otpContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
    },
    otpBox: {
        flex: 1,
        height: 56,
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.1)',
        textAlign: 'center',
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.white,
    },
    otpBoxFilled: {
        borderColor: COLORS.primary,
        backgroundColor: 'rgba(43, 173, 238, 0.08)',
    },
    devOtpHint: {
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        borderRadius: 10,
        padding: 10,
        borderWidth: 1,
        borderColor: 'rgba(34, 197, 94, 0.3)',
    },
    devOtpText: {
        color: COLORS.success,
        fontSize: 13,
        fontWeight: '700',
        textAlign: 'center',
    },
    // Resend
    resendRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    resendLabel: {
        fontSize: 13,
        color: COLORS.slate400,
    },
    resendBtn: {
        fontSize: 13,
        fontWeight: '700',
        color: COLORS.primary,
    },
    resendDisabled: {
        color: COLORS.slate400,
    },
    // Password match
    matchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    matchDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    matchSuccess: {
        backgroundColor: COLORS.success,
    },
    matchError: {
        backgroundColor: COLORS.error,
    },
    matchText: {
        fontSize: 12,
        fontWeight: '600',
    },
    // Button
    primaryBtn: {
        width: '100%',
        height: 58,
        backgroundColor: COLORS.primary,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        marginTop: 8,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
    btnDisabled: {
        opacity: 0.6,
    },
    primaryBtnText: {
        color: COLORS.backgroundDark,
        fontSize: 16,
        fontWeight: '800',
    },
    // Login link
    loginLink: {
        marginTop: 24,
        alignItems: 'center',
    },
    loginLinkText: {
        color: COLORS.slate400,
        fontSize: 14,
        fontWeight: '600',
    },
});
