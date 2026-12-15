import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import HeaderPrincipal from '@/components/HeaderPrincipal';

export async function generateMetadata({ params }) {
  const { slug } = await params;

  const { data: articulo } = await supabase
    .from('articulos_guia')
    .select('titulo, resumen, etiquetas')
    .eq('slug', slug)
    .eq('publicado', true)
    .maybeSingle();

  if (!articulo) {
    return { title: 'Guía no encontrada | Inmobiliaria Orlando Peña' };
  }

  return {
    title: `${articulo.titulo} | Inmobiliaria Orlando Peña`,
    description: articulo.resumen || articulo.titulo,
    keywords: Array.isArray(articulo.etiquetas) ? articulo.etiquetas : [],
  };
}

export default async function ArticuloGuiaPage({ params }) {
  const { slug } = await params;

  const { data: articulo } = await supabase
    .from('articulos_guia')
    .select(
      'id, titulo, slug, categoria, resumen, contenido_html, imagen_portada_url, tiempo_lectura_min, etiquetas'
    )
    .eq('slug', slug)
    .eq('publicado', true)
    .maybeSingle();

  if (!articulo) {
    notFound();
  }

  const listaEtiquetas = Array.isArray(articulo.etiquetas) ? articulo.etiquetas : [];
  const resumenLimpio = String(articulo.resumen || '')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const contenidoMejorado = String(articulo.contenido_html || '')
    .replace(/\/(s|w)\d+(-h\d+)?(-c)?\//gi, '/s1600/')
    .replace(/=(s|w)\d+(-h\d+)?(-c)?(-rw)?(?=["'\s])/gi, '=s1600')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/\sstyle\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/<a[^>]*blogspot\.com[^>]*>[\s\S]*?<\/a>/gi, '')
    .replace(/https?:\/\/[^\s<"]*blogspot\.com[^\s<"]*/gi, '');


  return (

    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <HeaderPrincipal />

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-12">
        <Link href="/guias" className="text-xs font-bold text-[#006aff] hover:underline">
          ← Volver a guías
        </Link>

        <div className="mt-4">
          <Link
            href={`/guias?categoria=${encodeURIComponent(articulo.categoria)}`}
            className="inline-block bg-blue-50 text-[#006aff] text-xs font-bold px-3 py-1 rounded-full hover:underline"
          >
            {articulo.categoria}
            {articulo.tiempo_lectura_min ? ` · ${articulo.tiempo_lectura_min} min de lectura` : ''}
          </Link>
          <h1 className="mt-3 text-3xl sm:text-5xl font-black tracking-tight leading-tight text-slate-950">
            {articulo.titulo}
          </h1>
          {resumenLimpio && (
            <p className="mt-4 text-lg leading-relaxed text-slate-600 font-medium">
              {resumenLimpio}
            </p>
          )}

        </div>

        {articulo.imagen_portada_url && (
          <img
            src={articulo.imagen_portada_url}
            alt={articulo.titulo}
            loading="eager"
            className="mt-8 w-full max-h-[480px] object-cover rounded-2xl border border-slate-200 shadow-xs"
          />
        )}

<article
          className="mt-10 space-y-6 font-sans !text-[21px] !leading-9 text-slate-800 [&_p]:!text-[21px] [&_p]:!leading-9 [&_div]:!text-[21px] [&_div]:!leading-9 [&_div]:!font-sans [&_li]:!text-[21px] [&_li]:!leading-9 [&_span]:!text-[inherit] [&_span]:!leading-[inherit] [&_span]:!font-sans [&_font]:!text-[inherit] [&_font]:!leading-[inherit] [&_font]:!font-sans [&_h1]:!text-4xl [&_h1]:!font-black [&_h1]:text-slate-950 [&_h1]:!leading-tight [&_h1]:mt-10 [&_h1]:mb-3 [&_h2]:!text-3xl [&_h2]:!font-extrabold [&_h2]:text-slate-950 [&_h2]:!leading-snug [&_h2]:mt-10 [&_h2]:mb-3 [&_h3]:!text-2xl [&_h3]:!font-bold [&_h3]:text-slate-900 [&_h3]:mt-7 [&_h3]:mb-2 [&_strong]:font-bold [&_strong]:text-slate-950 [&_b]:font-bold [&_b]:text-slate-950 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_img]:w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-6 [&_a]:text-[#006aff] [&_a]:font-semibold [&_a]:underline"
          dangerouslySetInnerHTML={{ __html: contenidoMejorado }}
        />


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
      </main>
    </div>
  );
}
