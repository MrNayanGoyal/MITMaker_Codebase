import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { ensureUserProfile } from '@/services/auth';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<{ error: any; data?: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: undefined,
        // Auto-confirm the email if possible (works if email confirmation is disabled)
      },
    });

    // If signup is successful, ensure user profile and subscription are created
    if (data.user && !error) {
      // Wait a moment for the database trigger to execute
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      // Ensure user profile and subscription exist (safety check)
      if (data.user.email) {
        await ensureUserProfile(data.user.id, data.user.email);
      }

      // If email confirmation is disabled, data.session will exist and user is logged in
      // If email confirmation is enabled, data.session will be null
      if (!data.session && data.user) {
        // Try to sign in immediately (this works if email confirmation is disabled)
        // If it fails, user needs to verify email first
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) {
          return {
            error: {
              message: 'Email confirmation required. Please check your email and verify your account before signing in.',
            },
            data: null,
          };
        }

        // Successfully signed in
        return { error: null, data: signInData };
      }
    }

    return { error, data };
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    // If login is successful, ensure user profile exists
    if (data.user && !error) {
      if (data.user.email) {
        await ensureUserProfile(data.user.id, data.user.email);
      }
    }

    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const value = {
    session,
    user,
    loading,
    signUp,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

