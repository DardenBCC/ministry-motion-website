import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/studio/', '/super-admin/', '/admin/', '/debug/', '/test-'],
      },
    ],
    sitemap: 'https://ministrymotion.com/sitemap.xml',
    host: 'https://ministrymotion.com',
  };
}
