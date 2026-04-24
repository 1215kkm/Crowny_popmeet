import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useProfile } from '@/features/auth/useProfile';
import { TrustBadge } from '@/components/profile/TrustBadge';

export default function Profile() {
  const { data: p } = useProfile();

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.card}>
        {p?.avatar_url ? (
          <Image source={{ uri: p.avatar_url }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPh]} />
        )}
        <Text style={styles.nickname}>{p?.nickname ?? '…'}</Text>
        <TrustBadge score={p?.trust_score ?? 100} warnings={p?.warning_count ?? 0} />
        {p?.status === 'suspended' ? (
          <Text style={styles.suspended}>
            정지 중 · {p.suspended_until ? new Date(p.suspended_until).toLocaleString('ko-KR') : ''} 까지
          </Text>
        ) : null}
      </View>

      <Pressable style={styles.signOut} onPress={() => supabase.auth.signOut()}>
        <Text style={styles.signOutLabel}>로그아웃</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff', padding: 24, gap: 24 },
  card: { alignItems: 'center', gap: 8, paddingVertical: 16 },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  avatarPh: { backgroundColor: '#eee' },
  nickname: { fontSize: 20, fontWeight: '700' },
  suspended: { color: '#eb5757', marginTop: 8 },
  signOut: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
  },
  signOutLabel: { color: '#555' },
});
