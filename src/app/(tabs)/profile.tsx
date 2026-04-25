import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useProfile } from '@/features/auth/useProfile';
import { useProfileStats } from '@/features/profile/useProfileStats';
import { TrustBadge } from '@/components/profile/TrustBadge';
import { StatCard } from '@/components/profile/StatCard';

export default function Profile() {
  const { data: p } = useProfile();
  const { data: stats } = useProfileStats(p?.id);

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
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

        <View style={styles.statRow}>
          <StatCard label="주최한 모임" value={stats?.hosted_count ?? '-'} />
          <StatCard label="참여한 모임" value={stats?.joined_count ?? '-'} />
        </View>
        <View style={styles.statRow}>
          <StatCard
            label="받은 별점"
            value={stats?.avg_rating ?? '-'}
            hint={`후기 ${stats?.review_count ?? 0}개`}
          />
          <StatCard label="받은 경고" value={stats?.no_show_count ?? 0} />
        </View>

        <Pressable style={styles.signOut} onPress={() => supabase.auth.signOut()}>
          <Text style={styles.signOutLabel}>로그아웃</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, gap: 16 },
  card: { alignItems: 'center', gap: 8, paddingVertical: 16 },
  avatar: { width: 96, height: 96, borderRadius: 48 },
  avatarPh: { backgroundColor: '#eee' },
  nickname: { fontSize: 20, fontWeight: '700' },
  suspended: { color: '#eb5757', marginTop: 4 },
  statRow: { flexDirection: 'row', gap: 12 },
  signOut: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    marginTop: 12,
  },
  signOutLabel: { color: '#555' },
});
