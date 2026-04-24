import { FlatList, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { PostCard } from '@/components/post/PostCard';

export default function MyPosts() {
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

  return (
    <SafeAreaView style={styles.root}>
      <Text style={styles.title}>내가 관련된 글</Text>
      <FlatList
        data={data ?? []}
        keyExtractor={(r) => `${r.role}-${r.post?.id}`}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) =>
          item.post ? (
            <PostCard
              title={`${item.role === 'host' ? '👑 ' : ''}${item.post.title}`}
              meeting_place={item.post.meeting_place}
              meet_at={item.post.meet_at}
              max_participants={item.post.max_participants}
              radius_m={item.post.radius_m}
              onPress={() => router.push(`/post/${item.post.id}`)}
            />
          ) : null
        }
        ListEmptyComponent={<Text style={styles.empty}>아직 관련된 글이 없어요.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  list: { paddingBottom: 24 },
  empty: { color: '#777', textAlign: 'center', marginTop: 24 },
});
