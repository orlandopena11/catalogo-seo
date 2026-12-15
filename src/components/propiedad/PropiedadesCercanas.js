'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase, obtenerUrlFoto, crearSlug } from '@/lib/supabase';




export default function PropiedadesCercanas({
  propiedadId,
  latitud,
  longitud,
  distrito,
  tipoAnuncio,
}) {
  const [cercanas, setCercanas] = useState(new Array());
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    async function cargarCercanas() {
      if (!propiedadId) return;
      setCargando(true);
      try {
        const { data, error } = await supabase.rpc('obtener_propiedades_cercanas', {
          p_propiedad_id: String(propiedadId),
          p_latitud: latitud !== null && latitud !== undefined ? Number(latitud) : null,
          p_longitud: longitud !== null && longitud !== undefined ? Number(longitud) : null,
          p_distrito: distrito || null,
          p_tipo_anuncio: tipoAnuncio || null,
          p_radio_km: 3.0,
          p_limite: 6,
        });
        if (!error && activo) {
          setCercanas(Array.isArray(data) ? data : new Array());
        }
      } finally {
        if (activo) setCargando(false);
      }
    }
    cargarCercanas();
    return () => {
      activo = false;
    };
  }, [propiedadId, latitud, longitud, distrito, tipoAnuncio]);

  if (cargando) {
    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <p className="text-xs text-slate-500">Buscando propiedades cercanas en {distrito || 'la zona'}...</p>
      </section>
    );
  }

  if (cercanas.length === 0) return null;

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#002e50]">
            Propiedades Cercanas en {distrito || 'la Zona'}
          </h2>
          <p className="text-xs text-slate-500">
            Otras opciones activas de {tipoAnuncio || 'inmuebles'} a menos de 3 km de esta ubicación.
          </p>
        </div>
        <span className="text-[11px] font-bold bg-blue-50 text-[#006aff] px-3 py-1 rounded-full">
          {cercanas.length} {cercanas.length === 1 ? 'opción cercana' : 'opciones cercanas'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cercanas.map((item) => {
          const fotosArr = Array.isArray(item.galeria_fotos) ? item.galeria_fotos : new Array();
          const fotoUrl = obtenerUrlFoto(fotosArr[0] || null);
          const slugUrl = `/propiedad/${crearSlug(item.titulo)}-${item.propiedad_id}`;
          const simbolo = item.moneda === 'PEN' || item.moneda === 'S/' ? 'S/' : 'USD $';
          const area = item.area_construida || item.area_terreno;

          return (
            <Link
              key={item.propiedad_id}
              href={slugUrl}
              className="group border border-slate-200 rounded-xl overflow-hidden bg-white hover:shadow-md hover:border-[#006aff]/40 transition flex flex-col"
            >
              <div className="relative h-44 bg-slate-100 overflow-hidden">
                <img
                  src={fotoUrl}
                  alt={item.titulo}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  loading="lazy"
                />
                <span className="absolute top-2.5 left-2.5 bg-[#002e50]/90 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-md uppercase">
                  {item.tipo_propiedad} · {item.tipo_anuncio}
                </span>
                {item.distancia_km !== null && item.distancia_km !== undefined && (
                  <span className="absolute bottom-2.5 right-2.5 bg-emerald-600 text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full shadow-xs">
                    A {Number(item.distancia_km).toFixed(1)} km
                  </span>
                )}
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <p className="text-base font-extrabold text-[#006aff]">
                    {simbolo} {Number(item.precio_base || 0).toLocaleString('en-US')}
                  </p>
                  <h3 className="text-sm font-bold text-slate-800 line-clamp-1 group-hover:text-[#002e50] mt-0.5">
                    {item.titulo}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{item.distrito}</p>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 border-t border-slate-100 pt-2">
                  {item.habitaciones ? <span>{item.habitaciones} dorm.</span> : null}
                  {item.banos ? <span>{item.banos} baños</span> : null}
                  {area ? <span>{area} m²</span> : null}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
