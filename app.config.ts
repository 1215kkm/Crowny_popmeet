import { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Crowny popmeet',
  slug: 'crowny-popmeet',
  scheme: 'crowny-popmeet',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: './assets/icon.png',
  splash: {
    backgroundColor: '#ffffff',
    resizeMode: 'contain',
  },
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.crowny.popmeet',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        '주변 글을 보여드리고 새 글을 반경 내 사용자에게 전달하기 위해 위치를 사용합니다.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        '약속 시간 근처 알림을 위해 위치가 필요합니다.',
      NSCameraUsageDescription: '프로필 사진을 촬영/선택합니다.',
      NSPhotoLibraryUsageDescription: '프로필 사진을 선택합니다.',
    },
  },
  android: {
    package: 'com.crowny.popmeet',
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'CAMERA',
      'READ_EXTERNAL_STORAGE',
    ],
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#ffffff',
    },
  },
  plugins: [
    'expo-router',
    'expo-location',
    'expo-notifications',
    'expo-image-picker',
  ],
  web: {
    bundler: 'metro',
    output: 'single',
  },
  extra: {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    kakaoJsKey: process.env.EXPO_PUBLIC_KAKAO_JS_KEY,
    mapShellUrl: process.env.EXPO_PUBLIC_MAP_SHELL_URL,
  },
};

export default config;
