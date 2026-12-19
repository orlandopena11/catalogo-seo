import SociosClient from './SociosClient';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://' + 'catalogo-seo' + '.' + 'vercel.app';

export const metadata = {
  title: 'Programa de Socios B2B | Publica Propiedades en Lima para Agentes y Constructoras',
  description:
    'Publica tu cartera de propiedades y proyectos inmobiliarios en Lima pagando 50% menos que en portales tradicionales. Sin contratos forzosos y con cero fuga de leads.',
  keywords: [
    'publicar propiedades en Lima',
    'portal inmobiliario para agentes MVCS',
    'publicar avisos inmobiliarios Perú',
    'alternativa a Urbania y Adondevivir',
    'publicar proyectos inmobiliarios Lima',
    'CRM inmobiliario Lima Perú',
  ],
  alternates: {
    canonical: '/socios',
  },
  openGraph: {
    type: 'website',
    locale: 'es_PE',
    url: SITE_URL + '/socios',
    title: 'Programa de Socios | Publica Propiedades en Lima con 50% de Ahorro',
    description:
      'Únete como Agente MVCS, Constructora o Propietario en Lima. Contacto directo sin fuga de clientes y simulador hipotecario integrado.',
  },
};

export default function SociosPage() {
  const jsonLd = {
    '@context': 'https://' + 'schema.org',
    '@type': 'Service',
    name: 'Programa de Socios Inmobiliarios B2B en Lima',
    provider: {
      '@type': 'RealEstateAgent',
      name: 'Inmobiliaria Orlando Peña',
      url: SITE_URL,
      areaServed: {
        '@type': 'City',
        name: 'Lima, Perú',
      },
    },
    description:
      'Plataforma de publicación de inmuebles y proyectos en Lima para agentes MVCS, constructoras y propietarios con contacto directo.',
    url: SITE_URL + '/socios',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SociosClient />
    </>
  );
}
