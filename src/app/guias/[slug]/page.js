import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import HeaderPrincipal from '@/components/HeaderPrincipal';
import BloqueConversionSeo from '@/components/BloqueConversionSeo';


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
      images: articulo.imagen_portada_url ? [{ url: articulo.imagen_portada_url }] : [],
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


  const listaEtiquetas = Array.isArray(articulo.etiquetas) ? articulo.etiquetas : [];
  const esGuiaValoracion = String(articulo.slug || '').includes('valoracion');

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


    const jsonLd = [
      {
        '@context': 'https://' + 'schema.org',
        '@type': 'Article',
        headline: articulo.titulo,
        description: resumenLimpio || articulo.titulo,
        image: articulo.imagen_portada_url ? [articulo.imagen_portada_url] : undefined,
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
  
        <section className="bg-gradient-to-br from-[#002e50] via-[#003b66] to-[#00529b] text-white py-10 px-6">
          <div className="max-w-4xl mx-auto">
            <Link
              href="/guias"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ffb91d] hover:underline"
            >
              ← Volver a Guías Inmobiliarias
            </Link>
  
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Link
                href={`/guias?categoria=${encodeURIComponent(articulo.categoria)}`}
                className="bg-[#ffb91d] text-[#002e50] text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full"
              >
                {articulo.categoria}
              </Link>
              {articulo.tiempo_lectura_min && (
                <span className="text-xs text-slate-200 font-semibold">
                  · {articulo.tiempo_lectura_min} min de lectura
                </span>
              )}
            </div>
  
            <h1 className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight leading-snug text-white">
              {articulo.titulo}
            </h1>
  
            {resumenLimpio && (
              <p className="mt-3 text-base sm:text-lg leading-relaxed text-slate-200 max-w-3xl">
                {resumenLimpio}
              </p>
            )}
          </div>
        </section>
  
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 -mt-6 pb-14">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-10">
            {articulo.imagen_portada_url && (
              <img
                src={articulo.imagen_portada_url}
                alt={articulo.titulo}
                loading="eager"
                className="mb-8 w-full max-h-[440px] object-cover rounded-xl border border-slate-200"
              />
            )}
  
            <article
              className="space-y-4 font-sans text-base sm:text-[17px] leading-relaxed text-slate-700 [&_p]:text-base sm:[&_p]:text-[17px] [&_p]:leading-relaxed [&_div]:text-base sm:[&_div]:text-[17px] [&_div]:leading-relaxed [&_div]:font-sans [&_li]:text-base sm:[&_li]:text-[17px] [&_li]:leading-relaxed [&_span]:!text-[inherit] [&_span]:!leading-[inherit] [&_span]:!font-sans [&_font]:!text-[inherit] [&_font]:!leading-[inherit] [&_font]:!font-sans [&_h1]:text-2xl sm:[&_h1]:text-3xl [&_h1]:font-extrabold [&_h1]:text-[#002e50] [&_h1]:mt-8 [&_h1]:mb-3 [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-[#002e50] [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:text-lg sm:[&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:mt-6 [&_h3]:mb-2 [&_strong]:font-bold [&_strong]:text-slate-900 [&_b]:font-bold [&_b]:text-slate-900 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_img]:w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-6 [&_a]:text-[#006aff] [&_a]:font-semibold [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: contenidoMejorado }}
            />
  
            {esGuiaValoracion && (
              <div className="my-8 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-500 rounded-2xl p-6 sm:p-7 text-center shadow-xs">
                <span className="inline-block bg-emerald-600 text-white text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full mb-2">
                  HERRAMIENTA OFICIAL GRATUITA
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#002e50]">
                  Calcula el valor comercial real de tu propiedad en Lima
                </h2>
                <p className="text-sm text-slate-700 mt-1.5 max-w-xl mx-auto">
                  Ingresa los datos de tu casa o departamento y recibe un informe estimado basado en precios reales por m² en tu distrito.
                </p>
                <Link
                  href="/valorizacion"
                  className="mt-5 inline-block bg-[#006aff] hover:bg-blue-700 text-white font-extrabold text-sm sm:text-base px-7 py-3.5 rounded-xl shadow-md transition"
                >
                  Ir a Valorización Gratuita Ahora →
                </Link>
              </div>
            )}
  

{listaEtiquetas.length > 0 && (

          <div className="mt-10 pt-6 border-t border-slate-200">
            <h2 className="text-xs font-bold uppercase text-slate-500 mb-3">
              Temas relacionados
            </h2>
            <div className="flex flex-wrap gap-2">
              {listaEtiquetas.map((et) => (
                <Link
                  key={et}
                  href={`/guias?etiqueta=${encodeURIComponent(et)}`}
                  className="text-xs font-medium px-3 py-1 rounded-full border border-slate-300 text-slate-700 hover:border-[#006aff] hover:text-[#006aff] transition"
                >
                  {et}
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

