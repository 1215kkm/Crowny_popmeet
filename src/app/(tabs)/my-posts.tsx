import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { PostCard } from '@/components/post/PostCard';

type Filter = 'open' | 'completed' | 'all';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'open', label: '진행중' },
  { value: 'completed', label: '완료' },
  { value: 'all', label: '전체' },
];

export default function MyPosts() {
  const [filter, setFilter] = useState<Filter>('open');

  const { data } = useQuery({
    queryKey: ['my-posts'],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return [];
      const asHost = await supabase
        .from('posts')
        .select('*')
        .eq('host_id', u.user.id)
        .order('created_at', { ascending: false });
      const asPart = await supabase
        .from('participations')
        .select('post_id, status, posts(*)')
        .eq('user_id', u.user.id);

      const hosted = (asHost.data ?? []).map((p) => ({ role: 'host' as const, post: p }));
      const joined = (asPart.data ?? [])
        .filter((r) => r.posts)
        .map((r) => ({ role: 'participant' as const, post: r.posts as never }));
      return [...hosted, ...joined];
    },
  });

  const filtered = (data ?? []).filter(({ post }) => {
    if (!post) return false;
    if (filter === 'all') return true;
    if (filter === 'open') return post.status === 'open' || post.status === 'closed';
    return post.status === filter;
  });

  return (
    <SafeAreaView style={styles.root}>
      <Text style={styles.title}>내가 관련된 글</Text>
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.value}
            style={[styles.chip, filter === f.value && styles.chipActive]}
            onPress={() => setFilter(f.value)}
          >
            <Text style={[styles.chipLabel, filter === f.value && styles.chipLabelActive]}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(r) => `${r.role}-${r.post?.id}`}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) =>
          item.post ? (
            <PostCard
              title={`${item.role === 'host' ? '👑 ' : '✋ '}${item.post.title}`}
              meeting_place={item.post.meeting_place}
              meet_at={item.post.meet_at}
              max_participants={item.post.max_participants}
              radius_m={item.post.radius_m}
              onPress={() => router.push(`/post/${item.post.id}`)}
            />
          ) : null
        }
        ListEmptyComponent={<Text style={styles.empty}>해당 글이 없어요.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#eee',
  },
  chipActive: { backgroundColor: '#2f80ed' },
  chipLabel: { color: '#333', fontWeight: '600', fontSize: 13 },
  chipLabelActive: { color: '#fff' },
  list: { paddingBottom: 24 },
  empty: { color: '#777', textAlign: 'center', marginTop: 24 },
});
