import type { Metadata } from 'next';

const title = 'MinistryMotion — Complete Platform for Worship Ministry';
const description =
  'Plan services, develop your team with AI vocal coaching, analyze performance, and unify communications — all in one place.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/home' },
  openGraph: {
    title,
    description,
    url: 'https://ministrymotion.com/home',
    type: 'website',
    siteName: 'MinistryMotion',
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
    title,
    description,
    images: ['/app/dashboard.png'],
  },
};

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
