import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoomMessages, useSendMessage } from '@/features/chat/hooks';
import { useSession } from '@/features/auth/useSession';

export default function Room() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { messages } = useRoomMessages(id);
  const send = useSendMessage(id);
  const { session } = useSession();
  const [text, setText] = useState('');
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (messages.length) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 40);
    }
  }, [messages.length]);

  const onSend = () => {
    const body = text.trim();
    if (!body) return;
    send.mutate(body, {
      onSuccess: () => setText(''),
    });
  };

  return (
    <SafeAreaView style={styles.root} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const mine = item.sender_id === session?.user.id;
            return (
              <View style={[styles.bubbleRow, mine ? styles.mine : styles.theirs]}>
                <View style={[styles.bubble, mine ? styles.mineBg : styles.theirsBg]}>
                  <Text style={mine ? styles.mineText : styles.theirsText}>{item.body}</Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.empty}>첫 메시지를 보내보세요!</Text>
          }
        />
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="메시지 입력"
            multiline
          />
          <Pressable style={styles.sendBtn} onPress={onSend} disabled={send.isPending}>
            <Text style={styles.sendLabel}>보내기</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  list: { padding: 12, gap: 6, flexGrow: 1 },
  empty: { color: '#888', textAlign: 'center', marginTop: 40 },
  bubbleRow: { flexDirection: 'row', marginVertical: 2 },
  mine: { justifyContent: 'flex-end' },
  theirs: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '80%',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  mineBg: { backgroundColor: '#2f80ed' },
  theirsBg: { backgroundColor: '#eee' },
  mineText: { color: '#fff' },
  theirsText: { color: '#222' },
  inputRow: {
    flexDirection: 'row',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    alignItems: 'flex-end',
    gap: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxHeight: 120,
    minHeight: 40,
  },
  sendBtn: {
    backgroundColor: '#2f80ed',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sendLabel: { color: '#fff', fontWeight: '700' },
});
