import type { Metadata, Viewport } from 'next';
import { Inter, Poppins } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import { StructuredData } from '@/components/structured-data';
import { FunnelTracker } from '@/components/funnel-tracker';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-headline',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#000168',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://ministrymotion.com'),
  title: {
    default: 'MinistryMotion - lift everyone who cares',
    template: '%s | MinistryMotion',
  },
  description:
    'The complete platform for worship ministry. Plan services, develop your team with AI vocal coaching, analyze performance, and unify communications — all in one place.',
  alternates: { canonical: '/' },
  keywords: [
    'worship team management',
    'AI vocal coaching',
    'church software',
    'worship planning',
    'service analytics',
    'church management',
    'volunteer scheduling',
    'ministry platform',
  ],
  openGraph: {
    title: 'MinistryMotion - lift everyone who cares',
    description:
      'Plan services, develop your team with AI, analyze performance, and unify communications. The complete worship ministry platform.',
    type: 'website',
    url: 'https://ministrymotion.com',
    siteName: 'MinistryMotion',
    locale: 'en_US',
    images: [
      {
        url: '/app/dashboard.png',
        width: 2880,
        height: 1800,
        alt: 'MinistryMotion Worship Ministry Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MinistryMotion',
    description:
      'The complete platform for worship ministry. AI-powered vocal coaching, service planning, and team development.',
    images: ['/app/dashboard.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={cn(
          'font-sans antialiased',
          inter.variable,
          poppins.variable
        )}
        suppressHydrationWarning
      >
        <FunnelTracker />
        <StructuredData />
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistrations().then(function(registrations) {
                  for(let registration of registrations) {
                    registration.unregister();
                  }
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
