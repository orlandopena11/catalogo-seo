import ColaboradoresClient from './ColaboradoresClient';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://' + 'catalogo-seo' + '.' + 'vercel.app';

export const metadata = {
  title: 'Trabajo en Lima Sin Experiencia | Gana Comisiones Semanales Usando tu Celular',
  description:
    'Oportunidad de trabajo en Lima para jóvenes extrovertidos y dinámicos con buen manejo de apps móviles: gana desde S/ 25 por propiedad captada + comisiones en dólares por cierre. Sin experiencia, sin contactos previos y sin horario fijo.',
  keywords: [
    'trabajo lima',
    'trabajo',
    'trabajos en lima sin experiencia',
    'trabajo independiente lima',
    'trabajo comercial de campo lima',
    'ganar dinero extra en lima',
    'trabajo con celular lima',
    'captador de propiedades lima',
  ],
  alternates: {
    canonical: '/colaboradores',
  },
  openGraph: {
    type: 'website',
    locale: 'es_PE',
    url: SITE_URL + '/colaboradores',
    title: 'Trabajo en Lima Sin Experiencia | Gana Comisiones Semanales con tu Celular',
    description:
      'Ideal para personas extrovertidas que manejan bien las apps en su smartphone y no tienen miedo a conversar con propietarios en Lima. Pagos semanales y sin horario fijo.',
  },
};

const PREGUNTAS_FRECUENTES_TRABAJO = [
  {
    pregunta: '¿Necesito experiencia previa o contactos para este trabajo en Lima?',
    respuesta:
      'No necesitas experiencia previa ni cartera de contactos. Buscamos jóvenes y personas extrovertidas, con facilidad para conversar con propietarios que tienen carteles de "Se Vende" o "Se Alquila" en su fachada y buen manejo de aplicaciones móviles desde su smartphone.',
  },
  {
    pregunta: '¿Qué hago exactamente en campo y qué hace la inmobiliaria?',
    respuesta:
      'Tu labor es ágil: ubicas inmuebles en venta o alquiler en tu distrito, conversas cordialmente con el propietario para obtener los datos básicos, tomas 15 fotos claras con tu teléfono y subes la información desde nuestra app. Nuestro equipo legal y comercial MVCS se encarga de las visitas, negociación y cierre.',
  },
  {
    pregunta: '¿Cuánto se gana y cuándo realizan los pagos?',
    respuesta:
      'Los pagos son semanales vía transferencia bancaria contra emisión de Recibo por Honorarios electrónico (RHE). Ganas desde S/ 25 por cada inmueble validado y publicado, más comisiones en dólares por cierre de venta o alquiler.',
  },
  {
    pregunta: '¿Es un trabajo con horario fijo o de oficina?',
    respuesta:
      'No. Es un trabajo de campo 100% flexible y sin horario fijo: tú organizas tus propios días y horas para recorrer las zonas comerciales y residenciales de Lima.',
  },
  {
    pregunta: '¿En qué distritos de Lima puedo captar propiedades?',
    respuesta:
      'Puedes trabajar en toda Lima Metropolitana, con alta demanda en Lima Top (Miraflores, San Isidro, Santiago de Surco, La Molina, San Borja, Barranco) y Lima Moderna (Jesús María, Lince, Magdalena del Mar, Pueblo Libre, San Miguel, Surquillo).',
  },
];

export default function ColaboradoresPage() {
  const jsonLd = [
    {
      '@context': 'https://' + 'schema.org',
      '@type': 'JobPosting',
      title: 'Captador Comercial de Propiedades en Campo (Sin Experiencia)',
      description:
        'Oportunidad de trabajo independiente en Lima para personas extrovertidas con buen manejo de aplicaciones móviles. Identifica inmuebles en venta o alquiler en tu distrito, toma fotografías con tu celular y envía los datos del propietario. Pagos semanales desde S/ 25 por aviso publicado más comisiones en dólares por cierre.',
      datePosted: '2026-12-19',
      employmentType: 'CONTRACTOR',
      hiringOrganization: {
        '@type': 'Organization',
        name: 'Inmobiliaria Orlando Peña',
        sameAs: SITE_URL,
      },
      jobLocation: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Lima',
          addressRegion: 'Lima',
          addressCountry: 'PE',
        },
      },
      baseSalary: {
        '@type': 'MonetaryAmount',
        currency: 'PEN',
        value: {
          '@type': 'QuantitativeValue',
          minValue: 25,
          unitText: 'WEEK',
        },
      },
    },
    {
      '@context': 'https://' + 'schema.org',
      '@type': 'FAQPage',
      mainEntity: PREGUNTAS_FRECUENTES_TRABAJO.map((faq) => ({
        '@type': 'Question',
        name: faq.pregunta,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.respuesta,
        },
      })),
    },
  ];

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
