import { supabase } from '@/lib/supabase';
import CatalogoCliente from '@/components/CatalogoCliente';

export const metadata = {
  title: 'Buscar Propiedades | Inmobiliaria Orlando Peña',
  description:
    'Explora casas, departamentos, terrenos y oficinas en venta y alquiler en Lima con mapa interactivo.',
};

export default async function BuscarPage({ searchParams }) {
  const params = await searchParams;
  const qInicial = typeof params?.q === 'string' ? params.q : '';
  const opParam = typeof params?.operacion === 'string' ? params.operacion : 'venta';
  const operacionInicial = ['venta', 'alquiler', 'vendidas'].includes(opParam)
    ? opParam
    : 'venta';

  const [{ data: propiedades }, { data: tiposPropiedad }] = await Promise.all([
    supabase
      .from('vista_catalogo_mapa')
      .select('*')
      .eq('estado_anuncio', 'activo')
      .in('estado_publicacion', ['disponible', 'vendida'])
      .order('destacado', { ascending: false, nullsFirst: false }),
    supabase
      .from('lov_tipo_propiedad')
      .select('tipo_propiedad, aplica_valorizacion')
      .order('tipo_propiedad', { ascending: true }),
  ]);

  const lista = propiedades || [];

  return (
    <CatalogoCliente
      propiedades={lista}
      tiposPropiedad={tiposPropiedad || []}
      busquedaInicial={qInicial}
      operacionInicial={operacionInicial}
    />
  );
}
