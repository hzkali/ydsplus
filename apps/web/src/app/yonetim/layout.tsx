import type { Metadata } from 'next';
import { AdminAuthProvider } from '@/lib/admin-auth';

export const metadata: Metadata = { title: 'YDS Plus Admin', robots: { index: false, follow: false } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-primary-50/50">
      <AdminAuthProvider>{children}</AdminAuthProvider>
    </div>
  );
}
