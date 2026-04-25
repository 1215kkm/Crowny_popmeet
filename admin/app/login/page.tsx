'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';

function toE164(raw: string) {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('010')) return '+82' + digits.slice(1);
  if (digits.startsWith('82')) return '+' + digits;
  if (digits.startsWith('+')) return raw;
  return digits ? '+' + digits : '';
}

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [token, setToken] = useState('');
  const [stage, setStage] = useState<'phone' | 'verify'>('phone');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({ phone: toE164(phone) });
    setBusy(false);
    if (error) setError(error.message);
    else setStage('verify');
  };

  const verify = async () => {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.verifyOtp({
      phone: toE164(phone),
      token,
      type: 'sms',
    });
    setBusy(false);
    if (error || !data.session) {
      setError(error?.message ?? '인증 실패');
      return;
    }
    router.replace('/');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-sm space-y-4 rounded-lg border border-gray-200 bg-white p-6">
        <h1 className="text-xl font-bold">관리자 로그인</h1>
        {stage === 'phone' ? (
          <>
            <input
              className="w-full rounded-md border border-gray-300 px-3 py-2"
              placeholder="010-1234-5678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <button
              onClick={send}
              disabled={busy}
              className="w-full rounded-md bg-blue-600 px-4 py-2 font-semibold text-white"
            >
              인증번호 받기
            </button>
          </>
        ) : (
          <>
            <input
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-center text-lg tracking-widest"
              placeholder="6자리"
              maxLength={6}
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <button
              onClick={verify}
              disabled={busy || token.length < 6}
              className="w-full rounded-md bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              확인
            </button>
          </>
        )}
        {error ? <div className="text-sm text-red-600">{error}</div> : null}
      </div>
    </div>
  );
}
