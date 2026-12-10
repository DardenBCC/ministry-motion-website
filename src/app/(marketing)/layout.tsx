import type { Metadata } from 'next';
import { MarketingLayout as MarketingLayoutWrapper } from '@/components/marketing/MarketingLayout';

export const metadata: Metadata = {
  title: 'MinistryMotion - lift everyone who cares',
  description: 'The complete platform for worship ministry. Plan services, develop your team with AI vocal coaching, analyze performance, and unify communications—all in one place.',
  keywords: ['worship team management', 'AI vocal coaching', 'church software', 'worship planning', 'service analytics', 'church management', 'volunteer scheduling'],
  openGraph: {
    title: 'MinistryMotion - lift everyone who cares',
    description: 'Plan services, develop your team with AI, analyze performance, and unify communications. The complete worship ministry platform.',
    type: 'website',
    images: [{ url: '/app/dashboard.png', width: 2880, height: 1800, alt: 'MinistryMotion Worship Ministry Platform' }],
  },
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MarketingLayoutWrapper>{children}</MarketingLayoutWrapper>;
}
