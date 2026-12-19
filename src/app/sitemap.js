import { supabase, crearSlug } from '@/lib/supabase';

export default async function sitemap() {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || 'https://' + 'catalogo-seo' + '.' + 'vercel.app';

  const [{ data: propiedades }, { data: articulos }] = await Promise.all([
    supabase
      .from('vista_catalogo_mapa')
      .select('propiedad_id, titulo, distrito, fecha_actualizacion')
      .eq('estado_anuncio', 'activo')
      .eq('estado_publicacion', 'disponible'),
    supabase
      .from('articulos_guia')
      .select('slug, created_at')
      .eq('publicado', true),
  ]);

  const listaPropiedades = propiedades || [];
  const listaArticulos = articulos || [];

  const rutasPrincipales = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/buscar`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/valoracion`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/hipoteca`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/impuestos`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/vende`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/servicios`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/agendar-cita`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/agentes`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/socios`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/colaboradores`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/guias`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
  ];


  const urlsPropiedades = listaPropiedades.map((prop) => ({
    url: `${baseUrl}/propiedad/${crearSlug(prop.titulo)}-${prop.propiedad_id}`,
    lastModified: prop.fecha_actualizacion ? new Date(prop.fecha_actualizacion) : new Date(),
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  const distritos = [...new Set(listaPropiedades.map((p) => p.distrito).filter(Boolean))];
  const urlsDistritos = distritos.map((distrito) => ({
    url: `${baseUrl}/distrito/${crearSlug(distrito)}`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  const urlsGuias = listaArticulos
    .filter((art) => Boolean(art.slug))
    .map((art) => ({
      url: `${baseUrl}/guias/${art.slug}`,
      lastModified: art.created_at ? new Date(art.created_at) : new Date(),
      changeFrequency: 'weekly',
      priority: 0.75,
    }));

  return [
    ...rutasPrincipales,
    ...urlsDistritos,
    ...urlsPropiedades,
    ...urlsGuias,
  ];
}
