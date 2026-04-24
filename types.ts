export interface User {
  id: string;
  name: string;
  avatar: string;
  location?: string;
  verified?: boolean;
  stats?: {
    rents: number;
    followers: string;
    rating: number;
  };
}

export interface Item {
  id: string;
  title: string;
  category: string;
  price: number;
  priceUnit: string;
  image: string;
  owner: User;
  rating?: number;
  description?: string;
  images?: string[];
  securityDeposit?: number;
  pricePerHour?: number;
}

export type ScreenName =
  | 'Discovery'
  | 'Profile'
  | 'Dashboard'
  | 'ItemDetails'
  | 'CreateListing'
  | 'EditListing'
  | 'Messages'
  | 'Chat'
  | 'Explore'
  | 'UserProfile'
  | 'Landing'
  | 'Login'
  | 'Signup'
  | 'ForgotPassword'
  | 'BuyerProfile';

export interface Conversation {
  id: string;
  user: User;
  lastMessage: string;
  timestamp: string;
  item: {
    id: string;
    title: string;
    image: string;
  };
  unread?: boolean;
  online?: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text?: string;
  image?: string;
  timestamp: string;
  read?: boolean;
}

export interface ProfileStats {
  earnings: number;
  earningsTrend: number;
  totalRentals: number;
}

export interface WardrobeItem {
  id: string;
  title: string;
  image: string;
  price: number;
  status: 'active' | 'rented' | 'draft';
}

export interface NavigationProps {
  currentScreen: ScreenName;
  setCurrentScreen: (screen: ScreenName) => void;
  goBack?: () => void;
  selectedItem?: Item;
  setSelectedItem: (item: Item | undefined) => void;
  viewingProfileId?: string;
  setViewingProfileId: (id: string | undefined) => void;
  selectedConversation?: Conversation;
  setSelectedConversation?: (conversation: Conversation | undefined) => void;
  userRole?: 'lister' | 'buyer';
  setUserRole?: (role: 'lister' | 'buyer') => void;
  editingListingId?: string;
  setEditingListingId?: (id: string | undefined) => void;
}
