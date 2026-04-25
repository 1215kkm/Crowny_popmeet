'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { MetricLine } from '@/components/Charts';

type Row = { day: string; selected: number; no_shows: number; rate: number };

export default function WarningsPage() {
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    const supabase = createClient();
    supabase.rpc('admin_no_show_rate', { days: 30 }).then(({ data }) => {
      setRows((data ?? []) as Row[]);
    });
  }, []);

  const warningSeries = rows.map((r) => ({ day: r.day.slice(5), count: Number(r.no_shows) }));
  const rateSeries = rows.map((r) => ({ day: r.day.slice(5), count: Number(r.rate) }));

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">경고 / 노쇼율</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <MetricLine data={warningSeries} label="일별 경고 수" />
        <MetricLine data={rateSeries} label="일별 노쇼율 (%)" />
      </div>
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">날짜</th>
              <th className="px-4 py-2">선정/참여</th>
              <th className="px-4 py-2">경고</th>
              <th className="px-4 py-2">노쇼율</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.day} className="border-t border-gray-100">
                <td className="px-4 py-2">{r.day}</td>
                <td className="px-4 py-2">{r.selected}</td>
                <td className="px-4 py-2">{r.no_shows}</td>
                <td className="px-4 py-2">{r.rate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
