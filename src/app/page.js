import { supabase } from '@/lib/supabase';
import CatalogoCliente from '@/components/CatalogoCliente';

export const metadata = {
  title: 'Inmobiliaria Orlando Peña | Casas y Departamentos en Venta y Alquiler en Lima',
  description: 'Encuentra casas y departamentos en venta y alquiler en Santiago de Surco, San Borja, Miraflores y Lima.',
};

export default async function HomePage() {
  const { data: propiedades } = await supabase
    .from('vista_catalogo_mapa')
    .select('*')
    .eq('estado_anuncio', 'activo')
    .in('estado_publicacion', ['disponible', 'vendida'])

    .order('destacado', { ascending: false, nullsFirst: false });

  const lista = propiedades || [];
  const distritos = [...new Set(lista.map((p) => p.distrito).filter(Boolean))];

  return <CatalogoCliente propiedades={lista} distritos={distritos} />;
}
