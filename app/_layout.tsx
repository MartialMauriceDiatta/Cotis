import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorState, Loading, ToastHost } from '@/core/components';
import { useAuth } from '@/store/authStore';

const AUTO_LOCK_MS = 60_000;

export default function RootLayout() {
  const { status, initError, init, lock } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const backgroundedAt = useRef<number | null>(null);

  useEffect(() => {
    void init();
  }, [init]);

  // Verrouillage automatique après 60 s en arrière-plan
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') backgroundedAt.current = Date.now();
      if (s === 'active' && backgroundedAt.current && Date.now() - backgroundedAt.current > AUTO_LOCK_MS) lock();
      if (s === 'active') backgroundedAt.current = null;
    });
    return () => sub.remove();
  }, [lock]);

  useEffect(() => {
    if (status === 'loading' || status === 'error') return;
    const inAuth = segments[0] === '(auth)';
    if (status === 'unlocked' && inAuth) router.replace('/(tabs)');
    if (status !== 'unlocked' && !inAuth) router.replace('/(auth)/login');
  }, [status, segments, router]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {status === 'loading' ? (
        <Loading label="Ouverture de CotisPro…" />
      ) : status === 'error' ? (
        <ErrorState message={initError ?? 'Base de données inaccessible.'} onRetry={() => void init()} />
      ) : (
        <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }} />
      )}
      <ToastHost />
    </SafeAreaProvider>
  );
}
