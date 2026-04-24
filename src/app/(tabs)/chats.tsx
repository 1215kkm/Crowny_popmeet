import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

type RoomRow = {
  room_id: string;
  role: string;
  chat_rooms: {
    id: string;
    post_id: string;
    posts: { title: string; meeting_place: string; meet_at: string } | null;
  } | null;
};

export default function Chats() {
  const { data } = useQuery({
    queryKey: ['rooms'],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return [];
      const { data: rows, error } = await supabase
        .from('room_members')
        .select('room_id, role, chat_rooms!inner(id, post_id, posts(title, meeting_place, meet_at))')
        .eq('user_id', u.user.id);
      if (error) throw error;
      return (rows ?? []) as unknown as RoomRow[];
    },
  });

  return (
    <SafeAreaView style={styles.root}>
      <Text style={styles.title}>채팅</Text>
      <FlatList
        data={data ?? []}
        keyExtractor={(r) => r.room_id}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        renderItem={({ item }) => (
          <Pressable
            style={styles.item}
            onPress={() => router.push(`/room/${item.room_id}`)}
          >
            <Text style={styles.itemTitle}>
              {item.chat_rooms?.posts?.title ?? '(삭제된 글)'}
            </Text>
            <Text style={styles.itemMeta}>
              {item.chat_rooms?.posts?.meeting_place} ·{' '}
              {item.role === 'host' ? '주최자' : '참가자'}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>선정된 채팅방이 아직 없어요.</Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff', padding: 16 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  item: { paddingVertical: 12 },
  itemTitle: { fontSize: 16, fontWeight: '600' },
  itemMeta: { color: '#777', marginTop: 2 },
  sep: { height: 1, backgroundColor: '#eee' },
  empty: { color: '#777', textAlign: 'center', marginTop: 24 },
});
