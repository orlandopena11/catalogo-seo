const CLOUDINARY_BASE_URL = 'https://res.cloudinary.com/obw6ciov/image/upload/';

export function resolverUrlPortada(valor) {
  if (!valor) return null;
  const limpio = String(valor).trim();
  if (!limpio) return null;

  // Si ya es una URL completa (ej. Blogger o YouTube), devolverla tal cual
  if (/^https?:\/\//i.test(limpio)) {
    return limpio;
  }

  // Si es el nombre/Public ID guardado en BD, anteponer la base de Cloudinary
  return CLOUDINARY_BASE_URL + limpio.replace(/^\/+/, '');
}
