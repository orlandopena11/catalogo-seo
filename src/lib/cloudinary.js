const CLOUDINARY_BASE_URL = 'https://res.cloudinary.com/obw6ciov/image/upload/';
const CLOUDINARY_LOGO_OVERLAY =
  'f_auto,q_auto/l_LOGO_INMOBILIARIA_EN_SURCO_ORLANDO_PENA_ovgjs9,fl_relative,w_0.16,g_south_east,x_24,y_24,o_90/';

export function resolverUrlPortada(valor) {
  if (!valor) return null;
  const limpio = String(valor).trim();
  if (!limpio) return null;

  // Si ya es una URL completa (ej. Blogger o YouTube), devolverla tal cual
  if (/^https?:\/\//i.test(limpio)) {
    return limpio;
  }

  // Si es el nombre/Public ID guardado en BD, anteponer la base de Cloudinary
  return CLOUDINARY_BASE_URL + CLOUDINARY_LOGO_OVERLAY + limpio.replace(/^\/+/, '');
}
