import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';

export default function VerifyScreen() {
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const verify = async () => {
    if (!phone) return;
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: 'sms',
    });
    setBusy(false);
    if (err || !data.session) {
      setError(err?.message ?? '인증에 실패했어요.');
      return;
    }
    // new auth user -> trigger auto-creates profile. Go to nickname setup.
    router.replace('/(auth)/profile-setup');
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <View style={styles.container}>
          <Text style={styles.title}>인증번호 입력</Text>
          <Text style={styles.sub}>{phone} 로 전송된 6자리 숫자를 입력해주세요.</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            placeholder="6자리"
            maxLength={6}
            value={token}
            onChangeText={setToken}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            style={[styles.button, (busy || token.length < 6) && styles.buttonDisabled]}
            disabled={busy || token.length < 6}
            onPress={verify}
          >
            <Text style={styles.buttonLabel}>{busy ? '확인 중…' : '확인'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  container: { padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: '700' },
  sub: { color: '#555' },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 14,
    fontSize: 20,
    letterSpacing: 6,
    textAlign: 'center',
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
