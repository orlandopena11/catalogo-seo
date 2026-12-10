'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase';

const PALETA_COLORES = ['#006aff', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const normalizarTexto = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

function calcularProyeccionLinealM2(serieValores, trimestresProyectar = 3) {
  const puntosValidos = serieValores
    .map((y, x) => ({ x, y }))
    .filter((p) => p.y !== null && p.y !== undefined && !isNaN(p.y));

  if (puntosValidos.length < 2) return Array(trimestresProyectar).fill(null);

  const n = puntosValidos.length;
  const sumX = puntosValidos.reduce((acc, p) => acc + p.x, 0);
  const sumY = puntosValidos.reduce((acc, p) => acc + p.y, 0);
  const sumXY = puntosValidos.reduce((acc, p) => acc + p.x * p.y, 0);
  const sumXX = puntosValidos.reduce((acc, p) => acc + p.x * p.x, 0);

  const divisor = n * sumXX - sumX * sumX;
  if (divisor === 0) return Array(trimestresProyectar).fill(puntosValidos[n - 1].y);

  const pendiente = (n * sumXY - sumX * sumY) / divisor;
  const intercepto = (sumY - pendiente * sumX) / n;

  const proyeccion = [];
  const inicio = serieValores.length;
  for (let i = 0; i < trimestresProyectar; i++) {
    const estimado = pendiente * (inicio + i) + intercepto;
    proyeccion.push(Math.max(0, Number(estimado.toFixed(2))));
  }
  return proyeccion;
}

function generarTrimestresFuturos(ultimoTrimestre, cantidad = 3) {
  const match = String(ultimoTrimestre || '').match(/^(\d{4})-T([1-4])$/);
  if (!match) return Array.from({ length: cantidad }, (_, i) => `Proy +${i + 1}`);

  let anio = parseInt(match[1], 10);
  let trim = parseInt(match[2], 10);
  const futuros = [];

  for (let i = 0; i < cantidad; i++) {
    trim++;
    if (trim > 4) {
      trim = 1;
      anio++;
    }
    futuros.push(`${anio}-T${trim} (Proy.)`);
  }
  return futuros;
}

export default function GraficoEvolucionM2() {
    const [registros, setRegistros] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const [busqueda, setBusqueda] = useState('');
    const [seleccionados, setSeleccionados] = useState([]);
    const [indiceHover, setIndiceHover] = useState(null);
  
    useEffect(() => {
      let activo = true;
      async function cargarVistaEvolucion() {
        setCargando(true);
        setErrorMsg('');
  
        const { data, error } = await supabase
          .from('vista_evolucion_m2')
          .select('*')
          .order('trimestre_ano', { ascending: true });
  
        if (!activo) return;
        if (error) {
          setErrorMsg(error.message);
          setCargando(false);
          return;
        }
  
        const lista = data || [];
        setRegistros(lista);
  
        const mapa = new Map();
        lista.forEach((r) => {
          if (!mapa.has(r.codigo_ubigeo)) {
            mapa.set(r.codigo_ubigeo, r.etiqueta_completa || r.distrito || r.codigo_ubigeo);
          }
        });
  
        const ordenados = Array.from(mapa.entries())
          .map(([codigo, etiqueta]) => ({ codigo, etiqueta }))
          .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta));
  
        setSeleccionados(ordenados.slice(0, 3).map((d) => d.codigo));
        setCargando(false);
      }
  
      cargarVistaEvolucion();
      return () => {
        activo = false;
      };
    }, []);
  
    const listaDistritos = useMemo(() => {
      const mapa = new Map();
      registros.forEach((r) => {
        if (!mapa.has(r.codigo_ubigeo)) {
          mapa.set(r.codigo_ubigeo, r.etiqueta_completa || r.distrito || r.codigo_ubigeo);
        }
      });
      return Array.from(mapa.entries())
        .map(([codigo, etiqueta]) => ({ codigo, etiqueta }))
        .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta));
    }, [registros]);
  
    const distritosFiltrados = useMemo(() => {
      const q = normalizarTexto(busqueda);
      if (!q) return listaDistritos;
      return listaDistritos.filter((d) => normalizarTexto(d.etiqueta).includes(q));
    }, [listaDistritos, busqueda]);

    const datosGrafico = useMemo(() => {
        if (registros.length === 0 || seleccionados.length === 0) return null;
    
        const setTrim = new Set(registros.map((r) => r.trimestre_ano));
        const trimestresHist = Array.from(setTrim).sort();
        const trimestresFut = generarTrimestresFuturos(trimestresHist[trimestresHist.length - 1], 3);
        const etiquetasX = [...trimestresHist, ...trimestresFut];
    
        const series = seleccionados.map((codigo, idx) => {
          const color = PALETA_COLORES[idx % PALETA_COLORES.length];
          const infoDist = listaDistritos.find((d) => d.codigo === codigo);
          const etiqueta = infoDist ? infoDist.etiqueta : codigo;
    
          const filas = registros.filter((r) => r.codigo_ubigeo === codigo);
          const mapaVal = new Map(filas.map((r) => [r.trimestre_ano, Number(r.venta_m2)]));
    
          const histValores = trimestresHist.map((t) => (mapaVal.has(t) ? mapaVal.get(t) : null));
          const proyValores = calcularProyeccionLinealM2(histValores, 3);
    
          const ultimoHist = histValores[histValores.length - 1];
          const proyCompleta = [
            ...Array(Math.max(0, trimestresHist.length - 1)).fill(null),
            ultimoHist,
            ...proyValores,
          ];
    
          return { codigo, etiqueta, color, histValores, proyCompleta };
        });
    
        const todosValores = series.flatMap((s) => [...s.histValores, ...s.proyCompleta]).filter((v) => v !== null);
        const maxVal = Math.max(...todosValores, 3000);
        const minVal = Math.min(...todosValores, 500);
        const techo = Math.ceil(maxVal / 500) * 500;
        const piso = Math.max(0, Math.floor(minVal / 500) * 500);
    
        return { etiquetasX, series, techo, piso, totalHist: trimestresHist.length };
      }, [registros, seleccionados, listaDistritos]);
    
      function alternarDistrito(codigo) {
        if (seleccionados.includes(codigo)) {
          setSeleccionados(seleccionados.filter((c) => c !== codigo));
        } else {
          if (seleccionados.length >= 5) {
            alert('Puedes comparar un máximo de 5 distritos a la vez.');
            return;
          }
          setSeleccionados([...seleccionados, codigo]);
        }
      }
    
      if (cargando) {
        return <p className="p-8 text-center text-sm text-slate-600">Cargando catálogo de distritos y series históricas...</p>;
      }
    
      if (errorMsg) {
        return <p className="p-8 text-center text-sm text-red-600">Error cargando vista_evolucion_m2: {errorMsg}</p>;
      }

      const ancho = 980;
      const alto = 390;
      const padIzq = 68;
      const padDer = 24;
      const padTop = 24;
      const padBot = 58;
      const utilW = ancho - padIzq - padDer;
      const utilH = alto - padTop - padBot;
    
      const pasosY = [];
      if (datosGrafico) {
        for (let v = datosGrafico.piso; v <= datosGrafico.techo; v += 500) {
          pasosY.push(v);
        }
      }
    
      const obtenerX = (idx, total) => padIzq + (total > 1 ? (idx / (total - 1)) * utilW : utilW / 2);
      const obtenerY = (val, piso, techo) => padTop + utilH - ((val - piso) / Math.max(techo - piso, 1)) * utilH;
    
      return (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#002e50]">
                Comparativa Histórica y Proyección de Valor por m²
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Selecciona entre <strong>1 y 5 distritos</strong>. La línea continua muestra data real y la punteada la proyección a 3 trimestres.
              </p>
            </div>
    
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Filtrar distrito..."
                className="h-9 border border-slate-300 rounded-lg px-3 text-xs w-52 bg-white"
              />
              <span
                className={`text-xs font-bold px-3 py-2 rounded-lg border ${
                  seleccionados.length < 1
                    ? 'bg-red-50 text-red-600 border-red-200'
                    : 'bg-blue-50 text-[#006aff] border-blue-200'
                }`}
              >
                Seleccionados: {seleccionados.length} / 5 {seleccionados.length < 1 ? '(Mínimo 1)' : ''}
              </span>
            </div>
          </div>
    
          <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-3 bg-slate-50 border border-slate-200 rounded-lg">
            {distritosFiltrados.map((d) => {
              const activo = seleccionados.includes(d.codigo);
              return (
                <button
                  key={d.codigo}
                  type="button"
                  onClick={() => alternarDistrito(d.codigo)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    activo
                      ? 'bg-[#006aff] text-white border-[#006aff]'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-[#006aff]'
                  }`}
                >
                  {activo ? '✓ ' : '+ '}
                  {d.etiqueta}
                </button>
              );
            })}
          </div>
    
          {datosGrafico && (
            <div className="bg-white border border-slate-200 rounded-lg p-3 overflow-x-auto relative">
              {indiceHover !== null && datosGrafico.etiquetasX[indiceHover] && (
                <div className="mb-2 bg-slate-900 text-white text-xs rounded-lg px-3 py-2 inline-flex flex-wrap items-center gap-3">
                  <strong className="text-[#ffb91d]">{datosGrafico.etiquetasX[indiceHover]}</strong>
                  {datosGrafico.series.map((s) => {
                    const vHist = s.histValores[indiceHover];
                    const vProy = s.proyCompleta[indiceHover];
                    const val = vHist !== undefined && vHist !== null ? vHist : vProy;
                    if (val === null || val === undefined) return null;
                    return (
                      <span key={s.codigo} className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: s.color }} />
                        <span>{s.etiqueta.split(' (')[0]}:</span>
                        <strong>$ {val.toLocaleString('en-US', { minimumFractionDigits: 2 })}/m²</strong>
                      </span>
                    );
                  })}
                </div>
              )}
    
              <svg viewBox={`0 0 ${ancho} ${alto}`} className="w-full min-w-[780px] h-[380px]">
                {pasosY.map((v) => {
                  const y = obtenerY(v, datosGrafico.piso, datosGrafico.techo);
                  return (
                    <g key={v}>
                      <line x1={padIzq} y1={y} x2={ancho - padDer} y2={y} stroke="#e2e8f0" strokeWidth="1" />
                      <text x={padIzq - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                        $ {v}
                      </text>
                    </g>
                  );
                })}
    
                <text x={18} y={alto / 2} transform={`rotate(-90 18 ${alto / 2})`} textAnchor="middle" fontSize="12" fontWeight="700" fill="#334155">
                  Valor Venta por m²
                </text>
    
                {datosGrafico.etiquetasX.map((etq, idx) => {
                  const x = obtenerX(idx, datosGrafico.etiquetasX.length);
                  if (idx % 3 !== 0 && idx !== datosGrafico.etiquetasX.length - 1) return null;
                  return (
                    <text key={etq} x={x} y={alto - 24} textAnchor="middle" fontSize="10" fill="#64748b">
                      {etq.replace(' (Proy.)', '')}
                    </text>
                  );
                })}
    
                <text x={ancho / 2} y={alto - 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#334155">
                  Trimestre
                </text>
    
                {datosGrafico.series.map((s) => {
                  const total = datosGrafico.etiquetasX.length;
                  const puntosHist = s.histValores
                    .map((v, i) => (v !== null ? { x: obtenerX(i, total), y: obtenerY(v, datosGrafico.piso, datosGrafico.techo), v, i } : null))
                    .filter(Boolean);
    
                  const puntosProy = s.proyCompleta
                    .map((v, i) => (v !== null ? { x: obtenerX(i, total), y: obtenerY(v, datosGrafico.piso, datosGrafico.techo), v, i } : null))
                    .filter(Boolean);
    
                  const pathHist = puntosHist.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                  const pathProy = puntosProy.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    
                  return (
                    <g key={s.codigo}>
                      <path d={pathHist} fill="none" stroke={s.color} strokeWidth="2.5" />
                      <path d={pathProy} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray="6 6" />
                      {puntosHist.map((p) => (
                        <circle
                          key={`h-${p.i}`}
                          cx={p.x}
                          cy={p.y}
                          r="3.8"
                          fill={s.color}
                          className="cursor-pointer"
                          onMouseEnter={() => setIndiceHover(p.i)}
                        />
                      ))}
                      {puntosProy.slice(1).map((p) => (
                        <rect
                          key={`p-${p.i}`}
                          x={p.x - 3.5}
                          y={p.y - 3.5}
                          width="7"
                          height="7"
                          transform={`rotate(45 ${p.x} ${p.y})`}
                          fill={s.color}
                          className="cursor-pointer"
                          onMouseEnter={() => setIndiceHover(p.i)}
                        />
                      ))}
                    </g>
                  );
                })}
              </svg>
    
              <div className="flex flex-wrap justify-center gap-5 pt-2 border-t border-slate-100 text-xs font-semibold text-slate-700">
                {datosGrafico.series.map((s) => (
                  <div key={s.codigo} className="flex items-center gap-2">
                    <span className="w-4 h-1.5 rounded inline-block" style={{ backgroundColor: s.color }} />
                    <span>{s.etiqueta}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }
    