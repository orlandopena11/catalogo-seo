import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import HeaderPrincipal from '@/components/HeaderPrincipal';
import BloqueConversionSeo from '@/components/BloqueConversionSeo';
import { resolverUrlPortada } from '@/lib/cloudinary';


const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://' + 'catalogo-seo' + '.' + 'vercel.app';

export async function generateMetadata({ params }) {
  const { slug } = await params;

  const { data: articulo } = await supabase
    .from('articulos_guia')
    .select('titulo, resumen, etiquetas, imagen_portada_url, created_at')
    .eq('slug', slug)
    .eq('publicado', true)
    .maybeSingle();

  if (!articulo) {
    return { title: 'Guía no encontrada' };
  }

  const resumenLimpio = String(articulo.resumen || articulo.titulo)
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const urlCanonico = SITE_URL + '/guias/' + slug;
  const urlPortadaOg = resolverUrlPortada(articulo.imagen_portada_url);

  return {
    title: articulo.titulo,
    description: resumenLimpio,
    keywords: [
      ...(Array.isArray(articulo.etiquetas) ? articulo.etiquetas : []),
      'inmobiliaria Lima',
      'consejos propietarios Perú',
    ],
    alternates: {
      canonical: '/guias/' + slug,
    },
    openGraph: {
      type: 'article',
      locale: 'es_PE',
      url: urlCanonico,
      title: articulo.titulo,
      description: resumenLimpio,
      publishedTime: articulo.created_at || undefined,
      images: urlPortadaOg ? [{ url: urlPortadaOg }] : [],
    },
  };
}


export default async function ArticuloGuiaPage({ params }) {
  const { slug } = await params;

  const { data: articulo } = await supabase
    .from('articulos_guia')
    .select(
      'id, titulo, slug, categoria, resumen, contenido_html, imagen_portada_url, tiempo_lectura_min, etiquetas, created_at'
    )
    .eq('slug', slug)
    .eq('publicado', true)
    .maybeSingle();

    if (!articulo) {
      notFound();
    }
  
    const { data: articulosRelacionados } = await supabase
      .from('articulos_guia')
      .select('titulo, slug')
      .eq('publicado', true)
      .eq('categoria', articulo.categoria)
      .neq('slug', slug)
      .order('created_at', { ascending: false })
      .limit(5);
  
    const listaRelacionados = Array.isArray(articulosRelacionados) ? articulosRelacionados : [];
  


  const listaEtiquetas = Array.isArray(articulo.etiquetas) ? articulo.etiquetas : [];
  const categoriaNormalizada = String(articulo.categoria || '').toLowerCase();
  const slugNormalizado = String(articulo.slug || '').toLowerCase();

  const esTemaAgendarCita =
    slugNormalizado.includes('documentos') ||
    slugNormalizado.includes('requisitos-para-vender') ||
    slugNormalizado.includes('contrato-de-alquiler') ||
    slugNormalizado.includes('inquilino-moroso') ||
    slugNormalizado.includes('como-tomar-fotos') ||
    slugNormalizado.includes('donde-publicar') ||
    slugNormalizado.includes('declaratoria-de-fabrica') ||
    slugNormalizado.includes('sucesion-intestada') ||
    slugNormalizado.includes('aun-la-estoy-pagando') ||
    slugNormalizado.includes('sin-intermediarios') ||
    slugNormalizado.includes('rapido-en-lima') ||
    slugNormalizado.includes('usufructo') ||
    slugNormalizado.includes('acciones-y-derechos');

  let ctaPrincipal = {
    etiqueta: 'CATÁLOGO VERIFICADO EN LIMA',
    titulo: 'Explora propiedades disponibles en Lima Top y Lima Moderna',
    descripcion: 'Filtra casas y departamentos verificados por distrito, metraje y presupuesto con contacto directo.',
    botonTexto: 'Ver Catálogo de Propiedades →',
    href: '/',
    colorCaja: 'from-blue-50 to-indigo-50 border-[#006aff]',
  };

  if (slugNormalizado.includes('impuesto') || slugNormalizado.includes('alcabala')) {
    ctaPrincipal = {
      etiqueta: 'HERRAMIENTA TRIBUTARIA GRATUITA',
      titulo: 'Calcula gratis los impuestos antes de comprar o vender tu propiedad',
      descripcion: 'Simula en segundos el Impuesto de Alcabala (3%) e Impuesto a la Renta de 2da Categoría (5%).',
      botonTexto: 'Ir a Calculadora de Impuestos →',
      href: '/impuestos',
      colorCaja: 'from-sky-50 to-blue-50 border-[#006aff]',
    };
  } else if (categoriaNormalizada.includes('financiamiento') || slugNormalizado.includes('hipotecario')) {
    ctaPrincipal = {
      etiqueta: 'SIMULADOR HIPOTECARIO GRATUITO',
      titulo: 'Evalúa tu crédito hipotecario antes de ofertar',
      descripcion: 'Compara cuotas referenciales por plazo, ajusta tus ingresos y recibe tu cronograma por correo.',
      botonTexto: 'Ir al Simulador de Hipoteca →',
      href: '/hipoteca',
      colorCaja: 'from-blue-50 to-indigo-50 border-[#006aff]',
    };
  } else if (categoriaNormalizada.includes('valorizaci') || slugNormalizado.includes('tasacion') || slugNormalizado.includes('precio-metro')) {
    ctaPrincipal = {
      etiqueta: 'HERRAMIENTA OFICIAL GRATUITA',
      titulo: 'Conoce el valor comercial real de tu propiedad en Lima',
      descripcion: 'Ingresa los datos de tu casa o departamento y recibe un informe estimado basado en precios por m² en tu distrito.',
      botonTexto: 'Ir a Valorización Gratuita Ahora →',
      href: '/valorizacion',
      colorCaja: 'from-emerald-50 to-teal-50 border-emerald-500',
    };
  } else if (esTemaAgendarCita || categoriaNormalizada.includes('legal')) {
    ctaPrincipal = {
      etiqueta: 'ASESORÍA ESTRATÉGICA 1 A 1',
      titulo: 'Obtén el justiprecio y vende o alquila tu propiedad con respaldo profesional',
      descripcion: 'Reserva tu cita con nuestro equipo para analizar tu inmueble, revisar tu documentación y trazar la mejor estrategia comercial.',
      botonTexto: 'Agendar Cita Ahora →',
      href: '/agendar-cita',
      colorCaja: 'from-amber-50 to-yellow-50 border-[#ffb91d]',
    };
  } else if (categoriaNormalizada.includes('agente')) {
    ctaPrincipal = {
      etiqueta: 'PROGRAMA DE SOCIOS MVCS',
      titulo: '¿Eres Agente Inmobiliario con registro vigente en el MVCS?',
      descripcion: 'Publica tu cartera en Lima pagando 50% menos que en portales tradicionales y sin fuga de leads.',
      botonTexto: 'Postular como Agente Socio →',
      href: '/socios?rol=agente',
      colorCaja: 'from-amber-50 to-orange-50 border-[#ffb91d]',
    };
  } else if (categoriaNormalizada === 'venta') {
    ctaPrincipal = {
      etiqueta: 'PUBLICA TU INMUEBLE EN LIMA',
      titulo: '¿Deseas vender tu casa o departamento al valor real de mercado?',
      descripcion: 'Registra tu propiedad en nuestra plataforma para conectarte con compradores calificados y respaldo profesional.',
      botonTexto: 'Registrar mi Propiedad para Vender →',
      href: '/socios?rol=propietario_venta',
      colorCaja: 'from-amber-50 to-yellow-50 border-[#ffb91d]',
    };
  } else if (categoriaNormalizada === 'alquiler') {
    ctaPrincipal = {
      etiqueta: 'ALQUILA CON SEGURIDAD LEGAL',
      titulo: '¿Tienes un departamento o casa disponible para alquilar en Lima?',
      descripcion: 'Registra tu inmueble en alquiler, filtra inquilinos solventes y protege tu patrimonio con contrato legalizado.',
      botonTexto: 'Registrar mi Propiedad en Alquiler →',
      href: '/socios?rol=propietario_alquiler',
      colorCaja: 'from-emerald-50 to-teal-50 border-emerald-500',
    };
  }



  const resumenLimpio = String(articulo.resumen || '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/\.[a-z0-9_-]+\s*\{[^}]*\}/gi, ' ')
    .replace(/[a-z0-9_-]+\s*\{[^}]*\}/gi, ' ')
    .replace(/\/\*[\s\S]*?(\*\/|$)/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const contenidoMejorado = String(articulo.contenido_html || '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[^>]*docs\.google\.com\/forms[^>]*>[\s\S]*?<\/iframe>/gi, '')
    .replace(/\/(s|w)\d+(-h\d+)?(-c)?\//gi, '/s1600/')
    .replace(/=(s|w)\d+(-h\d+)?(-c)?(-rw)?(?=["'\s])/gi, '=s1600')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/<a[^>]*blogspot\.com[^>]*>[\s\S]*?<\/a>/gi, '')
    .replace(/https?:\/\/[^\s<"]*blogspot\.com[^\s<"]*/gi, '');

    const urlPortada = resolverUrlPortada(articulo.imagen_portada_url);

    const jsonLd = [
      {
        '@context': 'https://' + 'schema.org',
        '@type': 'Article',
        headline: articulo.titulo,
        description: resumenLimpio || articulo.titulo,
        image: urlPortada ? [urlPortada] : undefined,
        datePublished: articulo.created_at || new Date().toISOString(),
        inLanguage: 'es-PE',
        author: {
          '@type': 'Organization',
          name: 'Inmobiliaria Orlando Peña',
          url: SITE_URL,
        },
        publisher: {
          '@type': 'Organization',
          name: 'Inmobiliaria Orlando Peña',
          url: SITE_URL,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': SITE_URL + '/guias/' + slug,
        },
      },
      {
        '@context': 'https://' + 'schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Guías Inmobiliarias', item: SITE_URL + '/guias' },
          { '@type': 'ListItem', position: 3, name: articulo.titulo, item: SITE_URL + '/guias/' + slug },
        ],
      },
    ];
  
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <HeaderPrincipal />
  
        <section className="bg-gradient-to-br from-[#002e50] via-[#003b66] to-[#00529b] text-white py-12 px-6">
          <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
            <Link
              href="/guias"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#ffb91d] hover:underline"
            >
              ← Volver a Guías Inmobiliarias
            </Link>
  
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/guias?categoria=${encodeURIComponent(articulo.categoria)}`}
                className="bg-[#ffb91d] text-[#002e50] text-xs sm:text-sm font-extrabold uppercase tracking-wider px-4 py-1.5 rounded-full shadow-xs"
              >
                {articulo.categoria}
              </Link>
              {articulo.tiempo_lectura_min && (
                <span className="text-xs sm:text-sm text-slate-200 font-semibold">
                  · {articulo.tiempo_lectura_min} min de lectura
                </span>
              )}
            </div>
  
            <h1 className="mt-4 text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-tight leading-tight text-white max-w-3xl">
              {articulo.titulo}
            </h1>
  
            {resumenLimpio && (
              <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-200 max-w-3xl">
                {resumenLimpio}
              </p>
            )}
          </div>
        </section>
  
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 -mt-6 pb-14">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-10">
            {urlPortada && (
              <img
                src={urlPortada}
                alt={articulo.titulo}
                loading="eager"
                className="mb-8 w-full max-h-[440px] object-cover rounded-xl border border-slate-200 mx-auto"
              />
            )}
  
          <article
            className="space-y-5 font-sans text-base sm:text-[17px] leading-relaxed text-slate-700 [&_p]:text-base sm:[&_p]:text-[17px] [&_p]:leading-relaxed [&_div]:text-base sm:[&_div]:text-[17px] [&_div]:leading-relaxed [&_div]:font-sans [&_li]:text-base sm:[&_li]:text-[17px] [&_li]:leading-relaxed [&_span]:!text-[inherit] [&_span]:!leading-[inherit] [&_span]:!font-sans [&_font]:!text-[inherit] [&_font]:!leading-[inherit] [&_font]:!font-sans [&_h1]:text-2xl sm:[&_h1]:text-3xl [&_h1]:font-extrabold [&_h1]:text-[#002e50] [&_h1]:mt-9 [&_h1]:mb-3 [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-[#002e50] [&_h2]:mt-9 [&_h2]:mb-3 [&_h2]:pb-2 [&_h2]:border-b [&_h2]:border-slate-100 [&_h3]:text-lg sm:[&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:mt-6 [&_h3]:mb-2 [&_strong]:font-bold [&_strong]:text-slate-900 [&_b]:font-bold [&_b]:text-slate-900 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2.5 [&_table]:w-full [&_table]:border-collapse [&_table]:my-6 [&_table]:text-sm [&_th]:bg-[#002e50] [&_th]:text-white [&_th]:font-bold [&_th]:p-3 [&_th]:text-left [&_td]:border [&_td]:border-slate-200 [&_td]:p-3 [&_tr:nth-child(even)]:bg-slate-50 [&_img]:w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-6 [&_a]:text-[#006aff] [&_a]:font-semibold [&_a]:underline"
            dangerouslySetInnerHTML={{ __html: contenidoMejorado }}
          />

          <div className={`my-10 bg-gradient-to-r ${ctaPrincipal.colorCaja} border-2 rounded-2xl p-6 sm:p-8 text-center shadow-xs`}>
            <span className="inline-block bg-[#002e50] text-[#ffb91d] text-xs font-extrabold uppercase tracking-wider px-3.5 py-1 rounded-full mb-2.5">
              {ctaPrincipal.etiqueta}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#002e50]">
              {ctaPrincipal.titulo}
            </h2>
            <p className="text-sm sm:text-base text-slate-700 mt-2 max-w-xl mx-auto leading-relaxed">
              {ctaPrincipal.descripcion}
            </p>
            <Link
              href={ctaPrincipal.href}
              className="mt-5 inline-block bg-[#006aff] hover:bg-blue-700 text-white font-extrabold text-sm sm:text-base px-7 py-3.5 rounded-xl shadow-md transition"
            >
              {ctaPrincipal.botonTexto}
            </Link>
          </div>

          {listaRelacionados.length > 0 && (
            <div className="mt-10 pt-7 border-t border-slate-200 text-center">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600 mb-4">
                Temas relacionados
              </h2>
              <div className="flex flex-wrap justify-center gap-2.5">
                {listaRelacionados.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/guias/${rel.slug}`}
                    className="text-sm font-semibold px-4 py-2 rounded-full border border-slate-300 bg-slate-50 text-slate-800 hover:border-[#006aff] hover:bg-blue-50 hover:text-[#006aff] transition"
                  >
                    {rel.titulo}
                  </Link>
                ))}
              </div>
            </div>
          )}

        </div>

        <BloqueConversionSeo categoria={articulo.categoria} />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </main>
    </div>
  );
}
