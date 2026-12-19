import ColaboradoresClient from './ColaboradoresClient';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://' + 'catalogo-seo' + '.' + 'vercel.app';

export const metadata = {
  title: 'Red de Colaboradores Inmobiliarios en Lima | Gana Ingresos Extra por Captación',
  description:
    'Únete como captador territorial en tu distrito de Lima. Gana comisiones semanales tomando fotos de propiedades en venta y porcentajes por cierre de venta inmobiliaria, sin horario fijo.',
  keywords: [
    'trabajo captador inmobiliario Lima',
    'ganar dinero recomendando propiedades Lima',
    'ingresos extra bienes raíces Perú',
    'colaborador inmobiliario sin experiencia Lima',
    'comisiones por captación de inmuebles Perú',
    'empleo independiente inmobiliaria Lima',
  ],
  alternates: {
    canonical: '/colaboradores',
  },
  openGraph: {
    type: 'website',
    locale: 'es_PE',
    url: SITE_URL + '/colaboradores',
    title: 'Red de Colaboradores Territoriales en Lima | Ingresos Extra en Bienes Raíces',
    description:
      'Calcula tus ganancias en tiempo real y postula como colaborador inmobiliario en tu distrito de Lima.',
  },
};

export default function ColaboradoresPage() {
  const jsonLd = {
    '@context': 'https://' + 'schema.org',
    '@type': 'WebPage',
    name: 'Red de Colaboradores Territoriales Inmobiliarios en Lima',
    description:
      'Programa de captadores inmobiliarios independientes en Lima con comisiones semanales por publicación y bonos por cierre de venta.',
    url: SITE_URL + '/colaboradores',
    publisher: {
      '@type': 'RealEstateAgent',
      name: 'Inmobiliaria Orlando Peña',
      url: SITE_URL,
      areaServed: {
        '@type': 'City',
        name: 'Lima, Perú',
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ColaboradoresClient />
    </>
  );
}
