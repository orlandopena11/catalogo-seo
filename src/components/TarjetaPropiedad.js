'use client';

import { useState } from 'react';
import Link from 'next/link';
import { obtenerUrlFoto, crearSlug } from '@/lib/supabase';

export default function TarjetaPropiedad({ prop }) {
  const [fotoIdx, setFotoIdx] = useState(0);

  const listaCruda = Array.isArray(prop.galeria_fotos) ? prop.galeria_fotos.slice(0, 5) : [];
  const fotos = listaCruda.length > 0 ? listaCruda.map(obtenerUrlFoto) : [obtenerUrlFoto(null)];

  const slugUrl = `/propiedad/${crearSlug(prop.titulo)}-${prop.propiedad_id}`;
  const simbolo = prop.moneda === 'PEN' || prop.moneda === 'S/' ? 'S/' : 'USD $';
  const estadoPub = String(prop.estado_publicacion || '').toLowerCase();
  const esVendida = estadoPub.includes('vendid');
  const esAlquiler = String(prop.tipo_anuncio || '').toLowerCase().includes('alquiler');

  const anterior = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setFotoIdx((prev) => (prev - 1 + fotos.length) % fotos.length);
  };

  const siguiente = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setFotoIdx((prev) => (prev + 1) % fotos.length);
  };

  return (
    <article
      className={`bg-white rounded-lg border shadow-sm hover:shadow-md transition overflow-hidden flex flex-col ${
        esVendida ? 'border-amber-300' : esAlquiler ? 'border-orange-200' : 'border-slate-200'
      }`}
    >
      <div className="relative h-44 bg-slate-100 overflow-hidden group">
        <Link href={slugUrl} className="block w-full h-full">
          <img
            src={fotos[fotoIdx]}
            alt={prop.titulo || 'Propiedad'}
            className="w-full h-full object-cover transition duration-500"
          />
        </Link>

        {prop.fecha_valorizacion && (
          <img
            src="/escudo-valor-mercado.png"
            alt="Valor de Mercado Validado"
            title={`Valor de mercado validado el ${prop.fecha_valorizacion}`}
            className="absolute -top-1.5 -left-1.5 z-20 w-20 h-20 object-contain drop-shadow-lg pointer-events-none"
          />
        )}

        <span
          className={`absolute top-2.5 ${
            prop.fecha_valorizacion ? 'left-[74px] max-w-[50%]' : 'left-2.5 max-w-[65%]'
          } bg-[#002e50]/90 text-white text-[10px] font-bold uppercase px-2 py-0.5 rounded truncate pointer-events-none`}
        >
          {prop.titulo}
        </span>



        <span
          className={`absolute top-2.5 right-2.5 text-white text-[10px] font-extrabold uppercase px-2 py-0.5 rounded shadow pointer-events-none ${
            esVendida ? 'bg-amber-600' : esAlquiler ? 'bg-orange-600' : 'bg-[#006aff]'
          }`}
        >
          {esVendida ? 'Vendida' : esAlquiler ? 'Alquiler' : 'Venta'}
        </span>


        {fotos.length > 1 && (
          <>
            <button
              type="button"
              onClick={anterior}
              aria-label="Foto anterior"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 text-white text-sm font-bold flex items-center justify-center transition hover:bg-black"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={siguiente}
              aria-label="Foto siguiente"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/60 text-white text-sm font-bold flex items-center justify-center transition hover:bg-black"
            >
              ›
            </button>

            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
              {fotos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setFotoIdx(idx);
                  }}
                  className={`w-2 h-2 rounded-full transition ${
                    idx === fotoIdx ? 'bg-white scale-110' : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between">
        <div>
          <p className={`text-xl font-extrabold ${esVendida ? 'text-amber-600' : esAlquiler ? 'text-orange-600' : 'text-slate-900'}`}>
            {simbolo}{Number(prop.precio_base || 0).toLocaleString('en-US')}
            {esAlquiler && !esVendida && <span className="text-xs font-semibold text-slate-500"> /mes</span>}
          </p>


          <p className="text-xs text-slate-700 font-semibold mt-1">
            {prop.habitaciones || 0} Dormitorios | {prop.banos || 0} Baños | {prop.estacionamientos || 0} Estacionamiento
          </p>
          <p className="text-xs text-slate-600 mt-1">
            <span className="font-bold">{prop.tipo_propiedad}</span> - {prop.subtipo_propiedad || prop.tipo_anuncio}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Construido: {prop.area_construida || 0} m² | Terreno: {prop.area_terreno || 0} m²
          </p>
        </div>

        <div className="mt-2 pt-2 border-t border-slate-100">
          <Link href={slugUrl} className="text-xs text-slate-600 hover:text-[#006aff] line-clamp-1">
            {prop.direccion || prop.distrito}, {prop.distrito}
          </Link>
        </div>
      </div>
    </article>
  );
}
