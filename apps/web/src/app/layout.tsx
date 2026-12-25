import type { Metadata } from 'next';
import { Inter, Nunito } from 'next/font/google';
import { AuthProvider } from '@/lib/auth';
import './globals.css';

const nunito = Nunito({ subsets: ['latin', 'latin-ext'], variable: '--font-nunito', weight: ['600', '700', '800'] });
const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'YDS Plus — YDS, e-YDS ve YÖKDİL hazırlık',
  description: 'Seviyeni ölç, sınav tarihine göre günlük planını al, her gün ilerlemeni gör.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${nunito.variable} ${inter.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
