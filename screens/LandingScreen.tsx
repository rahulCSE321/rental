import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    ImageBackground,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    Animated,
    StatusBar,
    Platform,
    SafeAreaView,
} from 'react-native';
import { ArrowRight, Star, Camera, Car, Home, Smartphone, Watch, Bike, LayoutGrid } from 'lucide-react-native';
import { COLORS } from '../constants';
import { NavigationProps } from '../types';
import RentQarLogo from '../components/RentQarLogo';

const { width, height } = Dimensions.get('window');

export default function LandingScreen({ setCurrentScreen }: NavigationProps) {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 1000,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                friction: 8,
                tension: 40,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            {/* Background Image */}
            <ImageBackground
                source={require('../assets/authScreen/auth_background_v2.png')}
                style={styles.backgroundImage}
                resizeMode="cover"
            >
                {/* Dynamic Overlay */}
                <View style={styles.overlay}>
                    <SafeAreaView style={{ flex: 1 }}>
                        {/* Main Content */}
                        <View style={styles.contentContainer}>

                            {/* Brand Header */}
                            <Animated.View style={[styles.headerContainer, { opacity: fadeAnim }]}>
                                <RentQarLogo width={140} height={30} />
                                {/* <View style={styles.badge}>
                                    <Star size={10} color="#FFD700" fill="#FFD700" />
                                    <Text style={styles.badgeText}>Elite Marketplace</Text>
                                </View> */}
                            </Animated.View>

                            <View style={{ flex: 1, justifyContent: 'center' }}>
                                {/* Hero Text */}
                                <Animated.View style={[styles.heroTextContainer, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                                    <Text style={styles.heroTitle}>
                                        Don't Buy,{'\n'}
                                        Just <Text style={styles.highlightText}>Rent It.</Text>
                                    </Text>
                                    <Text style={styles.subtitle}>
                                        The most trusted community marketplace for renting anything you need. Fast, safe, and sustainable.
                                    </Text>
                                </Animated.View>

                                {/* Categories Grid - Visual representation of Marketplace */}
                                <Animated.View style={[styles.categoriesContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                                    <View style={styles.categoryRow}>
                                        <View style={styles.categoryItem}><Camera size={24} color={COLORS.primary} /><Text style={styles.categoryLabel}>Gear</Text></View>
                                        <View style={styles.categoryItem}><Car size={24} color={COLORS.primary} /><Text style={styles.categoryLabel}>Mobility</Text></View>
                                        <View style={styles.categoryItem}><Home size={24} color={COLORS.primary} /><Text style={styles.categoryLabel}>Stays</Text></View>
                                    </View>
                                    <View style={styles.categoryRow}>
                                        <View style={styles.categoryItem}><Smartphone size={24} color={COLORS.primary} /><Text style={styles.categoryLabel}>Tech</Text></View>
                                        <View style={styles.categoryItem}><Bike size={24} color={COLORS.primary} /><Text style={styles.categoryLabel}>Sport</Text></View>
                                        <View style={styles.categoryItem}><LayoutGrid size={24} color={COLORS.primary} /><Text style={styles.categoryLabel}>More</Text></View>
                                    </View>
                                </Animated.View>
                            </View>

                            {/* Actions */}
                            <Animated.View style={[styles.actionContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                                <TouchableOpacity
                                    style={styles.primaryButton}
                                    activeOpacity={0.8}
                                    onPress={() => setCurrentScreen('Signup')}
                                >
                                    <Text style={styles.primaryButtonText}>Get Started</Text>
                                    <ArrowRight color={COLORS.backgroundDark} size={20} strokeWidth={2.5} />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.secondaryButton}
                                    activeOpacity={0.6}
                                    onPress={() => setCurrentScreen('Login')}
                                >
                                    <Text style={styles.secondaryButtonText}>Have an account? <Text style={styles.loginLink}>Log In</Text></Text>
                                </TouchableOpacity>
                            </Animated.View>

                        </View>
                    </SafeAreaView>
                </View>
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
        width: width,
        height: height,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(16, 28, 34, 0.65)',
    },
    contentContainer: {
        flex: 1,
        paddingHorizontal: 28,
        paddingTop: 20,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    },
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 30,
    },
    brandTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: '#fff',
        letterSpacing: -1,
    },
    brandQar: {
        color: COLORS.primary,
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(43, 173, 238, 0.2)',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(43, 173, 238, 0.3)',
    },
    badgeText: {
        color: COLORS.primary,
        fontSize: 10,
        fontWeight: '800',
        marginLeft: 5,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    heroTextContainer: {
        marginBottom: 30,
    },
    heroTitle: {
        fontSize: 44,
        fontWeight: '900',
        color: '#fff',
        lineHeight: 52,
        letterSpacing: -1.5,
        marginBottom: 16,
    },
    highlightText: {
        color: COLORS.primary,
    },
    subtitle: {
        fontSize: 15,
        color: 'rgba(255, 255, 255, 0.7)',
        lineHeight: 22,
        fontWeight: '500',
        maxWidth: '85%',
    },
    categoriesContainer: {
        marginBottom: 40,
        gap: 12,
    },
    categoryRow: {
        flexDirection: 'row',
        gap: 12,
    },
    categoryItem: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 20,
        padding: 16,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        gap: 8,
    },
    categoryLabel: {
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: 11,
        fontWeight: '700',
    },
    actionContainer: {
        gap: 12,
    },
    primaryButton: {
        backgroundColor: COLORS.primary,
        height: 60,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 15,
        elevation: 10,
    },
    primaryButtonText: {
        color: COLORS.backgroundDark,
        fontSize: 18,
        fontWeight: '800',
        marginRight: 10,
    },
    secondaryButton: {
        alignItems: 'center',
        paddingVertical: 10,
    },
    secondaryButtonText: {
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: 14,
        fontWeight: '600',
    },
    loginLink: {
        color: '#fff',
        fontWeight: '800',
    },
});
