import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { kakaoMapHtml } from './kakao-map.html';
import { env } from '@/lib/env';

export type KakaoMapCommand =
  | { type: 'setCenter'; lat: number; lng: number; zoom?: number }
  | { type: 'setMe'; lat: number; lng: number }
  | { type: 'setRadius'; lat: number; lng: number; radius_m: number }
  | {
      type: 'setPosts';
      posts: { id: string; lat: number; lng: number; title?: string; radius_m?: number }[];
    }
  | { type: 'setMeeting'; lat: number; lng: number }
  | {
      type: 'setMembers';
      members: { id: string; lat: number; lng: number; label?: string }[];
    }
  | { type: 'clear' };

export type KakaoMapEvent =
  | { type: 'ready' }
  | { type: 'mapTap'; lat: number; lng: number }
  | { type: 'idle'; lat: number; lng: number; level: number }
  | { type: 'postTap'; id: string };

export type KakaoMapHandle = {
  send: (cmd: KakaoMapCommand) => void;
};

type Props = {
  onEvent?: (event: KakaoMapEvent) => void;
};

export const KakaoMapView = forwardRef<KakaoMapHandle, Props>(function KakaoMapView(
  { onEvent },
  ref,
) {
  const webRef = useRef<WebView>(null);

  useImperativeHandle(ref, () => ({
    send(cmd) {
      const js = `(function(){var d=${JSON.stringify(JSON.stringify(cmd))};
        document.dispatchEvent(new MessageEvent('message',{data:d}));
        window.dispatchEvent(new MessageEvent('message',{data:d}));})();true;`;
      webRef.current?.injectJavaScript(js);
    },
  }));

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(e.nativeEvent.data) as KakaoMapEvent;
      onEvent?.(msg);
    } catch {}
  };

  const html = kakaoMapHtml(env.kakaoJsKey);

  return (
    <View style={styles.root}>
      <WebView
        ref={webRef}
        originWhitelist={['*']}
        source={{ html, baseUrl: env.mapShellUrl ?? 'https://localhost/' }}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        style={styles.web}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  web: { flex: 1, backgroundColor: 'transparent' },
});
