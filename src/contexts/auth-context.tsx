'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiService, User } from '@/services/api';
import { socketManager } from '@/services/socket';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (phone: string, name: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Memoized login function
  const login = useCallback(async (phone: string, name: string) => {
    try {
      const response = await apiService.login(phone, name);
      apiService.setAuthToken(response.token);
      setUser(response.user);
      
      // Connect WebSocket instantly on successful login
      socketManager.connect(response.token);
      
      return response.user;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }, []);

  // Memoized logout function
  const logout = useCallback(() => {
    apiService.setAuthToken(null);
    setUser(null);
    socketManager.disconnect();
  }, []);

  // Re-verify session on mount
  useEffect(() => {
    async function restoreSession() {
      const token = apiService.getAuthToken();
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const profile = await apiService.getCurrentUser();
        setUser(profile);
        
        // Connect socket with verified token
        socketManager.connect(token);
      } catch (error) {
        console.warn('Session restoration failed. Clearing token.', error);
        logout();
      } finally {
        setLoading(false);
      }
    }

    restoreSession();

    return () => {
      // Disconnect socket on context unmount
      socketManager.disconnect();
    };
  }, [logout]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
