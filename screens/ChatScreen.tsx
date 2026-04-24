import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    View, Text, ScrollView, Image, TouchableOpacity, TextInput, StyleSheet,
    KeyboardAvoidingView, Platform, SafeAreaView, StatusBar, ActivityIndicator,
    Linking, Alert, Dimensions, Animated
} from 'react-native';
import {
    ChevronLeft, Plus, Send, CheckCheck,
    Calendar, MapPin, MoreHorizontal, Image as ImageIcon,
    Info, Phone
} from 'lucide-react-native';
import { COLORS, MOCK_CHAT_MESSAGES, MOCK_USER_ARJUN } from '../constants';
import { NavigationProps } from '../types';
import { messageService, Message } from '../services/messageService';
import { useAuth } from '../context/AuthContext';
import { locationService } from '../services/locationService';
import { uploadService } from '../services/uploadService';

const { width } = Dimensions.get('window');

export default function ChatScreen({ setCurrentScreen, selectedConversation, goBack }: NavigationProps) {
    const [messageText, setMessageText] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [useMock, setUseMock] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const scrollViewRef = useRef<ScrollView>(null);
    const { user } = useAuth();

    const fadeAnim = useRef(new Animated.Value(0)).current;

    const chatUser = selectedConversation?.user || MOCK_USER_ARJUN;
    const chatItem = selectedConversation?.item || { title: 'Item', image: MOCK_USER_ARJUN.avatar };
    const conversationId = selectedConversation?.id;

    useEffect(() => {
        loadMessages();
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
        }).start();
    }, [conversationId]);

    const loadMessages = async () => {
        if (!conversationId) {
            setUseMock(true);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const data = await messageService.getConversation(conversationId);
            setUseMock(false);
            if (data.messages && data.messages.length > 0) {
                setMessages(data.messages);
                await messageService.markAsRead(conversationId);
            } else {
                setMessages([]);
            }
        } catch (error) {
            console.error('Error loading messages:', error);
            setUseMock(true);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSend = async () => {
        if (!messageText.trim()) return;

        if (conversationId) {
            setIsSending(true);
            try {
                const newMsg = await messageService.sendMessage(conversationId, messageText.trim());
                setMessages(prev => [...prev, newMsg]);
                setMessageText('');
                setUseMock(false);
                setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
            } catch (error) {
                console.error('Error sending message:', error);
            } finally {
                setIsSending(false);
            }
        } else {
            setMessageText('');
        }
    };

    const handleSendImage = async () => {
        if (!conversationId) {
            Alert.alert('Error', 'Cannot send image in this conversation.');
            return;
        }

        try {
            const imageUri = await uploadService.pickImage();
            if (!imageUri) return;

            setIsSending(true);

            // Upload image to Cloudinary
            const uploadResult = await uploadService.uploadImage(imageUri);
            if (!uploadResult) {
                Alert.alert('Error', 'Failed to upload image.');
                setIsSending(false);
                return;
            }

            // Send message with image attachment
            const newMsg = await messageService.sendMessage(conversationId, '', {
                type: 'IMAGE',
                attachmentUrl: uploadResult.url,
            });
            setMessages(prev => [...prev, newMsg]);
            setUseMock(false);
            setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
        } catch (error) {
            console.error('Error sending image:', error);
            Alert.alert('Error', 'Failed to send image.');
        } finally {
            setIsSending(false);
        }
    };

    const handleSendLocation = async () => {
        if (!conversationId) {
            Alert.alert('Error', 'Cannot send location in this conversation.');
            return;
        }

        setIsSending(true);
        try {
            const hasPermission = await locationService.requestPermission();
            if (!hasPermission) {
                Alert.alert(
                    'Location Permission Required',
                    'Please enable location access in your device settings to share your location.',
                    [{ text: 'OK' }]
                );
                setIsSending(false);
                return;
            }

            const location = await locationService.getCurrentLocation();
            if (!location) {
                Alert.alert('Location Unavailable', 'Could not determine your current location.');
                setIsSending(false);
                return;
            }

            const content = JSON.stringify({
                latitude: location.latitude,
                longitude: location.longitude,
                address: location.address || 'Current Location',
            });

            const newMsg = await messageService.sendMessage(conversationId, content, { type: 'LOCATION' });
            setMessages(prev => [...prev, newMsg]);
            setUseMock(false);
            setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
        } catch (error: any) {
            console.error('Error sending location:', error);
            Alert.alert('Error', 'Failed to send location.');
        } finally {
            setIsSending(false);
        }
    };

    const renderMessage = (msg: any, isMe: boolean) => {
        const isLocation = msg.type === 'LOCATION';
        const isImage = !!msg.attachmentUrl || !!msg.image;

        let locData: any = {};
        if (isLocation) {
            try {
                locData = JSON.parse(msg.content || '');
            } catch {
                locData = { address: msg.content };
            }
        }

        return (
            <View key={msg.id} style={[styles.messageWrapper, isMe && styles.messageWrapperSent]}>
                {!isMe && (
                    <Image source={{ uri: chatUser.avatar || 'https://via.placeholder.com/32' }} style={styles.miniAvatar} />
                )}

                <View style={[styles.bubbleContainer, isMe && styles.bubbleContainerSent]}>
                    <View style={[
                        styles.bubble,
                        isMe ? styles.bubbleSent : styles.bubbleReceived,
                        isLocation && styles.locationBubble,
                        isImage && styles.imageBubble
                    ]}>
                        {isLocation ? (
                            <TouchableOpacity
                                onPress={() => {
                                    if (locData.latitude && locData.longitude) {
                                        const url = Platform.OS === 'ios'
                                            ? `maps:0,0?q=${locData.latitude},${locData.longitude}`
                                            : `geo:${locData.latitude},${locData.longitude}?q=${locData.latitude},${locData.longitude}`;
                                        Linking.openURL(url).catch(() => {
                                            Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${locData.latitude},${locData.longitude}`);
                                        });
                                    }
                                }}
                                activeOpacity={0.8}
                            >
                                <View style={styles.locHeader}>
                                    <View style={[styles.locIconContainer, isMe && styles.locIconContainerSent]}>
                                        <MapPin color={isMe ? COLORS.primary : '#fff'} size={18} />
                                    </View>
                                    <View>
                                        <Text style={[styles.locTitle, isMe && styles.locTitleSent]}>Shared Location</Text>
                                        <Text style={[styles.locAddress, isMe && styles.locAddressSent]} numberOfLines={1}>
                                            {locData.address || 'Current Location'}
                                        </Text>
                                    </View>
                                </View>
                            </TouchableOpacity>
                        ) : isImage ? (
                            <View>
                                <Image source={{ uri: msg.attachmentUrl || msg.image }} style={styles.messageImage} resizeMode="cover" />
                                {msg.content ? <Text style={[styles.messageText, isMe && styles.messageTextSent, { marginTop: 8 }]}>{msg.content}</Text> : null}
                            </View>
                        ) : (
                            <Text style={[styles.messageText, isMe && styles.messageTextSent]}>
                                {msg.content || msg.text}
                            </Text>
                        )}
                    </View>

                    <View style={[styles.msgInfo, isMe && styles.msgInfoSent]}>
                        <Text style={styles.msgTime}>
                            {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : msg.timestamp}
                        </Text>
                        {isMe && (
                            <CheckCheck color={msg.isRead || msg.read ? COLORS.primary : COLORS.slate400} size={14} />
                        )}
                    </View>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" />

            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                <SafeAreaView style={styles.flex}>
                    {/* Floating Glass Header */}
                    <View style={styles.header}>
                        <View style={styles.headerContent}>
                            <TouchableOpacity onPress={() => goBack ? goBack() : setCurrentScreen('Messages')} style={styles.backBtn}>
                                <ChevronLeft color="#fff" size={24} />
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.userProfileBtn} activeOpacity={0.7} onPress={() => { }}>
                                <Image source={{ uri: chatUser.avatar || 'https://via.placeholder.com/40' }} style={styles.headerAvatar} />
                                <View style={styles.headerUserInfo}>
                                    <Text style={styles.headerName} numberOfLines={1}>{chatUser.name}</Text>
                                </View>
                            </TouchableOpacity>

                            <View style={styles.headerActions}>
                                <TouchableOpacity style={styles.actionBtn}><MoreHorizontal color="#fff" size={20} /></TouchableOpacity>
                            </View>
                        </View>

                    </View>

                    {/* Chat Messages */}
                    {isLoading ? (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color={COLORS.primary} />
                        </View>
                    ) : (
                        <ScrollView
                            ref={scrollViewRef}
                            style={styles.chatArea}
                            contentContainerStyle={styles.chatContent}
                            showsVerticalScrollIndicator={false}
                            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
                        >
                            <View style={styles.dateBadge}>
                                <Text style={styles.dateBadgeText}>TODAY</Text>
                            </View>

                            <Animated.View style={{ opacity: fadeAnim }}>
                                {useMock
                                    ? MOCK_CHAT_MESSAGES.map(msg => renderMessage(msg, msg.senderId === 'me'))
                                    : messages.map(msg => renderMessage(msg, msg.senderId === user?.id))
                                }
                            </Animated.View>
                        </ScrollView>
                    )}

                    {/* Premium Input Bar */}
                    <View style={styles.inputContainer}>
                        <View style={styles.inputGlass}>
                            <TouchableOpacity style={styles.inputActionBtn} onPress={handleSendLocation} disabled={isSending}>
                                <MapPin color={COLORS.primary} size={22} />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.inputActionBtn} onPress={handleSendImage} disabled={isSending}>
                                <ImageIcon color={COLORS.primary} size={22} />
                            </TouchableOpacity>
                            <TextInput
                                style={[styles.textInput, { maxHeight: 100 }]}
                                placeholder="Message..."
                                placeholderTextColor="rgba(255, 255, 255, 0.4)"
                                value={messageText}
                                onChangeText={setMessageText}
                                multiline
                            />
                            <TouchableOpacity
                                style={[styles.sendBtn, !messageText.trim() && styles.sendBtnDisabled]}
                                onPress={handleSend}
                                disabled={isSending || !messageText.trim()}
                            >
                                {isSending ? (
                                    <ActivityIndicator size="small" color={COLORS.backgroundDark} />
                                ) : (
                                    <Send color={COLORS.backgroundDark} size={20} />
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </SafeAreaView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.backgroundDark },
    flex: { flex: 1 },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    /* Header */
    header: {
        backgroundColor: 'rgba(16, 28, 34, 0.98)',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
        zIndex: 10,
        paddingTop: Platform.OS === 'ios' ? 0 : 0, // Handled by SafeAreaView
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    userProfileBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    headerAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    headerUserInfo: {
        flex: 1,
    },
    headerName: {
        fontSize: 17,
        fontWeight: '800',
        color: '#fff',
        letterSpacing: -0.3,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 2,
    },
    onlineDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#22c55e',
        borderWidth: 1.5,
        borderColor: COLORS.backgroundDark,
    },
    statusText: {
        fontSize: 12,
        color: '#22c55e',
        fontWeight: '600',
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    actionBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        alignItems: 'center',
        justifyContent: 'center',
    },



    /* Chat Area */
    chatArea: { flex: 1 },
    chatContent: { padding: 16, paddingBottom: 32 },
    dateBadge: { alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, marginBottom: 24 },
    dateBadgeText: { fontSize: 10, fontWeight: '800', color: COLORS.slate400, letterSpacing: 1 },

    messageWrapper: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 20, gap: 10 },
    messageWrapperSent: { justifyContent: 'flex-end', flexDirection: 'row' },
    miniAvatar: { width: 30, height: 30, borderRadius: 15 },

    bubbleContainer: { maxWidth: '80%', alignItems: 'flex-start' },
    bubbleContainerSent: { alignItems: 'flex-end' },
    bubble: { borderRadius: 20, padding: 14, paddingHorizontal: 18 },
    bubbleReceived: {
        backgroundColor: '#1e293b',
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
    },
    bubbleSent: {
        backgroundColor: COLORS.primary,
        borderBottomRightRadius: 4,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },

    messageText: { fontSize: 15, color: '#fff', lineHeight: 22 },
    messageTextSent: { color: COLORS.backgroundDark, fontWeight: '500' },

    msgInfo: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, paddingHorizontal: 6 },
    msgInfoSent: { flexDirection: 'row-reverse' },
    msgTime: { fontSize: 10, color: COLORS.slate400, fontWeight: '500' },

    /* Attachment Variations */
    imageBubble: { padding: 4, borderRadius: 20 },
    messageImage: { width: width * 0.65, height: width * 0.5, borderRadius: 16 },

    locationBubble: { minWidth: width * 0.6, padding: 12 },
    locHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    locIconContainer: {
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.1)',
        alignItems: 'center', justifyContent: 'center'
    },
    locIconContainerSent: { backgroundColor: 'rgba(16, 28, 34, 0.15)' },
    locTitle: { fontSize: 14, fontWeight: '800', color: '#fff' },
    locTitleSent: { color: COLORS.backgroundDark },
    locAddress: { fontSize: 11, color: COLORS.slate400, marginTop: 2 },
    locAddressSent: { color: 'rgba(16, 28, 34, 0.6)' },

    /* Input Bar */
    inputContainer: { padding: 16, paddingBottom: Platform.OS === 'ios' ? 32 : 16 },
    inputGlass: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: 'rgba(30, 41, 59, 0.8)', padding: 6, borderRadius: 28,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
        shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20,
    },
    inputActionBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    textInput: { flex: 1, color: '#fff', fontSize: 15, fontWeight: '500', paddingHorizontal: 4 },
    sendBtn: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primary,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: COLORS.primary, shadowOpacity: 0.3, shadowRadius: 5
    },
    sendBtnDisabled: { backgroundColor: COLORS.slate800, opacity: 0.5 },
});
