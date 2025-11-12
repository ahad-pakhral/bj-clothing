
'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { getUserData, updateUserData, getUserByEmail, setUserData } from '@/services/userDataService';

// --- LOCAL AUTH CONTEXT ---
// This context simulates user authentication using local JSON files.

export interface AuthContextUser {
  uid: string;
  id: string;
  email: string | null;
  displayName: string | null;
  role: 'user' | 'admin' | 'super_admin';
  preferences?: Record<string, any>;
}

interface AuthContextType {
  currentUser: AuthContextUser | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<any>;
  logIn: (email: string, password: string) => Promise<any>;
  logOut: () => Promise<void>;
  updateUserProfile: (updates: { displayName?: string }) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AUTH_STORAGE_KEY = 'bjclothing_local_auth';
export const AUTH_TOKEN_KEY = 'bjclothing_auth_token';
export const CSRF_TOKEN_KEY = 'bjclothing_csrf_token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthContextUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const checkUser = async () => {
      try {
        const token = localStorage.getItem(AUTH_TOKEN_KEY);
        if (token) {
          // Verify token with API
          try {
            const response = await fetch('/api/auth/verify', {
              headers: {
                'Authorization': `Bearer ${token}`,
              },
            });
            
            if (response.ok) {
              const data = await response.json();
              if (data.success && data.user) {
                setCurrentUser({ 
                  ...data.user, 
                  uid: data.user.id,
                  role: data.user.role || 'user',
                });
                // Update CSRF token if provided
                if (data.csrfToken) {
                  localStorage.setItem(CSRF_TOKEN_KEY, data.csrfToken);
                }
                return;
              }
            }
          } catch (error) {
            console.error("Failed to verify token:", error);
          }
          
          // Token invalid, clear storage
          localStorage.removeItem(AUTH_TOKEN_KEY);
          localStorage.removeItem(CSRF_TOKEN_KEY);
          localStorage.removeItem(AUTH_STORAGE_KEY);
        }
        
        // Fallback: check old auth storage
        const storedAuth = localStorage.getItem(AUTH_STORAGE_KEY);
        if (storedAuth) {
          const authData = JSON.parse(storedAuth);
          if (authData.userId) {
            const userData = await getUserData(authData.userId);
            if (userData) {
              setCurrentUser({ ...userData, uid: userData.id });
            } else {
              localStorage.removeItem(AUTH_STORAGE_KEY);
            }
          }
        }
      } catch (e) {
        console.error("Failed to check auth", e);
        localStorage.removeItem(AUTH_STORAGE_KEY);
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(CSRF_TOKEN_KEY);
      } finally {
        setLoading(false);
      }
    };
    checkUser();
  }, []);

  const signUp = async (email: string, password: string): Promise<any> => {
    setLoading(true);
    try {
      const existingUser = await getUserByEmail(email);
      if (existingUser) {
        throw new Error("An account with this email already exists.");
      }
      
      const newUser = await setUserData({
        email: email,
        displayName: email.split('@')[0], // Default display name
        role: 'user', // Default role
      });

      toast({ title: "Sign Up Successful", description: "Your account has been created. Please log in." });
      return { user: newUser };
    } catch (error) {
       toast({ title: "Sign Up Failed", description: (error as Error).message, variant: "destructive" });
       throw error;
    } finally {
      setLoading(false);
    }
  };

  const logIn = async (email: string, password: string): Promise<any> => {
    setLoading(true);
    try {
        // Call API login endpoint
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
        });
        
        const data = await response.json();
        
        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Login failed');
        }
        
        // Store tokens
        if (data.token) {
          localStorage.setItem(AUTH_TOKEN_KEY, data.token);
        }
        if (data.csrfToken) {
          localStorage.setItem(CSRF_TOKEN_KEY, data.csrfToken);
        }
        
        // Store user data
        if (data.user) {
          setCurrentUser({ 
            ...data.user, 
            uid: data.user.id,
            role: data.user.role || 'user',
          });
          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ userId: data.user.id }));
          toast({ title: "Login Successful", description: `Welcome back, ${data.user.displayName || data.user.email}!` });
          return { user: data.user };
        } else {
          throw new Error('No user data received');
        }
    } catch(error) {
      toast({ title: "Login Failed", description: (error as Error).message, variant: "destructive" });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logOut = async () => {
    setCurrentUser(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(CSRF_TOKEN_KEY);
    toast({ title: "Logged Out", description: "You have been successfully logged out." });
    return Promise.resolve();
  };

  const updateUserProfile = async (updates: { displayName?: string }) => {
    if (!currentUser) throw new Error("No user is currently signed in.");
    
    await updateUserData(currentUser.id, updates);

    setCurrentUser(prevUser => {
        if (!prevUser) return null;
        const updatedUser = {
            ...prevUser,
            displayName: updates.displayName ?? prevUser.displayName,
        };
        toast({ title: "Profile Updated", description: `Display name changed to ${updatedUser.displayName}` });
        return updatedUser;
    });
  };

  const sendPasswordReset = async (email: string) => {
    console.log(`[MOCK AUTH] Sending password reset email to: ${email}`);
    toast({ title: "Password Reset (Mock)", description: `In a real app, a password reset link would be sent to ${email}.` });
    return Promise.resolve();
  };

  const value = {
    currentUser,
    loading,
    signUp,
    logIn,
    logOut,
    updateUserProfile,
    sendPasswordReset,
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
