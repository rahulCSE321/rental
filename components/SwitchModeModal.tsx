import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Dimensions, Platform } from 'react-native';
import { ShoppingBag, Store, Check, Settings, LogOut } from 'lucide-react-native';
import { COLORS } from '../constants';

interface SwitchModeModalProps {
    visible: boolean;
    onClose: () => void;
    currentRole: 'lister' | 'buyer';
    onSelectRole: (role: 'lister' | 'buyer') => void;
    onLogout: () => void;
}

const { width } = Dimensions.get('window');

export default function SwitchModeModal({
    visible,
    onClose,
    currentRole,
    onSelectRole,
    onLogout
}: SwitchModeModalProps) {

    return (
        <Modal
            transparent
            visible={visible}
            animationType="slide"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={styles.overlay}
                activeOpacity={1}
                onPress={onClose}
            >
                <View style={styles.modalContent}>
                    <View style={styles.dragHandleContainer}>
                        <View style={styles.dragHandle} />
                    </View>

                    <View style={styles.content}>
                        <Text style={styles.title}>Switch Mode</Text>

                        <View style={styles.cardContainer}>
                            {/* Renting Mode Card */}
                            <TouchableOpacity
                                style={[
                                    styles.card,
                                    currentRole === 'buyer' && styles.cardSelected,
                                    currentRole === 'buyer' ? { backgroundColor: COLORS.cardDark } : { backgroundColor: 'transparent' } // Visual distinction logic
                                ]}
                                onPress={() => onSelectRole('buyer')}
                                activeOpacity={0.9}
                            >
                                <View style={[
                                    styles.iconBox,
                                    { backgroundColor: 'rgba(43, 173, 238, 0.1)' }
                                ]}>
                                    <ShoppingBag color={COLORS.primary} size={28} />
                                </View>

                                <View style={styles.textContainer}>
                                    <Text style={styles.modeTitle}>Renting Mode</Text>
                                    <Text style={styles.modeSubtitle}>Find your next rental</Text>
                                </View>

                                {currentRole === 'buyer' ? (
                                    <View style={styles.checkCircle}>
                                        <Check color="#fff" size={16} strokeWidth={3} />
                                    </View>
                                ) : (
                                    <View style={styles.emptyCircle} />
                                )}
                            </TouchableOpacity>

                            {/* Lending Mode Card */}
                            <TouchableOpacity
                                style={[
                                    styles.card,
                                    currentRole === 'lister' && styles.cardSelected,
                                    currentRole === 'lister' ? { backgroundColor: COLORS.cardDark } : { backgroundColor: 'transparent' }
                                ]}
                                onPress={() => onSelectRole('lister')}
                                activeOpacity={0.9}
                            >
                                <View style={[
                                    styles.iconBox,
                                    { backgroundColor: 'rgba(255, 255, 255, 0.05)' }
                                ]}>
                                    <Store color={COLORS.slate400} size={28} />
                                </View>

                                <View style={styles.textContainer}>
                                    <Text style={styles.modeTitle}>Lending Mode</Text>
                                    <Text style={styles.modeSubtitle}>Manage your items & earnings</Text>
                                </View>

                                {currentRole === 'lister' ? (
                                    <View style={styles.checkCircle}>
                                        <Check color="#fff" size={16} strokeWidth={3} />
                                    </View>
                                ) : (
                                    <View style={styles.emptyCircle} />
                                )}
                            </TouchableOpacity>
                        </View>

                        {/* Menu Options */}
                        <View style={styles.menuContainer}>
                            <TouchableOpacity style={styles.menuItem}>
                                <Settings color={COLORS.slate400} size={24} />
                                <Text style={styles.menuText}>Account Settings</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.menuItem}
                                onPress={onLogout}
                            >
                                <LogOut color="#ef4444" size={24} />
                                <Text style={[styles.menuText, { color: '#ef4444' }]}>Log Out</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#1a2730', // bg-[#1a2730] from design
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)',
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
        paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    },
    dragHandleContainer: {
        alignItems: 'center',
        paddingVertical: 12,
    },
    dragHandle: {
        width: 48,
        height: 6,
        backgroundColor: '#334155', // slate-700
        borderRadius: 3,
    },
    content: {
        paddingHorizontal: 24,
        paddingTop: 8,
        paddingBottom: 20,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 24,
    },
    cardContainer: {
        gap: 12,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: 'transparent', // Default no border
    },
    cardSelected: {
        backgroundColor: '#233c48', // dark:bg-[#233c48]
        borderColor: COLORS.primary,
    },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    textContainer: {
        flex: 1,
    },
    modeTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 2,
    },
    modeSubtitle: {
        fontSize: 12,
        color: '#94a3b8', // slate-400 equivalent approx
    },
    checkCircle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyCircle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#334155',
    },
    menuContainer: {
        marginTop: 32,
        paddingTop: 24,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)', // border-slate-800
        gap: 20,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 8,
    },
    menuText: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.slate400,
    },
});
