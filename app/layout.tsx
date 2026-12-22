import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque } from 'next/font/google';
import './globals.css';

// One display weight, latin only, self-hosted at build: keeps the page light.
const display = Bricolage_Grotesque({ subsets: ['latin'], weight: '700', variable: '--font-display', display: 'swap' });

export const metadata: Metadata = {
  title: 'Akira: Family Movie Finder',
  description: 'Find family movies by content boundaries and positive values, on the streaming apps you already have.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg' },
};
export const viewport: Viewport = { themeColor: '#0d9488', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={display.variable} suppressHydrationWarning>
      <head>
        {/* Apply saved/system theme before paint to avoid a flash */}
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('akira:theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
