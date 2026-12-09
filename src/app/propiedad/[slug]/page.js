import { notFound } from 'next/navigation';
import { supabase, obtenerUrlFoto, crearSlug } from '@/lib/supabase';
import FichaPropiedadCliente from '@/components/FichaPropiedadCliente';

async function obtenerDatosCompletosPropiedad(slug) {
  const { data } = await supabase
    .from('vista_catalogo_mapa')
    .select('*')
    .eq('estado_anuncio', 'activo');

  const prop = (data || []).find((p) => `${crearSlug(p.titulo)}-${p.propiedad_id}` === slug);
  if (!prop) return null;

  let telefonoContacto = null;
  if (prop.agente_id_fk) {
    const { data: agente } = await supabase
      .from('agente_inmobiliario')
      .select('telefono')
      .eq('agente_id', prop.agente_id_fk)
      .maybeSingle();
    if (agente?.telefono) telefonoContacto = agente.telefono;
  }
  if (!telefonoContacto && prop.usuario_id_fk) {
    const { data: usuario } = await supabase
      .from('usuario_autenticado')
      .select('telefono')
      .eq('usuario_id', prop.usuario_id_fk)
      .maybeSingle();
    if (usuario?.telefono) telefonoContacto = usuario.telefono;
  }

  const ubigeo = (prop.codigo_ubigeo_id_fk || '150140').trim();
  const { data: tasaciones } = await supabase
    .from('tasacion_distrital')
    .select('trimestre_ano, venta_m2')
    .eq('codigo_ubigeo', ubigeo)
    .order('trimestre_ano', { ascending: true });

  const tipoProp = String(prop.tipo_propiedad || 'Casa').trim();
  const leerLov = async (tabla, colOrden) => {
    let { data: rows } = await supabase
      .from(tabla)
      .select('*')
      .eq('vigente', true)
      .eq('tipo_propiedad', tipoProp)
      .order(colOrden, { ascending: true });

    if (!rows || rows.length === 0) {
      ({ data: rows } = await supabase
        .from(tabla)
        .select('*')
        .eq('vigente', true)
        .order(colOrden, { ascending: true }));
    }
    return rows || [];
  };

  const [inicial, plazo, tea, desgravamen, inmueble] = await Promise.all([
    leerLov('LOV_hipoteca_cuota_inicial', 'cuota_inicial'),
    leerLov('LOV_hipoteca_plazo', 'plazo_anos'),
    leerLov('LOV_hipoteca_TEA', 'tasa_tea'),
    leerLov('LOV_hipoteca_desgravamen', 'seguro_desgravamen_mensual'),
    leerLov('LOV_hipoteca_seguro_inmueble', 'seguro_inmueble_mensual'),
  ]);

  return {
    prop,
    telefonoContacto,
    tasaciones: tasaciones || [],
    lovs: { inicial, plazo, tea, desgravamen, inmueble },
  };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const info = await obtenerDatosCompletosPropiedad(slug);
  if (!info) return { title: 'Propiedad no encontrada' };

  const { prop } = info;
  const simbolo = prop.moneda === 'PEN' || prop.moneda === 'S/' ? 'S/' : 'USD $';
  return {
    title: `${prop.titulo} - ${simbolo}${Number(prop.precio_base).toLocaleString('en-US')} | ${prop.distrito}`,
    description: (prop.descripcion || '').slice(0, 155),
  };
}

export default async function PropiedadDetallePage({ params }) {
  const { slug } = await params;
  const info = await obtenerDatosCompletosPropiedad(slug);

  if (!info) notFound();

  const { prop, telefonoContacto, tasaciones, lovs } = info;
  const listaCruda = Array.isArray(prop.galeria_fotos) ? prop.galeria_fotos : [];
  const fotos = listaCruda.length > 0 ? listaCruda.map(obtenerUrlFoto) : [obtenerUrlFoto(null)];

  let digitos = telefonoContacto ? String(telefonoContacto).replace(/\D/g, '') : '';
  if (digitos.length === 9) digitos = `51${digitos}`;
  const whatsapp = digitos || process.env.NEXT_PUBLIC_WHATSAPP_NUMERO || '51991351967';

  return (
    <FichaPropiedadCliente
      prop={prop}
      fotos={fotos}
      whatsapp={whatsapp}
      tasaciones={tasaciones}
      lovs={lovs}
    />
  );
}
