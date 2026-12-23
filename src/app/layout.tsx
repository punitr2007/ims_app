import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Analytics } from '@vercel/analytics/next';
import { PWAInstallBanner } from '@/components/pwa/PWAInstallBanner';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'NSUT Circulars — every IMS notice, searchable',
  description:
    'Search and read every official NSUT circular, datesheet and notice posted on IMS, with PDFs that open in one tap. Unofficial, student-built.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/logo-192.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black',
    title: 'NSUT Circulars',
  },
  other: {
    'darkreader-lock': '',
    'mobile-web-app-capable': 'yes',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#000000',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        {children}

        <footer className="column site-foot">
          <p>
            Unofficial, student-built reader for the Netaji Subhas University of Technology notice board. Every circular
            and document belongs to NSUT and is served from{' '}
            <a href="https://www.imsnsit.org/imsnsit/notifications.php" className="underline underline-offset-2 hover:text-white">
              imsnsit.org
            </a>
            .
          </p>
        </footer>

        <PWAInstallBanner />

        <script
          dangerouslySetInnerHTML={{
            __html: `if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}`,
          }}
        />
        <Analytics />
      </body>
    </html>
  );
}
