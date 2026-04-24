import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { authService, LoginCredentials, RegisterData, UserProfile } from '../services/authService';
import { setOnTokenRefreshFailed } from '../services/api';

interface AuthContextType {
    user: UserProfile | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
    userRole: 'lister' | 'buyer';
    setUserRole: (role: 'lister' | 'buyer') => void;
    login: (credentials: LoginCredentials) => Promise<boolean>;
    signup: (data: RegisterData) => Promise<boolean>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
    clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [userRole, setUserRoleState] = useState<'lister' | 'buyer'>('buyer');

    // Helper to derive role from backend role string
    const deriveRole = (backendRole?: string): 'lister' | 'buyer' => {
        return backendRole === 'LISTER' ? 'lister' : 'buyer';
    };

    const setUserRole = async (role: 'lister' | 'buyer') => {
        setUserRoleState(role);
        try {
            await SecureStore.setItemAsync('userRole', role);
        } catch (e) {
            console.error('Error saving user role:', e);
        }
    };

    // Check for existing session on mount
    useEffect(() => {
        checkAuthStatus();
    }, []);

    // Register callback for when token refresh fails — auto-logout
    useEffect(() => {
        setOnTokenRefreshFailed(() => {
            setUser(null);
            SecureStore.deleteItemAsync('userRole').catch(() => {});
        });
    }, []);

    const checkAuthStatus = async () => {
        try {
            const isAuth = await authService.isAuthenticated();
            if (isAuth) {
                const profile = await authService.getMe();
                setUser(profile);
                if (profile?.role) {
                    const derived = deriveRole(profile.role);
                    setUserRoleState(derived);
                } else {
                    // Fallback: check SecureStore
                    const storedRole = await SecureStore.getItemAsync('userRole');
                    if (storedRole === 'lister' || storedRole === 'buyer') {
                        setUserRoleState(storedRole);
                    }
                }
            }
        } catch (err) {
            console.error('Auth check failed:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const login = async (credentials: LoginCredentials): Promise<boolean> => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await authService.login(credentials);
            if (response.success) {
                setUser(response.data.user as UserProfile);
                const derived = deriveRole(response.data.user.role);
                setUserRoleState(derived);
                await SecureStore.setItemAsync('userRole', derived);
                return true;
            }
            return false;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Login failed. Please try again.';
            setError(message);
            // Re-throw with the message so the caller can display it immediately
            throw new Error(message);
        } finally {
            setIsLoading(false);
        }
    };

    const signup = async (data: RegisterData): Promise<boolean> => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await authService.register(data);
            if (response.success) {
                setUser(response.data.user as UserProfile);
                const derived = deriveRole(response.data.user.role);
                setUserRoleState(derived);
                await SecureStore.setItemAsync('userRole', derived);
                return true;
            }
            return false;
        } catch (err: any) {
            const message = err.response?.data?.message || 'Registration failed. Please try again.';
            setError(message);
            return false;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = async (): Promise<void> => {
        setIsLoading(true);
        try {
            await authService.logout();
            setUser(null);
            await SecureStore.deleteItemAsync('userRole');
        } catch (err) {
            console.error('Logout error:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const clearError = () => setError(null);

    const refreshUser = async (): Promise<void> => {
        try {
            const profile = await authService.getMe();
            if (profile) {
                setUser(profile);
            }
        } catch (err) {
            console.error('Error refreshing user:', err);
        }
    };

    const value: AuthContextType = {
        user,
        isAuthenticated: !!user,
        isLoading,
        error,
        userRole,
        setUserRole,
        login,
        signup,
        logout,
        refreshUser,
        clearError,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
