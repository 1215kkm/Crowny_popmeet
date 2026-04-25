import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'hidden-posts';
let cache: Set<string> | null = null;
const listeners = new Set<(s: Set<string>) => void>();

async function load(): Promise<Set<string>> {
  if (cache) return cache;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    cache = new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    cache = new Set();
  }
  return cache;
}

async function persist() {
  if (!cache) return;
  await AsyncStorage.setItem(KEY, JSON.stringify(Array.from(cache)));
  listeners.forEach((l) => l(new Set(cache)));
}

export async function hidePost(id: string) {
  const set = await load();
  set.add(id);
  await persist();
}

export async function unhidePost(id: string) {
  const set = await load();
  set.delete(id);
  await persist();
}

export function useHiddenPostIds() {
  const [ids, setIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    let mounted = true;
    load().then((s) => mounted && setIds(new Set(s)));
    const listener = (s: Set<string>) => mounted && setIds(s);
    listeners.add(listener);
    return () => {
      mounted = false;
      listeners.delete(listener);
    };
  }, []);
  return ids;
}
