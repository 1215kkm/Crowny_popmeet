import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { useSession } from '@/features/auth/useSession';
import { registerPushTokenAsync, registerNotificationResponseListener } from '@/lib/push';

export default function RootLayout() {
  const client = useMemo(() => new QueryClient(), []);
  return (
    <QueryClientProvider client={client}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

function RootNavigator() {
  const { session, loading } = useSession();

  useEffect(() => {
    if (session) registerPushTokenAsync();
  }, [session?.user.id]);

  useEffect(() => {
    if (!session) return;
    return registerNotificationResponseListener();
  }, [session?.user.id]);

  if (loading) return null;

  const isSignedIn = !!session;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="post/new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="post/[id]" />
        <Stack.Screen name="room/[id]" />
        <Stack.Screen name="meet/[postId]" />
        <Stack.Screen name="review/[postId]" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
