'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';

export default function GraficoEvolucionM2() {
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [distritoSel, setDistritoSel] = useState('');

  useEffect(() => {
    let activo = true;
    async function cargarTasaciones() {
      setCargando(true);
      const [{ data: tasaciones }, { data: ubigeos }] = await Promise.all([
        supabase
          .from('tasacion_distrital')
          .select('codigo_ubigeo, trimestre_ano, venta_m2')
          .order('trimestre_ano', { ascending: true }),
        supabase
          .from('ubicaciones_territoriales')
          .select('ubigeo_id, nivel_3'),
      ]);

      if (!activo) return;
      const mapaUbigeo = new Map(
        (ubigeos || []).map((u) => [String(u.ubigeo_id).trim(), u.nivel_3])
      );

      const lista = (tasaciones || []).map((r) => {
        const cod = String(r.codigo_ubigeo || '').trim();
        return {
          codigo_ubigeo: cod,
          distrito: mapaUbigeo.get(cod) || cod,
          trimestre_ano: r.trimestre_ano,
          venta_m2: Number(r.venta_m2 || 0),
        };
      });

      setRegistros(lista);
      const distritosUnicos = [...new Set(lista.map((item) => item.distrito))].sort();
      if (distritosUnicos.length > 0) {
        setDistritoSel(distritosUnicos[0]);
      }
      setCargando(false);
    }
    cargarTasaciones();
    return () => {
      activo = false;
    };
  }, []);

  const distritosDisponibles = useMemo(() => {
    return [...new Set(registros.map((r) => r.distrito).filter(Boolean))].sort();
  }, [registros]);

  const puntosGrafico = useMemo(() => {
    const serie = registros.filter((r) => r.distrito === distritoSel);
    if (serie.length === 0) return [];

    const base = serie.map((r) => ({
      etiqueta: r.trimestre_ano,
      venta: Number(r.venta_m2 || 0),
      esProyeccion: false,
    }));

    const ultimo = base[base.length - 1];
    base.push({
      etiqueta: `${ultimo.etiqueta} (+1 Año)`,
      venta: Math.round(ultimo.venta * 1.055),
      esProyeccion: true,
    });

    return base;
  }, [registros, distritoSel]);

  if (cargando) {
    return <p className="p-6 text-sm text-slate-600">Cargando histórico de tasaciones distritales...</p>;
  }

  const maxVenta = Math.max(...puntosGrafico.map((p) => p.venta), 1);
  const ancho = Math.max(760, puntosGrafico.length * 52);
  const alto = 270;
  const padX = 55;
  const padY = 35;
  const utilW = ancho - padX * 2;
  const utilH = alto - padY * 2;

  const coordsVenta = puntosGrafico.map((p, i) => {
    const x = padX + (puntosGrafico.length > 1 ? (i / (puntosGrafico.length - 1)) * utilW : utilW / 2);
    const y = padY + utilH - (p.venta / (maxVenta * 1.1)) * utilH;
    return { ...p, x, y };
  });

  const rutaLinea = coordsVenta.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-extrabold text-[#002e50]">
            Evolución Histórica m² y Proyección (+5.5% Anual)
          </h3>
          <p className="text-xs text-slate-500">
            Valor promedio de venta por metro cuadrado (USD / m²) por trimestre
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label className="font-bold text-slate-700">Distrito:</label>
          <select
            value={distritoSel}
            onChange={(e) => setDistritoSel(e.target.value)}
            className="h-9 border border-slate-300 rounded-lg px-3 bg-white font-bold text-[#002e50]"
          >
            {distritosDisponibles.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>

      {puntosGrafico.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">
          No existen datos registrados para {distritoSel}.
        </p>
      ) : (
        <>
          <div className="w-full overflow-x-auto bg-slate-50 border border-slate-200 rounded-xl p-4">
            <svg viewBox={`0 0 ${ancho} ${alto}`} style={{ width: `${ancho}px` }} className="h-64">
              <line x1={padX} y1={padY + utilH} x2={ancho - padX} y2={padY + utilH} stroke="#cbd5e1" strokeWidth="1.5" />
              <path d={rutaLinea} fill="none" stroke="#006aff" strokeWidth="3" />
              {coordsVenta.map((c, idx) => (
                <g key={idx}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={c.esProyeccion ? 7 : 4.5}
                    fill={c.esProyeccion ? '#ffb91d' : '#002e50'}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text x={c.x} y={c.y - 11} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">
                    ${c.venta.toLocaleString('en-US')}
                  </text>
                  <text x={c.x} y={padY + utilH + 18} textAnchor="middle" fontSize="9.5" fill="#475569">
                    {c.etiqueta}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-80">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0">
                <tr className="bg-[#002e50] text-white">
                  <th className="py-2.5 px-3">Periodo / Trimestre</th>
                  <th className="py-2.5 px-3">Valor Venta / m² (USD)</th>
                  <th className="py-2.5 px-3">Estado</th>
                </tr>
              </thead>
              <tbody>
                {[...puntosGrafico].reverse().map((p, i) => (
                  <tr key={i} className={`border-b border-slate-200 ${p.esProyeccion ? 'bg-amber-50 font-bold' : 'bg-white'}`}>
                    <td className="py-2 px-3">{p.etiqueta}</td>
                    <td className="py-2 px-3">$ {p.venta.toLocaleString('en-US')}</td>
                    <td className="py-2 px-3">
                      {p.esProyeccion ? (
                        <span className="bg-amber-200 text-amber-900 px-2 py-0.5 rounded text-[10px] uppercase">Proyección 1 Año</span>
                      ) : (
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] uppercase">Histórico Real</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
