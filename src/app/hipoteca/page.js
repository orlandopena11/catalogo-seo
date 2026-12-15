import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import HeaderPrincipal from '@/components/HeaderPrincipal';
import HipotecaCliente from '@/components/HipotecaCliente';

export const metadata = {
  title: 'Obtener una Hipoteca | Inmobiliaria Orlando Peña',
  description:
    'Compara cuotas mensuales estimadas según el plazo y simula tu crédito hipotecario en Lima.',
};

export default async function HipotecaPage() {
    const [
        { data: tiposLov },
        { data: plazosLov },
        { data: cuotasLov },
        { data: teasLov },
        { data: desgravamenLov },
        { data: seguroInmuebleLov },
        { data: propRef },
        { data: catLov },
      ] = await Promise.all([
        supabase
          .from('lov_tipo_propiedad')
          .select('tipo_propiedad')
          .eq('aplica_valorizacion', 'Si')
          .order('tipo_propiedad', { ascending: true }),
        supabase
          .from('LOV_hipoteca_plazo')
          .select('tipo_propiedad, plazo_anos')
          .eq('vigente', true)
          .order('plazo_anos', { ascending: false }),
        supabase
          .from('LOV_hipoteca_cuota_inicial')
          .select('tipo_propiedad, cuota_inicial')
          .eq('vigente', true)
          .order('cuota_inicial', { ascending: true }),
        supabase
          .from('LOV_hipoteca_TEA')
          .select('tipo_propiedad, tasa_tea')
          .eq('vigente', true)
          .order('tasa_tea', { ascending: true }),
        supabase
          .from('LOV_hipoteca_desgravamen')
          .select('tipo_propiedad, seguro_desgravamen_mensual')
          .eq('vigente', true),
        supabase
          .from('LOV_hipoteca_seguro_inmueble')
          .select('tipo_propiedad, seguro_inmueble_mensual')
          .eq('vigente', true),
        supabase
        .from('vista_catalogo_mapa')
        .select('precio_base')
        .eq('estado_anuncio', 'activo')
        .limit(1),
  
        supabase
          .from('lov_categoria_articulos')
          .select('nombre')
          .ilike('nombre', '%hipotec%')
          .limit(1),
      ]);
    
      const catalogosHipoteca = {
        tipos: (tiposLov || []).map((t) => t.tipo_propiedad),
        plazos: plazosLov || [],
        cuotas: cuotasLov || [],
        teas: teasLov || [],
        desgravamen: desgravamenLov || [],
        seguroInmueble: seguroInmuebleLov || [],
      };
    

  const categoriaHipoteca = catLov?.[0]?.nombre || null;
  let listaArticulos = [];

  if (categoriaHipoteca) {
    const { data: articulos } = await supabase
      .from('articulos_guia')
      .select('id, titulo, slug, categoria, resumen, imagen_portada_url, tiempo_lectura_min')
      .eq('publicado', true)
      .eq('categoria', categoriaHipoteca)
      .order('created_at', { ascending: false })
      .limit(4);

    listaArticulos = articulos || [];
  }

  const precioReferencial = Number(propRef?.[0]?.precio_base || 0);



  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderPrincipal />

      <main className="flex-1 py-12 space-y-14">
        <section className="max-w-4xl mx-auto px-6 text-center">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900">
            Evalúa tu crédito hipotecario antes de ofertar
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Revisa cuotas referenciales por plazo y luego ajusta tus ingresos para recibir tu cronograma por correo.
          </p>
        </section>

        <HipotecaCliente
          catalogosIniciales={catalogosHipoteca}
          precioReferencial={precioReferencial}
        />


<section className="max-w-7xl mx-auto px-6 pb-8">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <h2 className="text-2xl font-extrabold text-slate-900">
              {categoriaHipoteca ? `Guías sobre ${categoriaHipoteca}` : 'Guías inmobiliarias'}
            </h2>
            <Link
              href={
                categoriaHipoteca
                  ? `/guias?categoria=${encodeURIComponent(categoriaHipoteca)}`
                  : '/guias'
              }
              className="text-sm font-bold text-[#006aff] hover:underline"
            >
              Ver más guías →
            </Link>
          </div>

          {listaArticulos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {listaArticulos.map((art) => (
                <Link
                  key={art.id}
                  href={`/guias/${art.slug}`}
                  className="border border-slate-200 hover:border-[#006aff] rounded-2xl overflow-hidden bg-white shadow-xs hover:shadow-md transition flex flex-col"
                >
                  {art.imagen_portada_url && (
                    <img
                      src={art.imagen_portada_url}
                      alt={art.titulo}
                      className="h-40 w-full object-cover"
                    />
                  )}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <h3 className="font-extrabold text-sm text-slate-900 line-clamp-2">
                      {art.titulo}
                    </h3>
                    {art.resumen && (
                      <p className="mt-1.5 text-xs text-slate-600 line-clamp-3">
                        {art.resumen}
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              Próximamente encontrarás artículos publicados en esta categoría dentro de{' '}
              <Link href="/guias" className="font-bold text-[#006aff] hover:underline">
                Guías inmobiliarias
              </Link>
              .
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
