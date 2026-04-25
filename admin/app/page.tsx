'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase';
import { MetricCard, MetricLine } from '@/components/Charts';

type Overview = {
  signups_today: number;
  dau: number;
  wau: number;
  mau: number;
  posts_today: number;
  completed_total: number;
  warnings_total: number;
};

type SeriesRow = { day: string; count: number };

export default function OverviewPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [signups, setSignups] = useState<SeriesRow[]>([]);
  const [posts, setPosts] = useState<SeriesRow[]>([]);
  const [warnings, setWarnings] = useState<SeriesRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const [ov, s, p, w] = await Promise.all([
        supabase.rpc('admin_overview'),
        supabase.rpc('admin_metric_series', { metric: 'signups', days: 30 }),
        supabase.rpc('admin_metric_series', { metric: 'posts', days: 30 }),
        supabase.rpc('admin_metric_series', { metric: 'warnings', days: 30 }),
      ]);
      if (ov.error) setError(ov.error.message);
      setOverview(ov.data as Overview);
      setSignups(((s.data ?? []) as { day: string; count: number }[]).map(toRow));
      setPosts(((p.data ?? []) as { day: string; count: number }[]).map(toRow));
      setWarnings(((w.data ?? []) as { day: string; count: number }[]).map(toRow));
    })();
  }, []);

  if (error) return <div className="text-red-600">{error}</div>;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">개요</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <MetricCard label="오늘 가입" value={overview?.signups_today ?? '-'} />
        <MetricCard label="DAU" value={overview?.dau ?? '-'} hint="최근 24h" />
        <MetricCard label="WAU" value={overview?.wau ?? '-'} hint="최근 7일" />
        <MetricCard label="MAU" value={overview?.mau ?? '-'} hint="최근 30일" />
        <MetricCard label="오늘 글" value={overview?.posts_today ?? '-'} />
        <MetricCard label="완료 모임 누적" value={overview?.completed_total ?? '-'} />
        <MetricCard label="경고 누적" value={overview?.warnings_total ?? '-'} />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <MetricLine data={signups} label="가입자 (30일)" />
        <MetricLine data={posts} label="글 (30일)" />
        <MetricLine data={warnings} label="경고 (30일)" />
      </div>
    </div>
  );
}

function toRow(r: { day: string; count: number }) {
  return { day: r.day.slice(5), count: Number(r.count) };
}
