import { useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';

export default function ProfileSetup() {
  const [nickname, setNickname] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!res.canceled && res.assets[0]) {
      setAvatarUri(res.assets[0].uri);
    }
  };

  const save = async () => {
    setError(null);
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      setBusy(false);
      return;
    }
    let avatar_url: string | null = null;
    if (avatarUri) {
      const ext = avatarUri.split('.').pop() ?? 'jpg';
      const path = `${u.user.id}/avatar.${ext}`;
      const blob = await fetch(avatarUri).then((r) => r.blob());
      const up = await supabase.storage
        .from('avatars')
        .upload(path, blob, { upsert: true, contentType: blob.type });
      if (!up.error) {
        avatar_url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      }
    }

    const { error: err } = await supabase
      .from('profiles')
      .update({ nickname, avatar_url })
      .eq('id', u.user.id);
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.container}>
        <Text style={styles.title}>프로필 설정</Text>
        <Pressable onPress={pick} style={styles.avatarWrap}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarLabel}>사진 추가</Text>
            </View>
          )}
        </Pressable>
        <TextInput
          style={styles.input}
          placeholder="닉네임 (2~16자)"
          value={nickname}
          onChangeText={setNickname}
          maxLength={16}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable
          style={[styles.button, (busy || nickname.length < 2) && styles.buttonDisabled]}
          disabled={busy || nickname.length < 2}
          onPress={save}
        >
          <Text style={styles.buttonLabel}>{busy ? '저장 중…' : '시작하기'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  container: { padding: 24, gap: 12, alignItems: 'stretch' },
  title: { fontSize: 24, fontWeight: '700' },
  avatarWrap: { alignSelf: 'center', marginVertical: 16 },
  avatar: { width: 120, height: 120, borderRadius: 60 },
  avatarPlaceholder: {
    backgroundColor: '#eee',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLabel: { color: '#777' },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 14,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#2f80ed',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonLabel: { color: '#fff', fontSize: 16, fontWeight: '600' },
  error: { color: '#d00' },
});
