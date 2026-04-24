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
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';

function toE164(raw: string) {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('010')) return '+82' + digits.slice(1);
  if (digits.startsWith('82')) return '+' + digits;
  if (digits.startsWith('+')) return raw;
  return digits ? '+' + digits : '';
}

export default function PhoneScreen() {
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setError(null);
    setSending(true);
    const e164 = toE164(phone);
    const { error: err } = await supabase.auth.signInWithOtp({ phone: e164 });
    setSending(false);
    if (err) {
      setError(err.message);
      return;
    }
    router.push({ pathname: '/(auth)/verify', params: { phone: e164 } });
  };

  return (
    <SafeAreaView style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <View style={styles.container}>
          <Text style={styles.title}>전화번호로 시작하기</Text>
          <Text style={styles.sub}>인증번호를 문자로 보내드려요.</Text>
          <TextInput
            style={styles.input}
            keyboardType="phone-pad"
            placeholder="010-1234-5678"
            value={phone}
            onChangeText={setPhone}
            autoComplete="tel"
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            style={[styles.button, sending && styles.buttonDisabled]}
            disabled={sending || phone.length < 10}
            onPress={send}
          >
            <Text style={styles.buttonLabel}>
              {sending ? '전송 중…' : '인증번호 받기'}
            </Text>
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
  sub: { color: '#555', marginBottom: 8 },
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
  error: { color: '#d00', marginTop: 4 },
});
