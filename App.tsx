import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { AuthProvider, useAuth } from './context/AuthContext';
import { COLORS } from './constants';
import { ScreenName, Item, Conversation } from './types';

// Screens
import LandingScreen from './screens/LandingScreen';
import LoginScreen from './screens/LoginScreen';
import SignupScreen from './screens/SignupScreen';
import ForgotPasswordScreen from './screens/ForgotPasswordScreen';
import DiscoveryScreen from './screens/DiscoveryScreen';
import ExploreScreen from './screens/ExploreScreen';
import ItemDetailsScreen from './screens/ItemDetailsScreen';
import CreateListingScreen from './screens/CreateListingScreen';
import DashboardScreen from './screens/DashboardScreen';
import UserProfileScreen from './screens/UserProfileScreen';
import BuyerProfileScreen from './screens/BuyerProfileScreen';
import MessagesScreen from './screens/MessagesScreen';
import ChatScreen from './screens/ChatScreen';
import EditListingScreen from './screens/EditListingScreen';

// Components
import BottomNav from './components/BottomNav';

import { messageService } from './services/messageService';

function AppContent() {
    const { isAuthenticated, isLoading, userRole, setUserRole } = useAuth();
    const [currentScreen, setCurrentScreen] = useState<ScreenName>('Landing');
    const [screenHistory, setScreenHistory] = useState<ScreenName[]>([]);
    const [selectedItem, setSelectedItem] = useState<Item | undefined>(undefined);
    const [viewingProfileId, setViewingProfileId] = useState<string | undefined>(undefined);
    const [selectedConversation, setSelectedConversation] = useState<Conversation | undefined>(undefined);
    const [editingListingId, setEditingListingId] = useState<string | undefined>(undefined);
    const [unreadMsgCount, setUnreadMsgCount] = useState(0);

    // Fetch unread count
    const fetchUnreadCount = async () => {
        if (isAuthenticated) {
            try {
                const data = await messageService.getUnreadCount();
                setUnreadMsgCount(data.data.count || 0);
            } catch (error) {
                console.error('Failed to fetch unread count:', error);
            }
        }
    };

    // Fetch on mount, auth change, and periodically
    useEffect(() => {
        if (isAuthenticated) {
            fetchUnreadCount();
            const interval = setInterval(fetchUnreadCount, 30000); // Poll every 30s
            return () => clearInterval(interval);
        } else {
            setUnreadMsgCount(0);
        }
    }, [isAuthenticated]);

    // Refresh when screen changes (e.g. coming back from chat)
    useEffect(() => {
        if (isAuthenticated) {
            fetchUnreadCount();
        }
    }, [currentScreen, isAuthenticated]);

    // Navigate to Discovery if authenticated, Landing if not
    useEffect(() => {
        if (!isLoading) {
            if (isAuthenticated && (currentScreen === 'Landing' || currentScreen === 'Login' || currentScreen === 'Signup' || currentScreen === 'ForgotPassword')) {
                setCurrentScreen('Discovery');
                setScreenHistory([]);
            } else if (!isAuthenticated && currentScreen !== 'Landing' && currentScreen !== 'Login' && currentScreen !== 'Signup' && currentScreen !== 'ForgotPassword') {
                setCurrentScreen('Landing');
                setScreenHistory([]);
            }
        }
    }, [isAuthenticated, isLoading]);

    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    const navigateTo = (screen: ScreenName) => {
        if (screen === currentScreen) return;
        setScreenHistory(prev => [...prev, currentScreen]);
        setCurrentScreen(screen);
    };

    const goBack = () => {
        setScreenHistory(prev => {
            const newHistory = [...prev];
            const lastScreen = newHistory.pop();
            if (lastScreen) {
                setCurrentScreen(lastScreen);
            } else {
                setCurrentScreen('Discovery');
            }
            return newHistory;
        });
    };

    const navigationProps = {
        currentScreen,
        setCurrentScreen: navigateTo,
        goBack,
        selectedItem,
        setSelectedItem,
        viewingProfileId,
        setViewingProfileId,
        selectedConversation,
        setSelectedConversation,
        userRole,
        setUserRole,
        editingListingId,
        setEditingListingId,
    };

    const handleBottomNavNavigate = (screen: ScreenName) => {
        setScreenHistory([]);
        if (screen === 'UserProfile') {
            // Show correct profile based on registered role
            if (userRole === 'lister') {
                setViewingProfileId(undefined); // Own profile
                setCurrentScreen('UserProfile');
            } else {
                setCurrentScreen('BuyerProfile');
            }
        } else {
            setCurrentScreen(screen);
        }
    };

    const renderScreen = () => {
        switch (currentScreen) {
            case 'Landing':
                return <LandingScreen {...navigationProps} />;
            case 'Login':
                return <LoginScreen {...navigationProps} />;
            case 'Signup':
                return <SignupScreen {...navigationProps} />;
            case 'ForgotPassword':
                return <ForgotPasswordScreen {...navigationProps} />;
            case 'Discovery':
                return <DiscoveryScreen {...navigationProps} />;
            case 'Explore':
                return <ExploreScreen {...navigationProps} />;
            case 'ItemDetails':
                return <ItemDetailsScreen {...navigationProps} />;
            case 'CreateListing':
                return <CreateListingScreen {...navigationProps} />;
            case 'EditListing':
                return <EditListingScreen {...navigationProps} />;
            case 'Dashboard':
                return <DashboardScreen {...navigationProps} />;
            case 'UserProfile':
                return <UserProfileScreen {...navigationProps} />;
            case 'BuyerProfile':
                return <BuyerProfileScreen {...navigationProps} />;
            case 'Messages':
                return <MessagesScreen {...navigationProps} />;
            case 'Chat':
                return <ChatScreen {...navigationProps} />;
            default:
                return <DiscoveryScreen {...navigationProps} />;
        }
    };

    // Screens where BottomNav should be visible
    const showBottomNav = ['Discovery', 'Explore', 'UserProfile', 'BuyerProfile', 'Messages'].includes(currentScreen);

    return (
        <View style={styles.container}>
            {renderScreen()}
            {showBottomNav && (
                <BottomNav
                    currentScreen={currentScreen}
                    onNavigate={handleBottomNavNavigate}
                    userRole={userRole}
                    unreadMsgCount={unreadMsgCount}
                />
            )}
        </View>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.backgroundDark,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.backgroundDark,
    },
});
