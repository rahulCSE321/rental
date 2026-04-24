import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, ScrollView, Image, TouchableOpacity, StyleSheet,
    SafeAreaView, Platform, StatusBar, ActivityIndicator, RefreshControl,
    TextInput
} from 'react-native';
import {
    ChevronLeft, Search, Edit3, MessageCircle,
    Filter, MoreHorizontal, User
} from 'lucide-react-native';
import { COLORS, MOCK_CONVERSATIONS } from '../constants';
import { NavigationProps, Conversation } from '../types';
import { messageService, ConversationItem } from '../services/messageService';

export default function MessagesScreen({ setCurrentScreen, setSelectedConversation }: NavigationProps) {
    const [conversations, setConversations] = useState<ConversationItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [useMock, setUseMock] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        loadConversations();
    }, []);

    const loadConversations = async () => {
        setIsLoading(true);
        try {
            const result = await messageService.getConversations();
            const seen = new Set<string>();
            const grouped = (result.conversations || []).filter((c: any) => {
                const otherUserId = c.otherUser?.id;
                if (!otherUserId || seen.has(otherUserId)) return false;
                seen.add(otherUserId);
                return true;
            });
            setConversations(grouped);
            setUseMock(false);
        } catch (error) {
            console.error('Error loading conversations:', error);
            setConversations([]);
            setUseMock(false);
        } finally {
            setIsLoading(false);
        }
    };

    const onRefresh = useCallback(async () => {
        setIsRefreshing(true);
        await loadConversations();
        setIsRefreshing(false);
    }, []);

    const handleConversationPress = (conversation: any) => {
        if (setSelectedConversation) {
            const mapped: Conversation = {
                id: conversation.id,
                user: {
                    id: conversation.otherUser?.id || conversation.user?.id || '',
                    name: conversation.otherUser?.firstName
                        ? `${conversation.otherUser.firstName} ${conversation.otherUser.lastName}`
                        : conversation.user?.name || 'User',
                    avatar: conversation.otherUser?.avatar || conversation.user?.avatar || 'https://via.placeholder.com/56',
                },
                lastMessage: conversation.lastMessageText || conversation.lastMessage || '',
                timestamp: conversation.lastMessageAt
                    ? new Date(conversation.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : conversation.timestamp || '',
                unread: conversation.unreadCount > 0 || conversation.unread || false,
                online: false,
                item: {
                    id: conversation.listingId || conversation.item?.id || '',
                    title: conversation.listing?.title || conversation.item?.title || '',
                    image: conversation.listing?.images?.[0]?.url || conversation.item?.image || 'https://via.placeholder.com/48',
                },
            };
            setSelectedConversation(mapped);
        }
        setCurrentScreen('Chat');
    };

    const displayConversations = useMock ? (MOCK_CONVERSATIONS as any[]) : (conversations as any[]);
    const filteredConversations = displayConversations.filter(c => {
        const name = useMock
            ? c.user?.name || ''
            : `${c.otherUser?.firstName || ''} ${c.otherUser?.lastName || ''}`;
        return name.toLowerCase().includes(searchQuery.toLowerCase());
    });

    const renderConversationRow = (conversation: any, index: number) => {
        const isApiData = !useMock;
        const userName = isApiData
            ? `${conversation.otherUser?.firstName || ''} ${conversation.otherUser?.lastName || ''}`.trim() || 'User'
            : conversation.user.name;
        const userAvatar = isApiData ? (conversation.otherUser?.avatar || 'https://via.placeholder.com/56') : conversation.user.avatar;
        const lastMsg = isApiData ? (conversation.lastMessageText || '') : conversation.lastMessage;
        const timestamp = isApiData
            ? (conversation.lastMessageAt ? new Date(conversation.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '')
            : conversation.timestamp;
        const unread = isApiData ? (conversation.unreadCount > 0) : conversation.unread;
        const unreadCount = isApiData ? (conversation.unreadCount || 0) : 0;
        const itemImage = isApiData ? (conversation.listing?.images?.[0]?.url || 'https://via.placeholder.com/48') : conversation.item.image;

        return (
            <TouchableOpacity
                key={conversation.id || index}
                style={[styles.messageRow, unread && styles.messageRowUnread]}
                onPress={() => handleConversationPress(conversation)}
                activeOpacity={0.7}
            >
                <View style={styles.avatarWrapper}>
                    <View style={[styles.avatarGlow, unread && styles.avatarGlowActive]}>
                        <Image source={{ uri: userAvatar }} style={styles.avatar} />
                    </View>
                    <View style={[styles.statusIndicator, styles.statusOnline]} />
                </View>

                <View style={styles.messageMain}>
                    <View style={styles.messageHeader}>
                        <Text style={[styles.userName, unread && styles.userNameUnread]} numberOfLines={1}>
                            {userName}
                        </Text>
                        <Text style={[styles.timestamp, unread && styles.timestampUnread]}>{timestamp}</Text>
                    </View>

                    <View style={styles.messagePreviewRow}>
                        <Text style={[styles.lastMessage, unread && styles.lastMessageUnread]} numberOfLines={1}>
                            {lastMsg || 'No messages yet'}
                        </Text>
                        {unreadCount > 0 && (
                            <View style={styles.unreadBadge}>
                                <Text style={styles.unreadBadgeText}>{unreadCount}</Text>
                            </View>
                        )}
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            {/* Header Background Decor */}
            <View style={styles.headerDecor} />

            <SafeAreaView style={styles.safeContainer}>
                {/* Integrated Glass Header */}
                <View style={styles.headerWrapper}>
                    <View style={styles.headerTop}>
                        <TouchableOpacity
                            onPress={() => setCurrentScreen('Discovery')}
                            style={styles.iconBtn}
                        >
                            <ChevronLeft color="#fff" size={24} />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Messages</Text>
                        <TouchableOpacity style={styles.iconBtn}>
                            <MoreHorizontal color="#fff" size={24} />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.searchBarContainer}>
                        <View style={styles.glassSearch}>
                            <Search color={COLORS.slate400} size={18} />
                            <TextInput
                                placeholder="Search conversations..."
                                placeholderTextColor={COLORS.slate400}
                                style={styles.searchInput}
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                            />
                            {/* <TouchableOpacity style={styles.filterBtn}>
                                <Filter color={COLORS.primary} size={18} />
                            </TouchableOpacity> */}
                        </View>
                    </View>
                </View>

                {/* Message List */}
                {isLoading ? (
                    <View style={styles.centerContainer}>
                        <ActivityIndicator size="large" color={COLORS.primary} />
                    </View>
                ) : (
                    <ScrollView
                        style={styles.listContainer}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                        refreshControl={
                            <RefreshControl
                                refreshing={isRefreshing}
                                onRefresh={onRefresh}
                                tintColor={COLORS.primary}
                            />
                        }
                    >
                        {filteredConversations.length > 0 ? (
                            filteredConversations.map(renderConversationRow)
                        ) : (
                            <View style={styles.emptyContainer}>
                                <View style={styles.emptyIconCircle}>
                                    <MessageCircle color={COLORS.slate400} size={40} />
                                </View>
                                <Text style={styles.emptyTitle}>Your inbox is quiet</Text>
                                <Text style={styles.emptySubtext}>
                                    Conversations with listers will appear here once you message them.
                                </Text>
                                <TouchableOpacity
                                    style={styles.exploreBtn}
                                    onPress={() => setCurrentScreen('Discovery')}
                                >
                                    <Text style={styles.exploreBtnText}>Discover Items</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </ScrollView>
                )}

                {/* Floating Modern FAB */}
                {/* <TouchableOpacity style={styles.fab}>
                    <Edit3 color="#fff" size={24} />
                </TouchableOpacity> */}
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.backgroundDark },
    safeContainer: { flex: 1 },
    headerDecor: {
        position: 'absolute', top: 0, left: 0, right: 0, height: 220,
        backgroundColor: 'rgba(43, 173, 238, 0.03)',
        borderBottomLeftRadius: 60, borderBottomRightRadius: 60,
    },

    /* Integrated Header */
    headerWrapper: { paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 0 : 10 },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    iconBtn: {
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)'
    },
    headerTitle: { fontSize: 24, fontWeight: '900', color: '#fff', letterSpacing: -0.5 },

    searchBarContainer: { marginBottom: 20 },
    glassSearch: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(25, 43, 51, 0.8)',
        borderRadius: 20, paddingHorizontal: 16, height: 54, gap: 12,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10,
    },
    searchInput: { flex: 1, color: '#fff', fontSize: 15, fontWeight: '500' },
    filterBtn: { padding: 4 },

    /* Conversation List */
    listContainer: { flex: 1 },
    scrollContent: { paddingBottom: 120 },
    messageRow: {
        flexDirection: 'row', padding: 16, marginHorizontal: 20, marginBottom: 16,
        backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 24,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center', gap: 16
    },
    messageRowUnread: {
        backgroundColor: 'rgba(43, 173, 238, 0.05)',
        borderColor: 'rgba(43, 173, 238, 0.15)',
    },

    avatarWrapper: { position: 'relative' },
    avatarGlow: {
        width: 64, height: 64, borderRadius: 32, padding: 2,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center', justifyContent: 'center'
    },
    avatarGlowActive: { backgroundColor: 'rgba(43, 173, 238, 0.3)' },
    avatar: { width: 60, height: 60, borderRadius: 30 },
    statusIndicator: {
        position: 'absolute', bottom: 2, right: 2,
        width: 14, height: 14, borderRadius: 7,
        borderWidth: 2, borderColor: COLORS.backgroundDark
    },
    statusOnline: { backgroundColor: '#22c55e' },

    messageMain: { flex: 1 },
    messageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    userName: { fontSize: 16, fontWeight: '700', color: COLORS.slate400 },
    userNameUnread: { color: '#fff' },
    timestamp: { fontSize: 11, color: COLORS.slate400, fontWeight: '500' },
    timestampUnread: { color: COLORS.primary, fontWeight: '700' },

    messagePreviewRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    lastMessage: { flex: 1, fontSize: 14, color: COLORS.slate400, lineHeight: 18 },
    lastMessageUnread: { color: '#fff', fontWeight: 'bold' },
    unreadBadge: {
        backgroundColor: COLORS.primary, minWidth: 20, height: 20,
        borderRadius: 10, alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: 6
    },
    unreadBadgeText: { color: '#fff', fontSize: 10, fontWeight: '900' },



    /* Utils */
    centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    emptyContainer: { alignItems: 'center', paddingTop: 100, paddingHorizontal: 40 },
    emptyIconCircle: {
        width: 80, height: 80, borderRadius: 40,
        backgroundColor: 'rgba(255,255,255,0.03)',
        alignItems: 'center', justifyContent: 'center', marginBottom: 20
    },
    emptyTitle: { fontSize: 20, fontWeight: '900', color: '#fff', marginBottom: 8 },
    emptySubtext: { fontSize: 14, color: COLORS.slate400, textAlign: 'center', lineHeight: 22, marginBottom: 24 },
    exploreBtn: {
        backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12,
        borderRadius: 16, shadowColor: COLORS.primary, shadowOpacity: 0.3, shadowRadius: 10
    },
    exploreBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },

    fab: {
        position: 'absolute', bottom: 100, right: 24,
        width: 64, height: 64, borderRadius: 32,
        backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
        shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.4, shadowRadius: 15,
        elevation: 8, borderWidth: 2, borderColor: 'rgba(255,255,255,0.1)'
    },
});
