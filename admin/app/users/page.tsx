'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase';

type User = {
  id: string;
  nickname: string;
  phone: string;
  trust_score: number;
  warning_count: number;
  status: 'active' | 'suspended' | 'banned';
  suspended_until: string | null;
  created_at: string;
};

export default function UsersPage() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<User[]>([]);
  const [busy, setBusy] = useState(false);

  const search = async () => {
    setBusy(true);
    const supabase = createClient();
    const { data } = await supabase.rpc('admin_search_users', { q, limit_n: 50 });
    setRows((data ?? []) as User[]);
    setBusy(false);
  };

  const setStatus = async (
    id: string,
    new_status: 'active' | 'suspended' | 'banned',
    days?: number,
  ) => {
    const supabase = createClient();
    const until = days ? new Date(Date.now() + days * 86400_000).toISOString() : null;
    const reason = prompt('사유를 입력하세요 (선택)') ?? '';
    const { error } = await supabase.rpc('admin_set_user_status', {
      target: id,
      new_status,
      until,
      reason,
    });
    if (error) alert(error.message);
    else search();
  };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-bold">사용자</h1>
      <div className="flex gap-2">
        <input
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
          placeholder="닉네임 또는 전화번호"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search()}
        />
        <button
          onClick={search}
          disabled={busy}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
        >
          검색
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">닉네임</th>
              <th className="px-4 py-2">전화번호</th>
              <th className="px-4 py-2">신뢰도</th>
              <th className="px-4 py-2">경고</th>
              <th className="px-4 py-2">상태</th>
              <th className="px-4 py-2">가입일</th>
              <th className="px-4 py-2">조치</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-t border-gray-100">
                <td className="px-4 py-2 font-medium">{u.nickname}</td>
                <td className="px-4 py-2 font-mono text-xs">{u.phone}</td>
                <td className="px-4 py-2">{u.trust_score}</td>
                <td className="px-4 py-2">{u.warning_count}</td>
                <td className="px-4 py-2">
                  <span
                    className={`rounded px-2 py-0.5 text-xs ${
                      u.status === 'active'
                        ? 'bg-green-100 text-green-700'
                        : u.status === 'suspended'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {u.status}
                  </span>
                </td>
                <td className="px-4 py-2 text-xs text-gray-500">
                  {new Date(u.created_at).toLocaleDateString()}
                </td>
                <td className="px-4 py-2">
                  {u.status === 'active' ? (
                    <button
                      onClick={() => setStatus(u.id, 'suspended', 7)}
                      className="text-xs text-yellow-700 hover:underline"
                    >
                      7일 정지
                    </button>
                  ) : (
                    <button
                      onClick={() => setStatus(u.id, 'active')}
                      className="text-xs text-green-700 hover:underline"
                    >
                      해제
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-gray-400">
                  검색 결과 없음
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
