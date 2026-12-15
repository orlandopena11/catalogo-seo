import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

function cargarEnvLocal() {
  if (!fs.existsSync('.env.local')) return;
  const lineas = fs.readFileSync('.env.local', 'utf8').split(/\r?\n/);
  for (const linea of lineas) {
    const limpia = linea.trim();
    if (!limpia || limpia.startsWith('#')) continue;
    const idx = limpia.indexOf('=');
    if (idx === -1) continue;
    const clave = limpia.slice(0, idx).trim();
    const valor = limpia.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!process.env[clave]) process.env[clave] = valor;
  }
}

function normalizarTexto(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function crearSlug(texto) {
  return normalizarTexto(texto)
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 90);
}

function extraerPrimeraImagen(entry, html) {
  const thumb = entry?.media$thumbnail?.url;
  if (thumb) return thumb.replace(/\/s\d+(-c)?\//, '/s1200/');
  const match = String(html || '').match(/<img[^>]+src=["']([^"']+)["']/i);
  return match ? match[1] : null;
}

function crearResumen(html) {
  const plano = String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plano.length > 220 ? `${plano.slice(0, 217)}...` : plano;
}

function elegirCategoria(categoriasLov, etiquetas, titulo, html) {
  const textoBase = normalizarTexto(`${etiquetas.join(' ')} ${titulo} ${html}`);
  let mejor = categoriasLov[0];
  let mejorPuntaje = -1;

  for (const cat of categoriasLov) {
    const palabras = normalizarTexto(cat)
      .split(/\s+/)
      .filter((p) => p.length >= 4);
    let puntaje = 0;
    for (const p of palabras) {
      const raiz = p.slice(0, 5);
      if (textoBase.includes(raiz)) puntaje += 1;
    }
    if (puntaje > mejorPuntaje) {
      mejorPuntaje = puntaje;
      mejor = cat;
    }
  }
  return mejor;
}
cargarEnvLocal();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL o la clave de Supabase en .env.local');
}

const supabase = createClient(supabaseUrl, supabaseKey);

const { data: catRows, error: catError } = await supabase
  .from('lov_categoria_articulos')
  .select('nombre')
  .order('nombre', { ascending: true });

if (catError || !catRows?.length) {
  throw new Error(`No se pudieron leer categorías de lov_categoria_articulos: ${catError?.message}`);
}

const categoriasLov = catRows.map((c) => c.nombre);
const subdominioBlog = 'casasenventasurco';
const hostBlog = `${subdominioBlog}.blogspot.com`;
const rutaFeed = '/feeds/posts/default?alt=json&max-results=150';
const feedUrl = `https://${hostBlog}${rutaFeed}`;


const res = await fetch(feedUrl);
if (!res.ok) {
  throw new Error(`No se pudo leer el feed de Blogspot (${res.status})`);
}

const json = await res.json();
const entries = json?.feed?.entry || [];

let migrados = 0;
for (const entry of entries) {
  const titulo = entry?.title?.$t?.trim();
  const contenidoHtml = entry?.content?.$t || entry?.summary?.$t || '';
  if (!titulo || !contenidoHtml) continue;

  const etiquetas = (entry?.category || []).map((c) => c.term).filter(Boolean);
  const slug = crearSlug(titulo);
  const categoria = elegirCategoria(categoriasLov, etiquetas, titulo, contenidoHtml);
  const resumen = crearResumen(contenidoHtml);
  const imagenPortada = extraerPrimeraImagen(entry, contenidoHtml);
  const palabras = resumen ? contenidoHtml.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length : 0;
  const tiempoLectura = Math.max(1, Math.round(palabras / 200));

  const { error } = await supabase
    .from('articulos_guia')
    .upsert(
      {
        titulo,
        slug,
        categoria,
        resumen,
        contenido_html: contenidoHtml,
        imagen_portada_url: imagenPortada,
        tiempo_lectura_min: tiempoLectura,
        etiquetas,
        publicado: true,
      },

      { onConflict: 'slug' }
    );

  if (error) {
    console.error(`Error en "${titulo}":`, error.message);
  } else {
    migrados += 1;
    console.log(`OK -> [${categoria}] ${titulo}`);
  }
}

console.log(`Total migrados: ${migrados} de ${entries.length}`);
