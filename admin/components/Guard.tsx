'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase';

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<'checking' | 'allowed' | 'denied'>('checking');

  useEffect(() => {
    const supabase = createClient();
    let mounted = true;

    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        if (mounted && pathname !== '/login') router.replace('/login');
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', u.user.id)
        .single();
      if (!mounted) return;
      if (profile?.role === 'admin') setState('allowed');
      else setState('denied');
    })();

    return () => {
      mounted = false;
    };
  }, [pathname, router]);

  if (pathname === '/login') return <>{children}</>;
  if (state === 'checking') {
    return <div className="p-8 text-gray-500">권한 확인 중…</div>;
  }
  if (state === 'denied') {
    return <div className="p-8 text-red-600">관리자 권한이 없습니다.</div>;
  }
  return <>{children}</>;
}
