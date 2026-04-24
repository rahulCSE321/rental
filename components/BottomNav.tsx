import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Home, Compass, Plus, MessageSquare, User } from 'lucide-react-native';
import { COLORS } from '../constants';
import { ScreenName } from '../types';

interface BottomNavProps {
  currentScreen: ScreenName;
  onNavigate: (screen: ScreenName) => void;
  onLongPressProfile?: () => void;
  userRole: 'lister' | 'buyer';
  unreadMsgCount?: number;
}

export default function BottomNav({ currentScreen, onNavigate, onLongPressProfile, userRole, unreadMsgCount = 0 }: BottomNavProps) {
  // Allow rendering on mostly all main screens
  const visibleScreens = ['Discovery', 'UserProfile', 'BuyerProfile', 'Profile', 'Explore', 'Messages'];
  if (!visibleScreens.includes(currentScreen)) return null;

  const showAddListing = userRole === 'lister';

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.tab} onPress={() => onNavigate('Discovery')}>
        <Home color={currentScreen === 'Discovery' ? COLORS.primary : COLORS.slate400} size={28} />
        <Text style={[styles.label, { color: currentScreen === 'Discovery' ? COLORS.primary : COLORS.slate400 }]}>Home</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.tab} onPress={() => onNavigate('Explore')}>
        <Compass color={currentScreen === 'Explore' ? COLORS.primary : COLORS.slate400} size={28} />
        <Text style={[styles.label, { color: currentScreen === 'Explore' ? COLORS.primary : COLORS.slate400 }]}>Explore</Text>
      </TouchableOpacity>

      {/* Conditionally render Add Button */}
      {showAddListing && (
        <View style={styles.addWrapper}>
          <TouchableOpacity style={styles.addBtn} onPress={() => onNavigate('CreateListing')}>
            <Plus color={COLORS.backgroundDark} size={32} strokeWidth={3} />
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity style={styles.tab} onPress={() => onNavigate('Messages')}>
        <View>
          <MessageSquare color={currentScreen === 'Messages' ? COLORS.primary : COLORS.slate400} size={28} />
          {unreadMsgCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadMsgCount > 99 ? '99+' : unreadMsgCount}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.label, { color: currentScreen === 'Messages' ? COLORS.primary : COLORS.slate400 }]}>Messages</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.tab}
        onPress={() => onNavigate('UserProfile')}
        onLongPress={onLongPressProfile}
        delayLongPress={500}
      >
        <User color={['UserProfile', 'BuyerProfile', 'Profile'].includes(currentScreen) ? COLORS.primary : COLORS.slate400} size={28} />
        <Text style={[styles.label, { color: ['UserProfile', 'BuyerProfile', 'Profile'].includes(currentScreen) ? COLORS.primary : COLORS.slate400 }]}>Profile</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around', // changed from space-between for better centered alignment without add btn
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
    backgroundColor: COLORS.cardDark,
    borderTopWidth: 1,
    borderTopColor: COLORS.slate800,
  },
  tab: { alignItems: 'center', gap: 4, minWidth: 60 },
  label: { fontSize: 10, fontWeight: '600' },
  addWrapper: { top: -24 },
  addBtn: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 4, borderColor: COLORS.cardDark,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -6,
    backgroundColor: '#ef4444',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: COLORS.cardDark,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: 'bold',
  }
});
