import React, { createContext, useContext } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';

interface AuthContextValue {
  userId: string;
  isAuthenticated: boolean;
  isLocalMode: boolean;
  loading: boolean;
}

const DEFAULT_USER_ID = 'local-founder-workspace';

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const value: AuthContextValue = {
    userId: DEFAULT_USER_ID,
    isAuthenticated: true,
    isLocalMode: !isSupabaseConfigured,
    loading: false,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
