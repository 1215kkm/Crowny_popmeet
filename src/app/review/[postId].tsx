import { useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/features/auth/useSession';
import { fetchPost, fetchPostParticipants } from '@/features/posts/api';

type PartRow = {
  id: string;
  user_id: string;
  status: string;
};

export default function ReviewScreen() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const { session } = useSession();
  const me = session?.user.id;
  const post = useQuery({ queryKey: ['post', postId], queryFn: () => fetchPost(postId!), enabled: !!postId });
  const parts = useQuery({
    queryKey: ['post-participants', postId],
    queryFn: () => fetchPostParticipants(postId!),
    enabled: !!postId,
  });

  if (!post.data || !parts.data) return null;

  const isHost = post.data.host_id === me;
  const others: PartRow[] = (parts.data as PartRow[]).filter((p) =>
    isHost ? p.status === 'selected' || p.status === 'attended' || p.status === 'no_show' : p.user_id !== me,
  );

  return (
    <SafeAreaView style={styles.root}>
      <Text style={styles.title}>{post.data.title} 평가</Text>
      <Text style={styles.sub}>
        {isHost
          ? '참가자들을 평가하세요. 노쇼였다면 경고를 부여할 수 있어요.'
          : '함께한 사람들을 평가해주세요.'}
      </Text>
      <FlatList
        data={others}
        keyExtractor={(p) => p.id}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        renderItem={({ item }) => (
          <TargetRow
            postId={postId!}
            targetId={item.user_id}
            currentStatus={item.status}
            canWarn={isHost}
          />
        )}
        ListEmptyComponent={<Text style={styles.empty}>평가할 상대가 없어요.</Text>}
      />
      <Pressable style={styles.close} onPress={() => router.back()}>
        <Text style={styles.closeLabel}>닫기</Text>
      </Pressable>
    </SafeAreaView>
  );
}

function TargetRow(props: {
  postId: string;
  targetId: string;
  currentStatus: string;
  canWarn: boolean;
}) {
  const { session } = useSession();
  const me = session?.user.id;
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [warnReason, setWarnReason] = useState('');
  const [busy, setBusy] = useState(false);
  const profile = useQuery({
    queryKey: ['public-profile', props.targetId],
    queryFn: async () => {
      const { data } = await supabase
        .from('public_profiles')
        .select('nickname, trust_score, warning_count')
        .eq('id', props.targetId)
        .single();
      return data;
    },
  });

  const submitReview = async () => {
    if (!me) return;
    setBusy(true);
    const { error } = await supabase.from('reviews').insert({
      post_id: props.postId,
      reviewer_id: me,
      target_id: props.targetId,
      rating,
      comment: comment || null,
    });
    setBusy(false);
    if (error) Alert.alert('평가 실패', error.message);
    else Alert.alert('평가 완료');
  };

  const submitWarning = async () => {
    if (!me) return;
    if (warnReason.trim().length < 5) {
      Alert.alert('사유를 5자 이상 입력해주세요');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('warnings').insert({
      post_id: props.postId,
      target_id: props.targetId,
      issuer_id: me,
      reason: warnReason.trim(),
    });
    setBusy(false);
    if (error) Alert.alert('경고 실패', error.message);
    else {
      setWarnReason('');
      Alert.alert('경고가 기록되었어요. 신뢰도가 차감됩니다.');
    }
  };

  return (
    <View style={styles.row}>
      <Text style={styles.name}>
        {profile.data?.nickname ?? '…'} · 신뢰도 {profile.data?.trust_score ?? '-'}
        {profile.data?.warning_count ? ` · 경고 ${profile.data.warning_count}` : ''}
      </Text>

      <View style={styles.starRow}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => setRating(n)}>
            <Text style={[styles.star, n <= rating && styles.starOn]}>★</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        style={styles.input}
        placeholder="한마디 (선택)"
        value={comment}
        onChangeText={setComment}
        maxLength={300}
      />
      <Pressable style={styles.btn} disabled={busy} onPress={submitReview}>
        <Text style={styles.btnLabel}>평가 보내기</Text>
      </Pressable>

      {props.canWarn ? (
        <View style={styles.warnBox}>
          <Text style={styles.warnTitle}>노쇼 경고</Text>
          <TextInput
            style={styles.input}
            placeholder="사유 (5자 이상)"
            value={warnReason}
            onChangeText={setWarnReason}
            maxLength={300}
          />
          <Pressable style={styles.warnBtn} disabled={busy} onPress={submitWarning}>
            <Text style={styles.warnBtnLabel}>⚠️ 경고 부여</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff', padding: 20, gap: 10 },
  title: { fontSize: 22, fontWeight: '700' },
  sub: { color: '#555', marginBottom: 8 },
  row: { paddingVertical: 12, gap: 6 },
  sep: { height: 1, backgroundColor: '#eee' },
  name: { fontWeight: '600' },
  starRow: { flexDirection: 'row', gap: 4 },
  star: { fontSize: 26, color: '#ccc' },
  starOn: { color: '#f2c94c' },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
  },
  btn: {
    backgroundColor: '#2f80ed',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnLabel: { color: '#fff', fontWeight: '600' },
  warnBox: {
    marginTop: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#fff5f5',
    gap: 6,
  },
  warnTitle: { color: '#eb5757', fontWeight: '700' },
  warnBtn: {
    backgroundColor: '#eb5757',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  warnBtnLabel: { color: '#fff', fontWeight: '700' },
  close: {
    marginTop: 12,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#f2f2f2',
  },
  closeLabel: { color: '#555' },
  empty: { textAlign: 'center', color: '#888', marginTop: 24 },
});
