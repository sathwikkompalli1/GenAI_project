/**
 * ConfigPilot AI — Firebase Auth Hook
 * Manages authentication state, login, and logout.
 * Handles graceful fallback when Firebase is not configured.
 */

import { useState, useEffect, useRef } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from '../services/firebase';
import api from '../services/api';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Prevent overlapping verify calls
  const verifyingRef = useRef(false);

  useEffect(() => {
    // If Firebase auth failed to initialize, stop loading immediately
    if (!auth) {
      console.warn('Firebase auth not available — showing login page.');
      setLoading(false);
      return;
    }

    let unsubscribe;
    let cancelled = false;

    try {
      unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (cancelled) return;

        if (firebaseUser) {
          // Skip if a verify call is already in progress
          if (verifyingRef.current) return;
          verifyingRef.current = true;

          try {
            // Force a fresh token to ensure it's valid
            const token = await firebaseUser.getIdToken(true);
            const response = await api.post('/api/auth/verify', null, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (!cancelled) {
              setUser({
                ...response.data.user,
                photoURL: firebaseUser.photoURL,
                displayName: firebaseUser.displayName || response.data.user.display_name,
                email: firebaseUser.email,
              });
            }
          } catch (err) {
            console.error('Auth verification failed:', err);
            // Still set a basic user from Firebase data so the app doesn't
            // keep bouncing between login and protected routes
            if (!cancelled) {
              setUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName,
                photoURL: firebaseUser.photoURL,
              });
            }
          } finally {
            verifyingRef.current = false;
          }
        } else {
          setUser(null);
        }
        if (!cancelled) setLoading(false);
      });
    } catch (err) {
      console.warn('Firebase auth listener failed:', err);
      setLoading(false);
      setUser(null);
    }

    // Safety timeout — 3s max
    const timeout = setTimeout(() => {
      if (!cancelled) setLoading(false);
    }, 3000);

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const loginWithGoogle = async () => {
    setError(null);
    if (!auth) { setError('Firebase not configured.'); return; }
    try {
      const result = await signInWithPopup(auth, googleProvider);
      return result.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const loginWithEmail = async (email, password) => {
    setError(null);
    if (!auth) { setError('Firebase not configured.'); return; }
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      return result.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const signupWithEmail = async (email, password) => {
    setError(null);
    if (!auth) { setError('Firebase not configured.'); return; }
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      return result.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const logout = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setUser(null);
    } catch (err) {
      setError(err.message);
    }
  };

  return {
    user,
    loading,
    error,
    loginWithGoogle,
    loginWithEmail,
    signupWithEmail,
    logout,
  };
}
