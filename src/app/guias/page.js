import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import HeaderPrincipal from '@/components/HeaderPrincipal';
import { resolverUrlPortada } from '@/lib/cloudinary';


const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://' + 'catalogo-seo' + '.' + 'vercel.app';

export const metadata = {
  title: 'Guías y Consejos para Vender, Comprar o Alquilar Propiedades en Lima',
  description:
    'Guías prácticas para propietarios e inversionistas en Lima, Perú: requisitos para vender un departamento, impuesto a la renta SUNAT, alcabala, tasación Justiprecio y contratos de alquiler.',
    keywords: [
      'guía para vender departamento en Miraflores San Isidro Surco La Molina San Borja',
      'consejos para vender propiedad en Lima Top y Lima Moderna',
      'requisitos para vender una casa o departamento en Lima Perú',
      'impuesto a la renta venta inmueble SUNAT y alcabala',
      'consejos para alquilar departamento seguro en Lima',
      'cómo tasar y valorizar mi propiedad en Lima',
      'guías inmobiliarias para propietarios Perú',
    ],
  
  alternates: {
    canonical: '/guias',
  },
  openGraph: {
    type: 'website',
    locale: 'es_PE',
    url: SITE_URL + '/guias',
    title: 'Guías y Consejos Inmobiliarios para Propietarios en Lima',
    description:
      'Aprende a vender más rápido, calcular tus impuestos SUNAT y tomar mejores decisiones inmobiliarias en Lima.',
  },
};


export default async function GuiasPage({ searchParams }) {
  const params = await searchParams;
  const categoriaActiva = typeof params?.categoria === 'string' ? params.categoria : '';
  const etiquetaActiva = typeof params?.etiqueta === 'string' ? params.etiqueta : '';

  const consultaArticulos = supabase
    .from('articulos_guia')
    .select(
      'id, titulo, slug, categoria, resumen, imagen_portada_url, tiempo_lectura_min, etiquetas'
    )
    .eq('publicado', true)
    .order('created_at', { ascending: false });

  if (categoriaActiva) {
    consultaArticulos.eq('categoria', categoriaActiva);
  }
  if (etiquetaActiva) {
    consultaArticulos.contains('etiquetas', [etiquetaActiva]);
  }

  const [{ data: categorias }, { data: articulos }] = await Promise.all([
    supabase
      .from('lov_categoria_articulos')
      .select('nombre')
      .order('nombre', { ascending: true }),
    consultaArticulos,
  ]);

  const listaCategorias = categorias || [];
  const listaArticulos = articulos || [];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderPrincipal />

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-12">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
          Guías y recursos inmobiliarios
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Información clara para comprar, vender, alquilar o financiar tu propiedad en Lima.
        </p>

        <div className="flex flex-wrap gap-2 mt-6 mb-4">
          <Link
            href="/guias"
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition ${
              !categoriaActiva && !etiquetaActiva
                ? 'bg-[#006aff] border-[#006aff] text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:border-[#006aff] hover:text-[#006aff]'
            }`}
          >
            Todas
          </Link>
          {listaCategorias.map((cat) => (
            <Link
              key={cat.nombre}
              href={`/guias?categoria=${encodeURIComponent(cat.nombre)}`}
              className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition ${
                categoriaActiva === cat.nombre
                  ? 'bg-[#006aff] border-[#006aff] text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:border-[#006aff] hover:text-[#006aff]'
              }`}
            >
              {cat.nombre}
            </Link>
          ))}
        </div>

        {etiquetaActiva && (
          <div className="mb-6 flex items-center gap-2 text-xs text-slate-600">
            <span>
              Filtrando por tema: <strong className="text-slate-900">{etiquetaActiva}</strong>
            </span>
            <Link href="/guias" className="font-bold text-[#006aff] hover:underline">
              Quitar filtro
            </Link>
          </div>
        )}

{listaArticulos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {listaArticulos.map((art) => {
              const urlPortada = resolverUrlPortada(art.imagen_portada_url);

              return (
                <Link
                  key={art.id}
                  href={`/guias/${art.slug}`}
                  className="bg-white border border-slate-200 hover:border-[#006aff] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
                >
                  {urlPortada && (
                    <img
                      src={urlPortada}
                      alt={art.titulo}
                      className="w-full aspect-[16/10] object-cover"
                    />
                  )}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wide text-[#006aff]">
                        {art.categoria}
                      </span>
                      <h2 className="mt-1.5 font-extrabold text-lg leading-snug text-slate-950">
                        {art.titulo}
                      </h2>
                      {art.resumen && (
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 line-clamp-3">
                          {String(art.resumen).replace(/&nbsp;|&#160;/gi, ' ').replace(/\s+/g, ' ').trim()}
                        </p>
                      )}
                    </div>

                    {art.tiempo_lectura_min && (
                      <span className="mt-4 text-[11px] text-slate-400">
                        {art.tiempo_lectura_min} min de lectura
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (

          <p className="text-sm text-slate-500">
            No hay artículos publicados para este filtro todavía.
          </p>
        )}
      </main>
    </div>
  );
}
