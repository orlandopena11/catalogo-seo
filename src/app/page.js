import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import HeaderPrincipal from '@/components/HeaderPrincipal';

export const metadata = {
  title: 'Inmobiliaria Orlando Peña | Casas y Departamentos en Venta y Alquiler en Lima',
  description:
    'Compra, alquila o vende propiedades en Santiago de Surco, San Borja, Miraflores y Lima. Valorización e impuestos gratis.',
};

export default async function HomePage() {
  const [{ data: categoriasGuia }, { data: articulos }] = await Promise.all([
    supabase
      .from('lov_categoria_articulos')
      .select('nombre')
      .order('nombre', { ascending: true }),
    supabase
      .from('articulos_guia')
      .select('id, titulo, slug, categoria, resumen, imagen_portada_url, tiempo_lectura_min')
      .eq('publicado', true)
      .order('created_at', { ascending: false })
      .limit(4),
  ]);

  const listaCategorias = categoriasGuia || [];
  const listaArticulos = articulos || [];

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <HeaderPrincipal />

      <main className="flex-1">
      <section className="relative h-[460px] sm:h-[520px] w-full overflow-hidden">
          <img
            src="/APP-Inmobiliaria-en-Surco.jpg"
            alt="Asesora inmobiliaria mostrando una casa moderna a una pareja en Lima"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/75 via-slate-900/45 to-transparent" />
          <div className="absolute inset-0 max-w-7xl mx-auto px-6 flex flex-col justify-center">
            <h1 className="text-4xl sm:text-6xl font-extrabold text-white leading-tight max-w-xl drop-shadow">
              Alquileres.
              <br />
              Hogares.
              <br />
              Agentes.
              <br />
              Asesoría.
            </h1>

            <form
              action="/buscar"
              method="GET"
              className="mt-6 flex items-center bg-white rounded-xl shadow-lg max-w-xl w-full overflow-hidden border border-slate-200"
            >
              <button
                type="submit"
                aria-label="Buscar propiedades"
                className="px-4 h-14 text-slate-700 hover:text-[#006aff] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <svg
                  xmlns="http://w3.org"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  className="w-5 h-5"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </button>
              <input
                type="text"
                name="q"
                placeholder="Ingrese una dirección, urbanización o distrito"
                className="flex-1 h-14 pr-4 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </form>
          </div>
        </section>
        <section className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Herramientas gratuitas para tomar la mejor decisión
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Inicia sesión o usa nuestras calculadoras 100% gratis antes de comprar, alquilar o vender tu inmueble.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="border border-[#006aff] text-[#006aff] hover:bg-blue-50 font-bold text-sm px-5 py-2.5 rounded-lg transition"
              >
                Inicia sesión
              </Link>
              <Link
                href="/buscar?operacion=venta"
                className="bg-[#006aff] hover:bg-blue-700 text-white font-bold text-sm px-5 py-2.5 rounded-lg transition"
              >
                Explorar mapa
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/valorizacion"
              className="border border-slate-200 hover:border-[#006aff] rounded-2xl p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <span className="inline-block bg-blue-50 text-[#006aff] text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  100% GRATIS
                </span>
                <h3 className="mt-3 font-extrabold text-slate-900 text-base">
                  Valorización general
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Estima el valor comercial de tu inmueble según zona y características.
                </p>
              </div>
              <span className="mt-4 text-xs font-bold text-[#006aff]">Calcular valor →</span>
            </Link>

            <Link
              href="/impuestos"
              className="border border-slate-200 hover:border-[#006aff] rounded-2xl p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <span className="inline-block bg-blue-50 text-[#006aff] text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  100% GRATIS
                </span>
                <h3 className="mt-3 font-extrabold text-slate-900 text-base">
                  Pago de impuestos
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Calcula alcabala e impuesto a la renta de compra y venta en Perú.
                </p>
              </div>
              <span className="mt-4 text-xs font-bold text-[#006aff]">Calcular impuestos →</span>
            </Link>

            <Link
              href="/agendar-cita"
              className="border border-slate-200 hover:border-[#006aff] rounded-2xl p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <span className="inline-block bg-amber-50 text-amber-700 text-[11px] font-extrabold px-2.5 py-1 rounded-full">
                  ASESORÍA
                </span>
                <h3 className="mt-3 font-extrabold text-slate-900 text-base">
                  Agenda una cita
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Coordina una reunión con un agente certificado MVCS.
                </p>
              </div>
              <span className="mt-4 text-xs font-bold text-[#006aff]">Agendar ahora →</span>
            </Link>
          </div>
        </section>
        <section className="bg-slate-50 border-y border-slate-200 py-14">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 hover:border-[#006aff] rounded-2xl overflow-hidden text-center shadow-xs hover:shadow-md transition flex flex-col justify-between group">
              <div>
                <div className="h-52 w-full overflow-hidden">
                  <img
                    src="/comprar-casa-lima.jpg"
                    alt="Pareja recibiendo las llaves de su nueva casa moderna en venta en Lima"
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-7 pb-0">
                  <h2 className="text-xl font-extrabold text-slate-900">Comprar una casa</h2>
                  <p className="mt-2.5 text-sm text-slate-600">
                    Un agente inmobiliario te brinda un desglose claro de costos y propiedades verificadas en Lima.
                  </p>
                </div>
              </div>
              <div className="p-7 pt-6">
                <Link
                  href="/buscar?operacion=venta"
                  className="inline-block w-full border border-[#006aff] text-[#006aff] hover:bg-[#006aff] hover:text-white font-bold text-sm px-5 py-2.5 rounded-lg transition"
                >
                  Explorar casas en venta
                </Link>
              </div>
            </div>

            <div className="bg-white border border-slate-200 hover:border-[#006aff] rounded-2xl overflow-hidden text-center shadow-xs hover:shadow-md transition flex flex-col justify-between group">
              <div>
                <div className="h-52 w-full overflow-hidden">
                  <img
                    src="/alquilar-casa-lima.jpg"
                    alt="Pareja joven mudándose feliz a una casa moderna en alquiler en Lima"
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-7 pb-0">
                  <h2 className="text-xl font-extrabold text-slate-900">Alquilar una casa</h2>
                  <p className="mt-2.5 text-sm text-slate-600">
                    Explora departamentos, casas y oficinas disponibles en alquiler directamente en el mapa.
                  </p>
                </div>
              </div>
              <div className="p-7 pt-6">
                <Link
                  href="/buscar?operacion=alquiler"
                  className="inline-block w-full border border-[#006aff] text-[#006aff] hover:bg-[#006aff] hover:text-white font-bold text-sm px-5 py-2.5 rounded-lg transition"
                >
                  Ver alquileres disponibles
                </Link>
              </div>
            </div>

            <div className="bg-white border border-slate-200 hover:border-[#006aff] rounded-2xl overflow-hidden text-center shadow-xs hover:shadow-md transition flex flex-col justify-between group">
              <div>
                <div className="h-52 w-full overflow-hidden">
                  <img
                    src="/vender-casa-lima.jpg"
                    alt="Propietarios cerrando trato con agente inmobiliario para vender su casa en Lima"
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-7 pb-0">
                  <h2 className="text-xl font-extrabold text-slate-900">Vende una casa</h2>
                  <p className="mt-2.5 text-sm text-slate-600">
                    Elige vender con un agente asociado o publicar tu propiedad con acompañamiento profesional.
                  </p>
                </div>
              </div>
              <div className="p-7 pt-6">
                <Link
                  href="/vende"
                  className="inline-block w-full border border-[#006aff] text-[#006aff] hover:bg-[#006aff] hover:text-white font-bold text-sm px-5 py-2.5 rounded-lg transition"
                >
                  Vender mi propiedad
                </Link>
              </div>
            </div>
          </div>
        </section>


        <section className="max-w-7xl mx-auto px-6 py-14">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Recursos y guías inmobiliarias
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Guías prácticas para comprar, alquilar o vender con respaldo legal y comercial.
              </p>
            </div>
            <Link
              href="/guias"
              className="text-sm font-bold text-[#006aff] hover:underline"
            >
              Ver todas las guías →
            </Link>
          </div>

          {listaCategorias.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {listaCategorias.map((cat) => (
                <Link
                  key={cat.nombre}
                  href={`/guias?categoria=${encodeURIComponent(cat.nombre)}`}
                  className="text-xs font-semibold px-3 py-1.5 rounded-full border border-slate-300 text-slate-700 hover:border-[#006aff] hover:text-[#006aff] transition"
                >
                  {cat.nombre}
                </Link>
              ))}
            </div>
          )}

          {listaArticulos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {listaArticulos.map((art) => (
                <Link
                  key={art.id}
                  href={`/guias/${art.slug}`}
                  className="border border-slate-200 hover:border-[#006aff] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition flex flex-col bg-white"
                >
                  {art.imagen_portada_url && (
                    <img
                      src={art.imagen_portada_url}
                      alt={art.titulo}
                      className="h-40 w-full object-cover"
                    />
                  )}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      {art.categoria && (
                        <span className="text-[11px] font-bold uppercase text-[#006aff]">
                          {art.categoria}
                        </span>
                      )}
                      <h3 className="mt-1 font-extrabold text-sm text-slate-900 line-clamp-2">
                        {art.titulo}
                      </h3>
                      {art.resumen && (
                        <p className="mt-1.5 text-xs text-slate-600 line-clamp-3">
                          {art.resumen}
                        </p>
                      )}
                    </div>
                    {art.tiempo_lectura_min && (
                      <span className="mt-3 text-[11px] text-slate-400">
                        {art.tiempo_lectura_min} min de lectura
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Explora nuestra sección de{' '}
              <Link href="/guias" className="font-bold text-[#006aff] hover:underline">
                guías inmobiliarias
              </Link>
              .
            </p>
          )}
        </section>
      </main>
      <footer className="bg-slate-50 border-t border-slate-200 py-12 px-6 text-xs text-slate-600">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 pb-8 border-b border-slate-200">
            <div>
              <h3 className="font-extrabold text-slate-900 mb-3">Bienes raíces</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/buscar?operacion=venta" className="hover:text-[#006aff] hover:underline">
                    Propiedades en venta
                  </Link>
                </li>
                <li>
                  <Link href="/buscar?operacion=vendidas" className="hover:text-[#006aff] hover:underline">
                    Propiedades vendidas
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-extrabold text-slate-900 mb-3">Alquileres</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/buscar?operacion=alquiler" className="hover:text-[#006aff] hover:underline">
                    Propiedades en alquiler
                  </Link>
                </li>
                <li>
                  <Link href="/socios" className="hover:text-[#006aff] hover:underline">
                    Publicar un inmueble
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-extrabold text-slate-900 mb-3">Herramientas gratis</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/valorizacion" className="hover:text-[#006aff] hover:underline">
                    Valorización general
                  </Link>
                </li>
                <li>
                  <Link href="/impuestos" className="hover:text-[#006aff] hover:underline">
                    Cálculo de impuestos
                  </Link>
                </li>
                <li>
                  <Link href="/agendar-cita" className="hover:text-[#006aff] hover:underline">
                    Agenda tu cita
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-extrabold text-slate-900 mb-3">Inmobiliaria</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/servicios" className="hover:text-[#006aff] hover:underline">
                    Servicios
                  </Link>
                </li>
                <li>
                  <Link href="/guias" className="hover:text-[#006aff] hover:underline">
                    Guías inmobiliarias
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-[#006aff] hover:underline">
                    Iniciar sesión
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap justify-between items-center gap-2 text-[11px] text-slate-500">
            <span>© {new Date().getFullYear()} Inmobiliaria Orlando Peña &amp; Partners.</span>
            <span>Agente Inmobiliario Certificado MVCS: 16180-PN-MVCS</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
