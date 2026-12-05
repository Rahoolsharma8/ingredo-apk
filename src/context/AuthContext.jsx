import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { api } from '../services/api';
import { signInWithGooglePopup } from '../services/firebase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('ingredo_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      const storedToken = localStorage.getItem('ingredo_token');
      if (storedToken) {
        try {
          const res = await api.auth.me();
          setUser(res.user);
        } catch (err) {
          console.warn('Session expired or invalid token:', err.message);
          logout();
        }
      }
      setLoading(false);
    }
    loadUser();
  }, []);

  const login = async (email, password) => {
    const res = await api.auth.login({ email, password });
    if (res.token) {
      localStorage.setItem('ingredo_token', res.token);
      setToken(res.token);
      setUser(res.user);
    }
    return res;
  };

  const loginWithGoogle = async (role = 'home_cook') => {
    const googleUser = await signInWithGooglePopup();
    const res = await api.auth.googleLogin({
      email: googleUser.email,
      name: googleUser.displayName,
      avatar: googleUser.photoURL,
      googleUid: googleUser.uid,
      role
    });
    if (res.token) {
      localStorage.setItem('ingredo_token', res.token);
      setToken(res.token);
      setUser(res.user);
    }
    return res;
  };

  const register = async (userData) => {
    const res = await api.auth.register(userData);
    if (res.token) {
      localStorage.setItem('ingredo_token', res.token);
      setToken(res.token);
      setUser(res.user);
    }
    return res;
  };

  const verifyOtp = async ({ email, phone, otp, type = 'registration' }) => {
    const res = await api.auth.verifyOtp({ email, phone, otp, type });
    if (res.token) {
      localStorage.setItem('ingredo_token', res.token);
      setToken(res.token);
      setUser(res.user);
    }
    return res;
  };

  const resendOtp = async ({ email, phone, type = 'registration' }) => {
    return await api.auth.resendOtp({ email, phone, type });
  };

  const forgotPassword = async (email) => {
    return await api.auth.forgotPassword({ email });
  };

  const resetPassword = async ({ email, otp, newPassword, confirmPassword }) => {
    return await api.auth.resetPassword({ email, otp, newPassword, confirmPassword });
  };

  const subscribePlan = async (paymentPayload) => {
    const res = await api.auth.subscribe(paymentPayload);
    if (res.user) {
      setUser(res.user);
    }
    return res;
  };

  const logout = () => {
    localStorage.removeItem('ingredo_token');
    setToken(null);
    setUser(null);
  };

  // Check if user is within first 30 days free OR has an active paid subscription
  const hasFullAccess = useMemo(() => {
    if (!user) return false;
    if (user.access && typeof user.access.hasFullAccess === 'boolean') {
      return user.access.hasFullAccess;
    }
    const now = Date.now();
    const trialEnds = user.trialEndsAt
      ? new Date(user.trialEndsAt).getTime()
      : (user.createdAt ? new Date(user.createdAt).getTime() + 30 * 24 * 60 * 60 * 1000 : now + 1000);
    const subExpires = user.subscription?.expiresAt ? new Date(user.subscription.expiresAt).getTime() : 0;
    return trialEnds > now || (user.subscription?.status === 'active' && subExpires > now);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        loginWithGoogle,
        register,
        verifyOtp,
        resendOtp,
        forgotPassword,
        resetPassword,
        subscribePlan,
        hasFullAccess,
        logout,
        isAuthenticated: !!user
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}