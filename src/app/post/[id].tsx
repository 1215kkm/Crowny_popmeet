import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/features/auth/useSession';
import { closePost, fetchPost, fetchPostParticipants } from '@/features/posts/api';
import { useDecide, useRaiseHand } from '@/features/participations/hooks';
import { hidePost } from '@/lib/hidden';
import { PostMapPreview } from '@/components/post/PostMapPreview';

function parsePoint(loc: unknown): { lat: number; lng: number } | null {
  if (typeof loc !== 'string') return null;
  const m = /POINT\(([-0-9.]+)\s+([-0-9.]+)\)/i.exec(loc);
  if (!m) return null;
  return { lng: parseFloat(m[1]!), lat: parseFloat(m[2]!) };
}

export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const me = session?.user.id;

  const post = useQuery({
    queryKey: ['post', id],
    enabled: !!id,
    queryFn: () => fetchPost(id!),
  });
  const parts = useQuery({
    queryKey: ['post-participants', id],
    enabled: !!id,
    queryFn: () => fetchPostParticipants(id!),
  });
  const raise = useRaiseHand(id!);
  const decide = useDecide(id!);

  if (!post.data) return null;
  const isHost = post.data.host_id === me;
  const mine = parts.data?.find((p) => p.user_id === me);
  const isSelected = mine?.status === 'selected' || mine?.status === 'attended';
  const showMeetEntry = (isHost || isSelected) && post.data.status === 'open';

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <Text style={[styles.title, { flex: 1 }]}>{post.data.title}</Text>
          {!isHost && !mine ? (
            <Pressable
              style={styles.muteBtn}
              onPress={async () => {
                if (id) await hidePost(id);
                router.back();
              }}
            >
              <Text style={styles.muteLabel}>이 글 무시</Text>
            </Pressable>
          ) : null}
        </View>
        {(() => {
          const point = parsePoint(post.data.location);
          if (!point || !id) return null;
          return (
            <PostMapPreview
              postId={id}
              hostLat={point.lat}
              hostLng={point.lng}
              radiusM={post.data.radius_m}
              title={post.data.title}
            />
          );
        })()}
        {showMeetEntry ? (
          <Pressable
            style={styles.meetBtn}
            onPress={() => router.push(`/meet/${id}`)}
          >
            <Text style={styles.meetBtnLabel}>📍 참가자 위치 보기</Text>
          </Pressable>
        ) : null}
        <Text style={styles.meta}>
          📍 {post.data.meeting_place} · 🕒 {new Date(post.data.meet_at).toLocaleString('ko-KR')}
        </Text>
        <Text style={styles.meta}>
          모집 {post.data.max_participants}명 · 상태 {post.data.status}
        </Text>
        <Text style={styles.body}>{post.data.body}</Text>

        {!isHost && post.data.status === 'open' && !mine ? (
          <Pressable
            style={styles.primary}
            onPress={() => raise.mutate(undefined)}
            disabled={raise.isPending}
          >
            <Text style={styles.primaryLabel}>
              {raise.isPending ? '요청 중…' : '✋ 손들기'}
            </Text>
          </Pressable>
        ) : null}

        {!isHost && mine ? (
          <View style={styles.statusBox}>
            <Text style={styles.statusLabel}>
              내 상태: {labelFor(mine.status)}
            </Text>
          </View>
        ) : null}

        {isHost ? (
          <View style={{ marginTop: 8, gap: 8 }}>
            <Text style={styles.h}>참가 요청 ({parts.data?.length ?? 0})</Text>
            <FlatList
              data={parts.data ?? []}
              keyExtractor={(p) => p.id}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={styles.sep} />}
              renderItem={({ item }) => (
                <ParticipantRow
                  id={item.id}
                  user_id={item.user_id}
                  status={item.status}
                  message={item.message}
                  onSelect={() =>
                    decide.mutate({ participation_id: item.id, decision: 'selected' })
                  }
                  onReject={() =>
                    decide.mutate({ participation_id: item.id, decision: 'rejected' })
                  }
                />
              )}
              ListEmptyComponent={
                <Text style={styles.empty}>아직 손든 사람이 없어요.</Text>
              }
            />

            {post.data.status === 'open' ? (
              <Pressable
                style={styles.secondary}
                onPress={async () => {
                  await closePost(id!, 'completed');
                  post.refetch();
                }}
              >
                <Text style={styles.secondaryLabel}>모임 종료하고 평가하기</Text>
              </Pressable>
            ) : null}
            {post.data.status === 'completed' ? (
              <Pressable
                style={styles.primary}
                onPress={() => router.push(`/review/${id}`)}
              >
                <Text style={styles.primaryLabel}>평가/경고 작성</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function labelFor(s: string) {
  switch (s) {
    case 'raised': return '손듦 (대기 중)';
    case 'selected': return '선정 ✅';
    case 'rejected': return '탈락';
    case 'no_show': return '노쇼';
    case 'attended': return '참석';
    default: return s;
  }
}

function ParticipantRow(props: {
  id: string;
  user_id: string;
  status: string;
  message: string | null;
  onSelect: () => void;
  onReject: () => void;
}) {
  const profile = useQuery({
    queryKey: ['public-profile', props.user_id],
    queryFn: async () => {
      const { data } = await supabase
        .from('public_profiles')
        .select('nickname, avatar_url, trust_score, warning_count')
        .eq('id', props.user_id)
        .single();
      return data;
    },
  });

  return (
    <View style={styles.partRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.partName}>
          {profile.data?.nickname ?? '…'} · 신뢰도 {profile.data?.trust_score ?? '-'}
          {profile.data?.warning_count ? ` · 경고 ${profile.data.warning_count}` : ''}
        </Text>
        {props.message ? <Text style={styles.partMsg}>{props.message}</Text> : null}
        <Text style={styles.partStatus}>{labelFor(props.status)}</Text>
      </View>
      {props.status === 'raised' ? (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Pressable style={styles.tinyPrimary} onPress={props.onSelect}>
            <Text style={styles.tinyLabel}>선정</Text>
          </Pressable>
          <Pressable style={styles.tinyGhost} onPress={props.onReject}>
            <Text style={[styles.tinyLabel, { color: '#555' }]}>거절</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, gap: 10, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '700' },
  meta: { color: '#555' },
  body: { fontSize: 15, lineHeight: 22, marginTop: 8 },
  primary: {
    backgroundColor: '#2f80ed',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryLabel: { color: '#fff', fontSize: 16, fontWeight: '700' },
  secondary: {
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  secondaryLabel: { color: '#333', fontSize: 15, fontWeight: '600' },
  statusBox: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
  },
  statusLabel: { color: '#333' },
  h: { fontSize: 16, fontWeight: '700', marginTop: 12 },
  sep: { height: 1, backgroundColor: '#eee' },
  empty: { color: '#888', textAlign: 'center', marginTop: 8 },
  partRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  partName: { fontWeight: '600' },
  partMsg: { color: '#555', marginTop: 2 },
  partStatus: { color: '#888', fontSize: 12, marginTop: 2 },
  tinyPrimary: {
    backgroundColor: '#2f80ed',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  tinyGhost: {
    borderWidth: 1,
    borderColor: '#ddd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  tinyLabel: { color: '#fff', fontSize: 12, fontWeight: '600' },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  muteBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f0f0f0',
  },
  muteLabel: { color: '#666', fontSize: 12 },
  meetBtn: {
    marginTop: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#ecf3ff',
    alignItems: 'center',
  },
  meetBtnLabel: { color: '#2f80ed', fontWeight: '700' },
});
