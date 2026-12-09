import { supabase, crearSlug } from '@/lib/supabase';

export default async function sitemap() {
  const baseUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'http://localhost:3000';

  const { data: propiedades } = await supabase
    .from('vista_catalogo_mapa')
    .select('propiedad_id, titulo, distrito, fecha_actualizacion')
    .eq('estado_anuncio', 'activo')
    .eq('estado_publicacion', 'disponible');

  const lista = propiedades || [];

  const urlsPropiedades = lista.map((prop) => ({
    url: `${baseUrl}/propiedad/${crearSlug(prop.titulo)}-${prop.propiedad_id}`,
    lastModified: prop.fecha_actualizacion ? new Date(prop.fecha_actualizacion) : new Date(),
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  const distritos = [...new Set(lista.map((p) => p.distrito).filter(Boolean))];
  const urlsDistritos = distritos.map((distrito) => ({
    url: `${baseUrl}/distrito/${crearSlug(distrito)}`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  return [
    { url: baseUrl, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    ...urlsDistritos,
    ...urlsPropiedades,
  ];
}
