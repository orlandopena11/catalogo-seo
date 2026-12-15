export default function robots() {
    const baseUrl =
      process.env.NEXT_PUBLIC_SITE_URL || 'https://' + 'catalogo-seo' + '.' + 'vercel.app';
  
    return {
      rules: [
        {
          userAgent: '*',
          allow: '/',
          disallow: ['/admin', '/login'],
        },
      ],
      sitemap: `${baseUrl}/sitemap.xml`,
    };
  }
  