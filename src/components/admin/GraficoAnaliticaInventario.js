'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ROL_ID_ADMIN } from '@/lib/adminConfig';

const DIMENSIONES = [
  { key: 'zona_inmobiliaria', label: 'Zona Inmobiliaria' },
  { key: 'distrito', label: 'Distrito' },
  { key: 'tipo_propiedad', label: 'Tipo de Propiedad' },
  { key: 'subtipo_propiedad', label: 'Subtipo de Propiedad' },
  { key: 'estado_publicacion', label: 'Estado Publicación' },
  { key: 'situacion_propiedad', label: 'Situación Propiedad' },
  { key: 'tipo_anuncio', label: 'Tipo de Anuncio' },
  { key: 'estado_anuncio', label: 'Estado del Anuncio' },
  { key: 'plan_id_fk', label: 'Plan de Anuncio' },
  { key: 'estado_pago', label: 'Estado de Pago' },
];

const PALETA_PIE = [
  '#006aff',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
  '#ec4899',
  '#14b8a6',
  '#f97316',
  '#64748b',
];

export default function GraficoAnaliticaInventario({ usuarioActual, rolId }) {
  const esAdmin = Number(rolId) === ROL_ID_ADMIN;
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [dimensionActiva, setDimensionActiva] = useState('zona_inmobiliaria');
  const [filtros, setFiltros] = useState({
    zona_inmobiliaria: '',
    distrito: '',
    tipo_propiedad: '',
    subtipo_propiedad: '',
    estado_publicacion: '',
    situacion_propiedad: '',
    tipo_anuncio: '',
    estado_anuncio: '',
    plan_id_fk: '',
    estado_pago: '',
  });

  useEffect(() => {
    let activo = true;
    async function cargarDatos() {
      if (!usuarioActual?.id) return;
      setCargando(true);

      let qProps = supabase
        .from('propiedad')
        .select(
          'propiedad_id, usuario_id_fk, codigo_ubigeo_id_fk, tipo_propiedad, subtipo_propiedad, distrito, estado_publicacion, situacion_propiedad'
        );

      if (!esAdmin) {
        qProps = qProps.eq('usuario_id_fk', usuarioActual.id);
      }

      const [resProps, resAnuns, resPlanes, resUbic] = await Promise.all([
        qProps,
        supabase
          .from('anuncio')
          .select('propiedad_id_fk, tipo_anuncio, estado_anuncio, plan_id_fk, estado_pago'),
        supabase.from('lov_planes').select('plan_id, nombre_plan'),
        supabase
          .from('ubicaciones_territoriales')
          .select('id, codigo_oficial, nombre, nivel_jerarquia, zona_inmobiliaria')
          .eq('nivel_jerarquia', 3),
      ]);

      if (!activo) return;

      const mapaPlanes = {};
      (resPlanes.data || []).forEach((p) => {
        mapaPlanes[p.plan_id] = p.nombre_plan || p.plan_id;
      });

      const mapaZonaPorUbigeo = {};
      const mapaZonaPorDistrito = {};
      (resUbic.data || []).forEach((u) => {
        if (!u.zona_inmobiliaria) return;
        if (u.id !== null && u.id !== undefined) {
          mapaZonaPorUbigeo[String(u.id)] = u.zona_inmobiliaria;
        }
        if (u.codigo_oficial) {
          mapaZonaPorUbigeo[String(u.codigo_oficial).trim()] = u.zona_inmobiliaria;
        }
        if (u.nombre) {
          mapaZonaPorDistrito[String(u.nombre).trim().toUpperCase()] = u.zona_inmobiliaria;
        }
      });

      const mapaAnuncioPorProp = {};
      (resAnuns.data || []).forEach((a) => {
        if (!mapaAnuncioPorProp[a.propiedad_id_fk]) {
          mapaAnuncioPorProp[a.propiedad_id_fk] = a;
        }
      });

      const combinados = (resProps.data || []).map((p) => {
        const anun = mapaAnuncioPorProp[p.propiedad_id] || {};
        const planEtiqueta = anun.plan_id_fk
          ? mapaPlanes[anun.plan_id_fk] || anun.plan_id_fk
          : 'Sin plan';
        const zona =
          mapaZonaPorUbigeo[String(p.codigo_ubigeo_id_fk || '').trim()] ||
          mapaZonaPorDistrito[String(p.distrito || '').trim().toUpperCase()] ||
          'Sin zona';

        return {
          propiedad_id: p.propiedad_id,
          zona_inmobiliaria: zona,
          distrito: p.distrito || 'Sin distrito',
          tipo_propiedad: p.tipo_propiedad || 'Sin definir',
          subtipo_propiedad: p.subtipo_propiedad || 'Sin subtipo',
          estado_publicacion: p.estado_publicacion || 'Sin estado',
          situacion_propiedad: p.situacion_propiedad || 'Sin definir',
          tipo_anuncio: anun.tipo_anuncio || 'Sin anuncio',
          estado_anuncio: anun.estado_anuncio || 'Sin anuncio',
          plan_id_fk: planEtiqueta,
          estado_pago: anun.estado_pago || 'Sin definir',
        };
      });

      setRegistros(combinados);
      setCargando(false);
    }

    cargarDatos();
    return () => {
      activo = false;
    };
  }, [usuarioActual, esAdmin]);

  const opcionesPorFiltro = useMemo(() => {
    const mapa = {};
    DIMENSIONES.forEach(({ key }) => {
      const fuente =
        key === 'distrito' && filtros.zona_inmobiliaria
          ? registros.filter((r) => r.zona_inmobiliaria === filtros.zona_inmobiliaria)
          : registros;
      const unicos = [...new Set(fuente.map((r) => r[key]).filter(Boolean))].sort();
      mapa[key] = unicos;
    });
    return mapa;
  }, [registros, filtros.zona_inmobiliaria]);

  const manejarCambioFiltro = (key, valor) => {
    const siguiente = { ...filtros, [key]: valor };
    if (key === 'zona_inmobiliaria') {
      siguiente.distrito = '';
    }
    setFiltros(siguiente);

    // Si se seleccionó un valor específico en la dimensión que estaba graficándose (o en cascada),
    // avanzar automáticamente a la primera dimensión que aún esté en "Todos" ('')
    if (valor) {
      const siguienteSinFiltrar = DIMENSIONES.find((d) => !siguiente[d.key]);
      if (siguienteSinFiltrar) {
        setDimensionActiva(siguienteSinFiltrar.key);
      }
    } else {
      // Si volvió a "Todos", agrupar precisamente por esa columna recién liberada
      setDimensionActiva(key);
    }
  };




  const registrosFiltrados = useMemo(() => {
    return registros.filter((item) =>
      DIMENSIONES.every(({ key }) => !filtros[key] || item[key] === filtros[key])
    );
  }, [registros, filtros]);

  const datosPie = useMemo(() => {
    const conteo = {};
    registrosFiltrados.forEach((item) => {
      const val = item[dimensionActiva] || 'Sin definir';
      conteo[val] = (conteo[val] || 0) + 1;
    });

    const ordenados = Object.entries(conteo)
      .map(([etiqueta, cantidad]) => ({ etiqueta, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad);

    const maxSegmentos = 8;
    const finales =
      ordenados.length > maxSegmentos
        ? [
            ...ordenados.slice(0, maxSegmentos),
            {
              etiqueta: 'Otros',
              cantidad: ordenados
                .slice(maxSegmentos)
                .reduce((acc, cur) => acc + cur.cantidad, 0),
            },
          ]
        : ordenados;

    const total = finales.reduce((acc, s) => acc + s.cantidad, 0);
    let anguloAcumulado = -Math.PI / 2;

    return finales.map((seg, idx) => {
      const fraccion = total > 0 ? seg.cantidad / total : 0;
      const anguloInicio = anguloAcumulado;
      const anguloFin = anguloInicio + fraccion * Math.PI * 2;
      const anguloMedio = (anguloInicio + anguloFin) / 2;
      anguloAcumulado = anguloFin;

      return {
        ...seg,
        total,
        porcentaje: total > 0 ? ((seg.cantidad / total) * 100).toFixed(2) : '0.00',
        color: PALETA_PIE[idx % PALETA_PIE.length],
        anguloInicio,
        anguloFin,
        anguloMedio,
        fraccion,
      };
    });
  }, [registrosFiltrados, dimensionActiva]);

  const limpiarFiltros = () => {
    setFiltros({
      zona_inmobiliaria: '',
      distrito: '',
      tipo_propiedad: '',
      subtipo_propiedad: '',
      estado_publicacion: '',
      situacion_propiedad: '',
      tipo_anuncio: '',
      estado_anuncio: '',
      plan_id_fk: '',
      estado_pago: '',
    });
    setDimensionActiva('zona_inmobiliaria');
  };


  const hayFiltrosActivos = Object.values(filtros).some(Boolean);
  const labelDimensionActual =
    DIMENSIONES.find((d) => d.key === dimensionActiva)?.label || dimensionActiva;

  const cx = 360;
  const cy = 205;
  const radio = 120;

  const describirSector = (inicio, fin, fraccion) => {
    if (fraccion >= 0.9999) {
      return `M ${cx} ${cy - radio} A ${radio} ${radio} 0 1 1 ${cx - 0.01} ${cy - radio} Z`;
    }
    const x1 = cx + radio * Math.cos(inicio);
    const y1 = cy + radio * Math.sin(inicio);
    const x2 = cx + radio * Math.cos(fin);
    const y2 = cy + radio * Math.sin(fin);
    const arcoGrande = fin - inicio > Math.PI ? 1 : 0;
    return `M ${cx} ${cy} L ${x1} ${y1} A ${radio} ${radio} 0 ${arcoGrande} 1 ${x2} ${y2} Z`;
  };

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-lg font-extrabold text-[#002e50]">
            Analítica de Propiedades y Anuncios
          </h3>
          <p className="text-xs text-slate-500">
            Prefiltra por Zona Inmobiliaria y atributos clave para analizar la composición del inventario
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="selector-dimension-pie" className="text-xs font-bold text-slate-700">
            Agrupar gráfico por:
          </label>
          <select
            id="selector-dimension-pie"
            value={dimensionActiva}
            onChange={(e) => setDimensionActiva(e.target.value)}
            className="h-9 rounded-lg border-2 border-[#006aff] bg-blue-50/50 px-3 text-xs font-extrabold text-[#002e50]"
          >
            {DIMENSIONES.map((d) => (
              <option key={d.key} value={d.key}>
                {d.label}
              </option>
            ))}
          </select>

          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={limpiarFiltros}
              className="h-9 rounded-lg border border-slate-300 bg-slate-100 px-3 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {DIMENSIONES.map(({ key, label }) => (
          <div key={key}>
            <label className="mb-1 block truncate text-[11px] font-bold text-slate-700">
              {label}
            </label>
            <select
              value={filtros[key]}
              onChange={(e) => manejarCambioFiltro(key, e.target.value)}
              className={`h-8 w-full rounded-lg border px-2 text-xs ${
                filtros[key]
                  ? 'border-[#006aff] bg-blue-50 font-bold text-[#002e50]'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              <option value="">Todos</option>
              {(opcionesPorFiltro[key] || []).map((op) => (
                <option key={op} value={op}>
                  {op}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {cargando ? (
        <div className="py-12 text-center text-sm text-slate-500">
          Cargando distribución de inventario...
        </div>
      ) : registrosFiltrados.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">
          No hay propiedades que coincidan con la combinación de filtros seleccionada.
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <div className="mb-2 text-center text-sm font-extrabold text-slate-800">
            Distribución por {labelDimensionActual} — Total: {registrosFiltrados.length}{' '}
            {registrosFiltrados.length === 1 ? 'propiedad' : 'propiedades'}
          </div>

          <div className="w-full max-w-3xl overflow-x-auto">
            <svg viewBox="0 0 720 410" className="mx-auto h-auto w-full max-w-[720px]">
              {datosPie.map((seg) => {
                const cos = Math.cos(seg.anguloMedio);
                const sin = Math.sin(seg.anguloMedio);
                const ladoDerecho = cos >= 0;

                const xBorde = cx + (radio + 4) * cos;
                const yBorde = cy + (radio + 4) * sin;
                const xCodo = cx + (radio + 26) * cos;
                const yCodo = cy + (radio + 26) * sin;
                const xTexto = ladoDerecho ? xCodo + 24 : xCodo - 24;

                return (
                  <g key={seg.etiqueta}>
                    <path
                      d={describirSector(seg.anguloInicio, seg.anguloFin, seg.fraccion)}
                      fill={seg.color}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <polyline
                      points={`${xBorde},${yBorde} ${xCodo},${yCodo} ${xTexto},${yCodo}`}
                      fill="none"
                      stroke="#475569"
                      strokeWidth="1.2"
                    />
                    <text
                      x={ladoDerecho ? xTexto + 6 : xTexto - 6}
                      y={yCodo - 3}
                      textAnchor={ladoDerecho ? 'start' : 'end'}
                      className="fill-slate-800 text-[11px] font-bold"
                    >
                      {seg.etiqueta}, {seg.cantidad}
                    </text>
                    <text
                      x={ladoDerecho ? xTexto + 6 : xTexto - 6}
                      y={yCodo + 11}
                      textAnchor={ladoDerecho ? 'start' : 'end'}
                      className="fill-slate-600 text-[11px] font-semibold"
                    >
                      {seg.porcentaje}%
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-2 flex flex-wrap justify-center gap-3 border-t border-slate-200 pt-4">
            {datosPie.map((seg) => (
              <div
                key={seg.etiqueta}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
              >
                <span
                  className="inline-block h-3 w-3 shrink-0 rounded-xs"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-bold text-slate-800">{seg.etiqueta}</span>
                <span className="text-slate-600">
                  ({seg.cantidad} · {seg.porcentaje}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
