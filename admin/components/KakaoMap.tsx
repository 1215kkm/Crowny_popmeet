'use client';

import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    kakao: any;
  }
}

type Marker = { lng: number; lat: number; label?: string; weight?: number };

type Props = {
  markers: Marker[];
  center?: { lng: number; lat: number };
  level?: number;
};

const SCRIPT_ID = 'kakao-maps-sdk';

export function KakaoMap({ markers, center, level = 9 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
    if (!key || !ref.current) return;

    const init = () => {
      window.kakao.maps.load(() => {
        if (!ref.current) return;
        mapRef.current = new window.kakao.maps.Map(ref.current, {
          center: new window.kakao.maps.LatLng(
            center?.lat ?? 37.5665,
            center?.lng ?? 126.978,
          ),
          level,
        });
      });
    };

    if (window.kakao?.maps) {
      init();
    } else if (!document.getElementById(SCRIPT_ID)) {
      const s = document.createElement('script');
      s.id = SCRIPT_ID;
      s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${key}&autoload=false`;
      s.onload = init;
      document.head.appendChild(s);
    } else {
      const t = setInterval(() => {
        if (window.kakao?.maps) {
          clearInterval(t);
          init();
        }
      }, 50);
      return () => clearInterval(t);
    }
  }, [center?.lat, center?.lng, level]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !window.kakao) return;
    const markersOnMap: any[] = [];
    markers.forEach((m) => {
      const marker = new window.kakao.maps.Marker({
        position: new window.kakao.maps.LatLng(m.lat, m.lng),
        title: m.label,
      });
      marker.setMap(map);
      markersOnMap.push(marker);
    });
    return () => {
      markersOnMap.forEach((mk) => mk.setMap(null));
    };
  }, [markers]);

  return <div ref={ref} style={{ width: '100%', height: '100%' }} />;
}
