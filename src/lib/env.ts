import Constants from 'expo-constants';

type Extra = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  kakaoJsKey?: string;
  mapShellUrl?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing env: ${name}`);
  return value;
}

export const env = {
  supabaseUrl: required('EXPO_PUBLIC_SUPABASE_URL', extra.supabaseUrl),
  supabaseAnonKey: required('EXPO_PUBLIC_SUPABASE_ANON_KEY', extra.supabaseAnonKey),
  kakaoJsKey: required('EXPO_PUBLIC_KAKAO_JS_KEY', extra.kakaoJsKey),
  mapShellUrl: extra.mapShellUrl,
};
