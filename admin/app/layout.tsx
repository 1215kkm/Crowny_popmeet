import './globals.css';
import Link from 'next/link';
import { AdminGuard } from '@/components/Guard';

export const metadata = {
  title: 'Crowny popmeet · Admin',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-gray-50 text-gray-900">
        <AdminGuard>
          <div className="flex min-h-screen">
            <aside className="w-56 border-r border-gray-200 bg-white p-4">
              <div className="mb-6 text-lg font-bold">Crowny admin</div>
              <nav className="flex flex-col gap-1 text-sm">
                <NavLink href="/">개요</NavLink>
                <NavLink href="/regions">핫 지역</NavLink>
                <NavLink href="/users">사용자</NavLink>
                <NavLink href="/warnings">경고/노쇼</NavLink>
              </nav>
            </aside>
            <main className="flex-1 p-6">{children}</main>
          </div>
        </AdminGuard>
      </body>
    </html>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-md px-3 py-2 text-gray-700 hover:bg-gray-100 hover:text-gray-900"
    >
      {children}
    </Link>
  );
}
