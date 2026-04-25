import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KakaoMapView, KakaoMapHandle } from '@/components/map/KakaoMapView';
import { RadiusSlider } from '@/components/post/RadiusSlider';
import { WaitMinutesPicker, WaitMinutes } from '@/components/post/WaitMinutesPicker';
import { getCurrentLatLng } from '@/lib/location';
import { createPost } from '@/features/posts/api';

export default function NewPost() {
  const mapRef = useRef<KakaoMapHandle>(null);
  const [mapReady, setMapReady] = useState(false);
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(null);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [meeting, setMeeting] = useState('');
  const [radius, setRadius] = useState<500 | 1000 | 3000 | 5000>(1000);
  const [waitMin, setWaitMin] = useState<WaitMinutes>(15);
  const [maxN, setMaxN] = useState('4');
  const [hours, setHours] = useState('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const loc = await getCurrentLatLng();
      if (loc) setCenter(loc);
    })();
  }, []);

  useEffect(() => {
    if (!mapReady || !center) return;
    mapRef.current?.send({ type: 'setCenter', lat: center.lat, lng: center.lng, zoom: 4 });
    mapRef.current?.send({ type: 'setRadius', lat: center.lat, lng: center.lng, radius_m: radius });
  }, [mapReady, center, radius]);

  const submit = async () => {
    if (!center) {
      setError('위치를 먼저 설정해주세요.');
      return;
    }
    const max_participants = parseInt(maxN, 10);
    const meetAt = new Date(Date.now() + parseFloat(hours) * 3600_000).toISOString();
    if (!title || !body || !meeting || !max_participants) {
      setError('모든 칸을 채워주세요.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const post = await createPost({
        title,
        body,
        lat: center.lat,
        lng: center.lng,
        radius_m: radius,
        meeting_place: meeting,
        meet_at: meetAt,
        max_participants,
        wait_minutes: waitMin,
      });
      router.replace(`/post/${post.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.h}>새 글</Text>

          <View style={styles.mapBox}>
            <KakaoMapView
              ref={mapRef}
              onEvent={(e) => {
                if (e.type === 'ready') setMapReady(true);
                if (e.type === 'mapTap') setCenter({ lat: e.lat, lng: e.lng });
              }}
            />
            <Text style={styles.mapHint}>지도를 탭해서 글의 중심 위치를 설정하세요</Text>
          </View>

          <Text style={styles.label}>반경</Text>
          <RadiusSlider value={radius} onChange={setRadius} />

          <Text style={styles.label}>약속 시간 후 대기</Text>
          <WaitMinutesPicker value={waitMin} onChange={setWaitMin} />

          <Text style={styles.label}>제목</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="같이 저녁 드실분?"
            maxLength={60}
          />

          <Text style={styles.label}>내용</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={body}
            onChangeText={setBody}
            placeholder="어떤 모임인지 설명해주세요"
            multiline
            maxLength={1000}
          />

          <Text style={styles.label}>약속 장소</Text>
          <TextInput
            style={styles.input}
            value={meeting}
            onChangeText={setMeeting}
            placeholder="예: 강남역 11번 출구"
            maxLength={120}
          />

          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>몇 시간 뒤?</Text>
              <TextInput
                style={styles.input}
                value={hours}
                onChangeText={setHours}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>모집 인원</Text>
              <TextInput
                style={styles.input}
                value={maxN}
                onChangeText={setMaxN}
                keyboardType="numeric"
              />
            </View>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            style={[styles.button, busy && styles.buttonDisabled]}
            onPress={submit}
            disabled={busy}
          >
            <Text style={styles.buttonLabel}>{busy ? '올리는 중…' : '글 올리기'}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 16, gap: 10, paddingBottom: 40 },
  h: { fontSize: 22, fontWeight: '700', marginBottom: 8 },
  mapBox: { height: 220, borderRadius: 12, overflow: 'hidden', backgroundColor: '#eee' },
  mapHint: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 6,
    borderRadius: 6,
    textAlign: 'center',
  },
  label: { fontSize: 13, color: '#555', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 12 },
  col: { flex: 1 },
  button: {
    backgroundColor: '#2f80ed',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonLabel: { color: '#fff', fontSize: 16, fontWeight: '600' },
  error: { color: '#d00' },
});
