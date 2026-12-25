import type { Metadata } from 'next';
import { Inter, Nunito } from 'next/font/google';
import { AdminAuthProvider } from '@/lib/auth';
import './globals.css';

const nunito = Nunito({ subsets: ['latin', 'latin-ext'], variable: '--font-nunito', weight: ['600', '700', '800'] });
const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter' });

export const metadata: Metadata = { title: 'YDS Plus Admin', robots: { index: false, follow: false } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${nunito.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-primary-50/50 font-sans antialiased">
        <AdminAuthProvider>{children}</AdminAuthProvider>
      </body>
    </html>
  );
}
