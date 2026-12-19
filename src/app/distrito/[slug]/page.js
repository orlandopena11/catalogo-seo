import Link from 'next/link';
import { supabase, obtenerUrlFoto, crearSlug } from '@/lib/supabase';
import HeaderPrincipal from '@/components/HeaderPrincipal';
import BloqueConversionSeo from '@/components/BloqueConversionSeo';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://' + 'catalogo-seo' + '.' + 'vercel.app';

function formatearNombreDistrito(slug) {
  const excepciones = {
    'santiago-de-surco': 'Santiago de Surco',
    'san-isidro': 'San Isidro',
    'san-borja': 'San Borja',
    'la-molina': 'La Molina',
    'jesus-maria': 'Jesús María',
    'magdalena-del-mar': 'Magdalena del Mar',
    'pueblo-libre': 'Pueblo Libre',
    'san-miguel': 'San Miguel',
    'san-juan-de-lurigancho': 'San Juan de Lurigancho',
    'los-olivos': 'Los Olivos',
    'la-victoria': 'La Victoria',
  };
  if (excepciones[slug]) return excepciones[slug];
  return slug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const nombreDistrito = formatearNombreDistrito(slug);
  const urlCanonico = SITE_URL + '/distrito/' + slug;

  return {
    title: `Departamentos y Casas en Venta y Alquiler en ${nombreDistrito}, Lima (2026)`,
    description: `Encuentra departamentos, casas y propiedades en venta o alquiler en ${nombreDistrito}, Lima. Consulta precios por m², fotos, mapa interactivo y asesoría inmobiliaria MVCS.`,
    keywords: [
      `departamentos en venta en ${nombreDistrito}`,
      `casas en venta en ${nombreDistrito}`,
      `alquiler de departamentos en ${nombreDistrito}`,
      `precio metro cuadrado ${nombreDistrito} 2026`,
      `inmobiliaria en ${nombreDistrito} Lima`,
      `comprar propiedad en ${nombreDistrito}`,
    ],
    alternates: {
      canonical: '/distrito/' + slug,
    },
    openGraph: {
      type: 'website',
      locale: 'es_PE',
      url: urlCanonico,
      title: `Propiedades en Venta y Alquiler en ${nombreDistrito} | Inmobiliaria Orlando Peña`,
      description: `Catálogo actualizado de inmuebles en ${nombreDistrito}, Lima con precios referenciales y contacto directo.`,
    },
  };
}

export default async function DistritoPage({ params }) {
  const { slug } = await params;

  const { data: propiedades } = await supabase
    .from('vista_catalogo_mapa')
    .select('*')
    .eq('estado_anuncio', 'activo')
    .eq('estado_publicacion', 'disponible');

  const filtradas = (propiedades || []).filter((p) => crearSlug(p.distrito) === slug);
  const nombreReal = filtradas[0]?.distrito || formatearNombreDistrito(slug);

  const propiedadesConArea = filtradas.filter(
    (p) => Number(p.precio_base) > 0 && Number(p.area_construida || p.area_terreno) > 0
  );

  const promedioM2Usd =
    propiedadesConArea.length > 0
      ? Math.round(
          propiedadesConArea.reduce((acc, p) => {
            const area = Number(p.area_construida || p.area_terreno);
            const precioUsd =
              p.moneda === 'PEN' || p.moneda === 'S/'
                ? Number(p.precio_base) / 3.75
                : Number(p.precio_base);
            return acc + precioUsd / area;
          }, 0) / propiedadesConArea.length
        )
      : null;

  const preguntasFrecuentes = [
    {
      pregunta: `¿Cuál es el precio referencial por m² de un inmueble en ${nombreReal}?`,
      respuesta: promedioM2Usd
        ? `Según nuestra cartera activa en ${nombreReal}, el valor promedio referencial bordea los USD $${promedioM2Usd.toLocaleString('en-US')} por m², variando según antigüedad, ubicación frente a parque y acabados.`
        : `El valor por m² en ${nombreReal} varía según ubicación exacta, antigüedad y metraje. Puedes calcular el valor comercial exacto de tu propiedad usando nuestra herramienta gratuita de Valorización / Justiprecio.`,
    },
    {
      pregunta: `¿Qué impuestos se pagan al comprar o vender una propiedad en ${nombreReal}?`,
      respuesta: `En Lima, el vendedor persona natural tributa el 5% sobre la ganancia de capital (Impuesto a la Renta de Segunda Categoría ante SUNAT, salvo casa habitación adquirida antes de 2004), mientras que el comprador asume el Impuesto de Alcabala (3% descontando las primeras 10 UIT).`,
    },
    {
      pregunta: `¿Cómo puedo vender o tasar mi casa o departamento en ${nombreReal}?`,
      respuesta: `Puedes solicitar una valorización comercial gratuita en nuestra sección de Valorización o publicar tu propiedad con acompañamiento de especialistas registrados en el MVCS.`,
    },
  ];

  const jsonLd = [
    {
      '@context': 'https://' + 'schema.org',
      '@type': 'CollectionPage',
      name: `Propiedades en Venta y Alquiler en ${nombreReal}`,
      description: `Catálogo inmobiliario actualizado en ${nombreReal}, Lima, Perú.`,
      url: SITE_URL + '/distrito/' + slug,
    },
    {
      '@context': 'https://' + 'schema.org',
      '@type': 'FAQPage',
      mainEntity: preguntasFrecuentes.map((faq) => ({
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
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderPrincipal />

      <section className="bg-gradient-to-br from-[#002e50] via-[#003b66] to-[#00529b] text-white py-10 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <Link href="/buscar" className="text-xs font-bold text-[#ffb91d] hover:underline">
              ← Volver al Catálogo y Mapa Interactivo
            </Link>
            <Link
              href={`/buscar?distrito=${encodeURIComponent(nombreReal)}`}
              className="bg-[#006aff] hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition shadow-xs"
            >
              Ver {nombreReal} en el Mapa 🗺️
            </Link>
          </div>

          <span className="inline-block bg-[#ffb91d] text-[#002e50] text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">
            MERCADO INMOBILIARIO LIMA · 2026
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold mt-2 tracking-tight">
            Casas y Departamentos en Venta y Alquiler en {nombreReal}
          </h1>
          <p className="text-sm sm:text-base text-slate-200 mt-2 max-w-3xl">
            Explora {filtradas.length} propiedad(es) verificada(s) en {nombreReal}, consulta precios de mercado por m² y accede a herramientas gratuitas para comprar o vender con seguridad.
          </p>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-2xl">
            <div className="bg-white/10 border border-white/20 rounded-xl p-3.5">
              <span className="text-[11px] uppercase text-slate-300 font-bold block">Oferta Activa</span>
              <strong className="text-xl font-extrabold text-white">{filtradas.length} inmuebles</strong>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-xl p-3.5">
              <span className="text-[11px] uppercase text-slate-300 font-bold block">Valor Ref. m²</span>
              <strong className="text-xl font-extrabold text-[#ffb91d]">
                {promedioM2Usd ? `USD $${promedioM2Usd.toLocaleString('en-US')}` : 'Consultar'}
              </strong>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-xl p-3.5 col-span-2 sm:col-span-1">
              <span className="text-[11px] uppercase text-slate-300 font-bold block">Asesoría Legal</span>
              <strong className="text-base font-extrabold text-white">MVCS / SUNARP</strong>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10">
        {filtradas.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtradas.map((prop) => {
              const foto = obtenerUrlFoto(prop.galeria_fotos?.[0]);
              const urlProp = `/propiedad/${crearSlug(prop.titulo)}-${prop.propiedad_id}`;
              const simbolo = prop.moneda === 'PEN' || prop.moneda === 'S/' ? 'S/' : 'USD $';

              return (
                <article
                  key={prop.propiedad_id}
                  className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition"
                >
                  <Link href={urlProp}>
                    <img
                      src={foto}
                      alt={`${prop.titulo} en ${nombreReal}`}
                      className="w-full h-52 object-cover"
                    />
                  </Link>
                  <div className="p-5">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      {prop.tipo_operacion || 'Venta'} · {nombreReal}
                    </span>
                    <p className="text-xl font-extrabold text-[#006aff] mt-0.5">
                      {simbolo}
                      {Number(prop.precio_base || 0).toLocaleString('en-US')}
                    </p>
                    <Link href={urlProp}>
                      <h2 className="font-bold text-slate-900 mt-1 hover:text-[#006aff] line-clamp-2">
                        {prop.titulo}
                      </h2>
                    </Link>
                    <p className="text-xs text-slate-600 mt-3 pt-3 border-t border-slate-100">
                      🛏️ {prop.habitaciones || 0} Dorm. · 🚿 {prop.banos || 0} Baños · 📐{' '}
                      {prop.area_construida || prop.area_terreno || 0} m²
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <h2 className="text-xl font-extrabold text-[#002e50]">
              ¿Buscas comprar o vender una propiedad en {nombreReal}?
            </h2>
            <p className="text-sm text-slate-600 mt-2 max-w-xl mx-auto">
              Actualmente estamos actualizando nuestra cartera pública en {nombreReal}. Puedes explorar propiedades cercanas en el mapa o solicitar una búsqueda personalizada.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href="/buscar"
                className="bg-[#006aff] hover:bg-blue-700 text-white font-bold text-sm px-5 py-3 rounded-xl transition"
              >
                Explorar todas las propiedades
              </Link>
              <Link
                href="/valorizacion"
                className="bg-[#ffb91d] hover:bg-amber-400 text-[#002e50] font-extrabold text-sm px-5 py-3 rounded-xl transition"
              >
                Valorizar mi propiedad en {nombreReal}
              </Link>
            </div>
          </div>
        )}

        <section className="mt-12 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#002e50]">
            Preguntas frecuentes sobre bienes raíces en {nombreReal}
          </h2>
          <div className="mt-5 space-y-4">
            {preguntasFrecuentes.map((faq) => (
              <div key={faq.pregunta} className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0">
                <h3 className="font-bold text-base text-slate-900">{faq.pregunta}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{faq.respuesta}</p>
              </div>
            ))}
          </div>
        </section>

        <BloqueConversionSeo />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </main>
    </div>
  );
}
