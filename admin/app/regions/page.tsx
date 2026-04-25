'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { KakaoMap } from '@/components/KakaoMap';

type Row = { geohash: string; post_count: number; lng: number; lat: number };

export default function RegionsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [windowDays, setWindowDays] = useState(7);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .rpc('admin_top_regions', { window: `${windowDays} days`, limit_n: 20 })
      .then(({ data }) => setRows((data ?? []) as Row[]));
  }, [windowDays]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">핫 지역</h1>
        <div className="flex gap-2">
          {[1, 7, 30].map((d) => (
            <button
              key={d}
              onClick={() => setWindowDays(d)}
              className={`rounded-md px-3 py-1 text-sm ${
                d === windowDays ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
              }`}
            >
              {d}일
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="h-96 overflow-hidden rounded-lg border border-gray-200 bg-white">
          <KakaoMap
            markers={rows.map((r) => ({
              lng: r.lng,
              lat: r.lat,
              label: `${r.geohash} (${r.post_count})`,
            }))}
          />
        </div>
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-2">geohash</th>
                <th className="px-4 py-2">글 수</th>
                <th className="px-4 py-2">중심 좌표</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.geohash} className="border-t border-gray-100">
                  <td className="px-4 py-2 font-mono">{r.geohash}</td>
                  <td className="px-4 py-2">{r.post_count}</td>
                  <td className="px-4 py-2 text-xs text-gray-500">
                    {r.lat.toFixed(4)}, {r.lng.toFixed(4)}
                  </td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-gray-400">
                    데이터가 없어요.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
