import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export function obtenerUrlFoto(foto) {
  const base = process.env.NEXT_PUBLIC_CLOUDINARY_URL || 'https://res.cloudinary.com/obw6ciov/image/upload/';
    if (!foto) return `${base}Foto15_havrr3.webp`;
  const texto = String(foto).trim();
  if (!texto) return `${base}Foto15_havrr3.webp`;
  if (texto.startsWith('http://') || texto.startsWith('https://')) return texto;
  return `${base}${texto.replace(/\s+/g, '_')}`;
}

export function crearSlug(texto) {
  if (!texto) return 'propiedad';
  return texto
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
