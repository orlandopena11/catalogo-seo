'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';

export default function GraficoEvolucionM2() {
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [distritoSel, setDistritoSel] = useState('');
  const [monedaSel, setMonedaSel] = useState('USD');

  useEffect(() => {
    let activo = true;
    async function cargarTasaciones() {
      setCargando(true);
      const { data, error } = await supabase
        .from('tasacion_distrital')
        .select('*');

      if (error) console.warn('Error cargando tasacion_distrital:', error.message);
      if (!activo) return;
      const lista = (data || []).map((r) => ({
        ...r,
        trimestre_ano: r.trimestre_ano || r.trimestre || r.periodo || 'Periodo',
        venta_m2: r.venta_m2 ?? r.precio_venta_m2 ?? 0,
        alquiler_m2: r.alquiler_m2 ?? r.precio_alquiler_m2 ?? 0,
      })).sort((a, b) => String(a.trimestre_ano).localeCompare(String(b.trimestre_ano)));

      setRegistros(lista);
      if (lista.length > 0) {
        setDistritoSel(lista[0].distrito || '');
        setMonedaSel(lista[0].moneda || 'USD');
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

  const serieFiltrada = useMemo(() => {
    return registros.filter(
      (r) =>
        String(r.distrito || '').toLowerCase() === String(distritoSel || '').toLowerCase() &&
        String(r.moneda || 'USD').toUpperCase() === String(monedaSel || 'USD').toUpperCase()
    );
  }, [registros, distritoSel, monedaSel]);

  const puntosGrafico = useMemo(() => {
    if (serieFiltrada.length === 0) return [];
    const base = serieFiltrada.map((r) => ({
      etiqueta: r.trimestre_ano,
      venta: Number(r.venta_m2 || 0),
      alquiler: Number(r.alquiler_m2 || 0),
      esProyeccion: false,
    }));

    const ultimo = base[base.length - 1];
    const tasaAnual = 0.055;
    base.push({
      etiqueta: `${ultimo.etiqueta} (+1 Año Proy.)`,
      venta: Math.round(ultimo.venta * (1 + tasaAnual)),
      alquiler: Number((ultimo.alquiler * (1 + tasaAnual)).toFixed(2)),
      esProyeccion: true,
    });

    return base;
  }, [serieFiltrada]);

  if (cargando) {
    return <p className="p-6 text-sm text-slate-600">Cargando histórico de tasaciones distritales...</p>;
  }

  const maxVenta = Math.max(...puntosGrafico.map((p) => p.venta), 1);
  const ancho = 760;
  const alto = 260;
  const padX = 55;
  const padY = 30;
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
            Análisis trimestral de valor de venta y alquiler por metro cuadrado
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div>
            <label className="font-bold text-slate-600 mr-1.5">Distrito:</label>
            <select
              value={distritoSel}
              onChange={(e) => setDistritoSel(e.target.value)}
              className="h-9 border border-slate-300 rounded-lg px-2.5 bg-white font-semibold"
            >
              {distritosDisponibles.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-600 mr-1.5">Moneda:</label>
            <select
              value={monedaSel}
              onChange={(e) => setMonedaSel(e.target.value)}
              className="h-9 border border-slate-300 rounded-lg px-2.5 bg-white font-semibold"
            >
              <option value="USD">USD ($)</option>
              <option value="PEN">PEN (S/)</option>
            </select>
          </div>
        </div>
      </div>

      {puntosGrafico.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">
          No existen datos registrados para {distritoSel} en {monedaSel}.
        </p>
      ) : (
        <>
          <div className="w-full overflow-x-auto bg-slate-50 border border-slate-200 rounded-xl p-4">
            <svg viewBox={`0 0 ${ancho} ${alto}`} className="w-full min-w-[600px] h-64">
              <line x1={padX} y1={padY + utilH} x2={ancho - padX} y2={padY + utilH} stroke="#cbd5e1" strokeWidth="1.5" />
              <path d={rutaLinea} fill="none" stroke="#006aff" strokeWidth="3" />
              {coordsVenta.map((c, idx) => (
                <g key={idx}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={c.esProyeccion ? 7 : 5}
                    fill={c.esProyeccion ? '#ffb91d' : '#002e50'}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text x={c.x} y={c.y - 12} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
                    {monedaSel === 'PEN' ? 'S/' : '$'}{c.venta.toLocaleString('en-US')}
                  </text>
                  <text x={c.x} y={padY + utilH + 18} textAnchor="middle" fontSize="10" fill="#475569">
                    {c.etiqueta}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#002e50] text-white">
                  <th className="py-2.5 px-3">Periodo / Trimestre</th>
                  <th className="py-2.5 px-3">Venta / m² ({monedaSel})</th>
                  <th className="py-2.5 px-3">Alquiler / m² ({monedaSel})</th>
                  <th className="py-2.5 px-3">Estado</th>
                </tr>
              </thead>
              <tbody>
                {puntosGrafico.map((p, i) => (
                  <tr key={i} className={`border-b border-slate-200 ${p.esProyeccion ? 'bg-amber-50 font-bold' : 'bg-white'}`}>
                    <td className="py-2.5 px-3">{p.etiqueta}</td>
                    <td className="py-2.5 px-3">{monedaSel === 'PEN' ? 'S/' : '$'} {p.venta.toLocaleString('en-US')}</td>
                    <td className="py-2.5 px-3">{monedaSel === 'PEN' ? 'S/' : '$'} {p.alquiler.toLocaleString('en-US')}</td>
                    <td className="py-2.5 px-3">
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
