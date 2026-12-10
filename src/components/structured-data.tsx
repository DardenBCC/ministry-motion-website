export function StructuredData() {
  const baseUrl = 'https://ministrymotion.com';
  const description =
    'The complete platform for worship ministry. Plan services, develop your team with AI vocal coaching, analyze performance, and unify communications — all in one place.';

  const data = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'MinistryMotion',
      url: baseUrl,
      description,
      logo: `${baseUrl}/icons/icon-512x512.png`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'MinistryMotion',
      url: baseUrl,
      description,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'MinistryMotion',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: baseUrl,
      description,
      image: `${baseUrl}/app/dashboard.png`,
      audience: {
        '@type': 'Audience',
        audienceType: 'Worship directors, praise leaders, and church ministry teams',
      },
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
