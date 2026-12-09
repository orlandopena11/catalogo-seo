import Link from 'next/link';
import { supabase, obtenerUrlFoto, crearSlug } from '@/lib/supabase';



export async function generateMetadata({ params }) {
  const { slug } = await params;
  const nombreDistrito = slug.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());

  return {
    title: `Casas y Departamentos en ${nombreDistrito} | Buscador Inmobiliario`,
    description: `Catálogo de propiedades disponibles en ${nombreDistrito}, Lima. Revisa precios, fotos y agenda tu visita.`,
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
  const nombreReal = filtradas[0]?.distrito || slug.replace(/-/g, ' ').toUpperCase();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#002e50] text-white py-4 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link href="/" className="font-bold text-sm hover:underline">← Volver al Catálogo General</Link>
          <a
            href="https://orlandopena11.github.io/mapa/"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#006aff] px-4 py-1.5 rounded-lg text-sm font-semibold"
          >
            Ver en Mapa 🗺️
          </a>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-6 py-8">
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#002e50]">
          Propiedades en {nombreReal}
        </h1>
        <p className="text-slate-600 mt-1">{filtradas.length} inmueble(s) disponibles en {nombreReal}.</p>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtradas.map((prop) => {
            const foto = obtenerUrlFoto(prop.galeria_fotos?.[0]);
            const urlProp = `/propiedad/${crearSlug(prop.titulo)}-${prop.propiedad_id}`;
            const simbolo = prop.moneda === 'PEN' || prop.moneda === 'S/' ? 'S/' : 'USD $';

            return (
              <article key={prop.propiedad_id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <Link href={urlProp}>
                  <img src={foto} alt={prop.titulo} className="w-full h-52 object-cover" />
                </Link>
                <div className="p-4">
                  <p className="text-xl font-extrabold text-[#006aff]">
                    {simbolo}{Number(prop.precio_base || 0).toLocaleString('en-US')}
                  </p>
                  <Link href={urlProp}>
                    <h2 className="font-bold text-slate-800 mt-1 hover:text-[#006aff]">{prop.titulo}</h2>
                  </Link>
                  <p className="text-xs text-slate-500 mt-2">
                    🛏️ {prop.habitaciones || 0} Dorm. · 🚿 {prop.banos || 0} Baños · 📐 {prop.area_construida || prop.area_terreno || 0} m²
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
