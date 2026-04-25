import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { kakaoMapHtml } from './kakao-map.html';
import { env } from '@/lib/env';
import type { KakaoMapCommand, KakaoMapEvent, KakaoMapHandle } from './KakaoMapView';

type Props = {
  onEvent?: (event: KakaoMapEvent) => void;
};

const KakaoMapView = forwardRef<KakaoMapHandle, Props>(function KakaoMapViewWeb(
  { onEvent },
  ref,
) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const readyRef = useRef(false);
  const queueRef = useRef<KakaoMapCommand[]>([]);

  useImperativeHandle(ref, () => ({
    send(cmd) {
      const iframe = iframeRef.current;
      if (!readyRef.current || !iframe?.contentWindow) {
        queueRef.current.push(cmd);
        return;
      }
      iframe.contentWindow.postMessage(JSON.stringify(cmd), '*');
    },
  }));

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (typeof e.data !== 'string') return;
      try {
        const msg = JSON.parse(e.data) as KakaoMapEvent;
        if (msg.type === 'ready') {
          readyRef.current = true;
          const iframe = iframeRef.current;
          if (iframe?.contentWindow) {
            queueRef.current.forEach((q) =>
              iframe.contentWindow!.postMessage(JSON.stringify(q), '*'),
            );
            queueRef.current = [];
          }
        }
        onEvent?.(msg);
      } catch {}
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onEvent]);

  const html = kakaoMapHtml(env.kakaoJsKey);
  const blobUrl =
    typeof window !== 'undefined'
      ? URL.createObjectURL(new Blob([html], { type: 'text/html' }))
      : '';

  return (
    <iframe
      ref={iframeRef}
      src={blobUrl}
      style={{ width: '100%', height: '100%', border: 'none' }}
      title="kakao-map"
    />
  );
});

export { KakaoMapView };
export type { KakaoMapCommand, KakaoMapEvent, KakaoMapHandle };
