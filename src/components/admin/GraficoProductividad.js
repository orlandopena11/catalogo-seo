'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { ROL_ID_ADMIN } from '@/lib/adminConfig';

const COLORES_PIE = new Array('#006aff', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b');

function obtenerFechaHaceMeses(meses) {
  const d = new Date();
  d.setMonth(d.getMonth() - meses);
  return d.toISOString().slice(0, 10);
}

export default function GraficoProductividad({ usuarioActual, rolId, modoVista = 'ejecutivo' }) {
  const esAdmin = Number(rolId) === ROL_ID_ADMIN;

  const [fechaInicio, setFechaInicio] = useState(() => obtenerFechaHaceMeses(5));
  const [fechaFin, setFechaFin] = useState(() => new Date().toISOString().slice(0, 10));
  const [filtroUsuarioId, setFiltroUsuarioId] = useState('');
  const [filtroDistrito, setFiltroDistrito] = useState('');
  const [filtroTipoPrestamista, setFiltroTipoPrestamista] = useState('');
  const [filtroPrestamistaId, setFiltroPrestamistaId] = useState('');

  const [cargando, setCargando] = useState(true);
  const [datos, setDatos] = useState(null);

  const cargarMetricas = useCallback(async () => {
    if (!usuarioActual?.id || !rolId) return;
    setCargando(true);
    try {
      const { data, error } = await supabase.rpc('obtener_metricas_productividad', {
        p_usuario_id: usuarioActual.id,
        p_rol_id: Number(rolId),
        p_filtro_usuario_id: esAdmin && filtroUsuarioId ? filtroUsuarioId : null,
        p_fecha_inicio: fechaInicio || null,
        p_fecha_fin: fechaFin || null,
        p_distrito: filtroDistrito || null,
        p_tipo_prestamista: filtroTipoPrestamista || null,
        p_prestamista_id: filtroPrestamistaId || null,
      });
      if (error) throw error;
      setDatos(data || null);
    } catch (err) {
      alert('Error cargando métricas de productividad: ' + err.message);
    } finally {
      setCargando(false);
    }
  }, [
    usuarioActual,
    rolId,
    esAdmin,
    filtroUsuarioId,
    fechaInicio,
    fechaFin,
    filtroDistrito,
    filtroTipoPrestamista,
    filtroPrestamistaId,
  ]);

  useEffect(() => {
    cargarMetricas();
  }, [cargarMetricas]);

  const integrantes = datos?.integrantes || new Array();
  const filtrosDisp = datos?.filtros_disponibles || {};
  const distritosColab = filtrosDisp.distritos_colaboradores || new Array();
  const tiposPrestamista = filtrosDisp.tipos_prestamista || new Array();
  const listaPrestamistas = (filtrosDisp.prestamistas || new Array()).filter((p) =>
    filtroTipoPrestamista ? p.tipo_prestamista === filtroTipoPrestamista : true
  );

  const usuarioSeleccionado = integrantes.find((i) => i.usuario_id === filtroUsuarioId);
  const rolEfectivo = esAdmin
    ? usuarioSeleccionado
      ? Number(usuarioSeleccionado.rol_id)
      : modoVista === 'colaboradores'
      ? 12
      : null
    : Number(rolId);

  const kpis = datos?.kpis || {};
  const serieMensual = datos?.serie_mensual || new Array();
  const maxSerie = Math.max(1, ...serieMensual.map((s) => Number(s.asignados || 0)));

  const prestadorData = datos?.prestador_servicios || {};
  const desgloseServicios = prestadorData.desglose_por_servicio || new Array();
  const atendidoVsNo = prestadorData.atendido_vs_no_atendido || new Array();
  const totalAtencion = atendidoVsNo.reduce((acc, item) => acc + Number(item.cantidad || 0), 0);

  const colabData = datos?.colaboradores || {};
  const resumenColab = colabData.resumen || {};
  const pieColab = colabData.pie_propiedades || new Array();

  const comparativoPrestamistas = datos?.prestamistas?.comparativo || new Array();
  const csatLista = datos?.csat || new Array();
  const controlCuota = datos?.control_cuota_admin || new Array();

  // Construcción de gradiente conic-gradient para Gráfico Pie de Colaboradores
  let acumuladoPct = 0;
  const segmentosPie = pieColab
    .filter((c) => Number(c.porcentaje_propiedades || 0) > 0)
    .map((c, idx) => {
      const inicio = acumuladoPct;
      const fin = Math.min(100, acumuladoPct + Number(c.porcentaje_propiedades || 0));
      acumuladoPct = fin;
      const color = COLORES_PIE[idx % COLORES_PIE.length];
      return `${color} ${inicio}% ${fin}%`;
    });
  const fondoPie = segmentosPie.length > 0 ? `conic-gradient(${segmentosPie.join(', ')})` : 'conic-gradient(#e2e8f0 0% 100%)';

  return (
    <div className="flex flex-col gap-5">
      {/* BARRA DE FILTROS DINÁMICOS */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Fecha Desde</label>
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="h-9 border border-slate-300 rounded-lg px-2.5 text-xs bg-white"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Fecha Hasta</label>
          <input
            type="date"
            value={fechaFin}
            onChange={(e) => setFechaFin(e.target.value)}
            className="h-9 border border-slate-300 rounded-lg px-2.5 text-xs bg-white"
          />
        </div>

        {esAdmin && modoVista !== 'colaboradores' && (
          <div className="min-w-[220px]">
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Integrante / Rol</label>
            <select
              value={filtroUsuarioId}
              onChange={(e) => setFiltroUsuarioId(e.target.value)}
              className="w-full h-9 border border-slate-300 rounded-lg px-2.5 text-xs bg-white"
            >
              <option value="">Todos los integrantes (Consolidado)</option>
              {integrantes.map((u) => (
                <option key={u.usuario_id} value={u.usuario_id}>
                  {u.nombre_completo} ({u.nombre_rol})
                </option>
              ))}
            </select>
          </div>
        )}

        {(rolEfectivo === 12 || (esAdmin && !filtroUsuarioId)) && (
          <div className="min-w-[180px]">
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Distrito Colaborador</label>
            <select
              value={filtroDistrito}
              onChange={(e) => setFiltroDistrito(e.target.value)}
              className="w-full h-9 border border-slate-300 rounded-lg px-2.5 text-xs bg-white"
            >
              <option value="">Todos los distritos</option>
              {distritosColab.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>
        )}

        {(rolEfectivo === 9 || (esAdmin && !filtroUsuarioId && modoVista !== 'colaboradores')) && (
          <>
            <div className="min-w-[170px]">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Tipo Prestamista</label>
              <select
                value={filtroTipoPrestamista}
                onChange={(e) => {
                  setFiltroTipoPrestamista(e.target.value);
                  setFiltroPrestamistaId('');
                }}
                className="w-full h-9 border border-slate-300 rounded-lg px-2.5 text-xs bg-white"
              >
                <option value="">Todos los tipos</option>
                {tiposPrestamista.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-[190px]">
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Nombre Prestamista</label>
              <select
                value={filtroPrestamistaId}
                onChange={(e) => setFiltroPrestamistaId(e.target.value)}
                className="w-full h-9 border border-slate-300 rounded-lg px-2.5 text-xs bg-white"
              >
                <option value="">Todos los prestamistas</option>
                {listaPrestamistas.map((p) => (
                  <option key={p.prestamista_id} value={p.prestamista_id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            setFiltroUsuarioId('');
            setFiltroDistrito('');
            setFiltroTipoPrestamista('');
            setFiltroPrestamistaId('');
          }}
          className="h-9 px-3 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          Limpiar filtros
        </button>
      </div>

      {cargando ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          Calculando indicadores de productividad...
        </div>
      ) : (
        <>
          {/* TARJETAS KPI PRINCIPALES */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Asignados / Captados</p>
              <p className="text-2xl font-extrabold text-[#002e50] mt-1">{kpis.total_asignados ?? 0}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Atendidos / Completados</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1">{kpis.total_completados ?? 0}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">En Proceso / Pendientes</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1">{kpis.total_en_proceso ?? 0}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-[11px] font-bold text-slate-500 uppercase">Efectividad</p>
              <p className="text-2xl font-extrabold text-[#006aff] mt-1">{kpis.tasa_efectividad_pct ?? 0}%</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 col-span-2 lg:col-span-1">
              <p className="text-[11px] font-bold text-slate-500 uppercase">
                {rolEfectivo === 13 ? 'Tiempo Promedio' : 'Generado (S/)'}
              </p>
              <p className="text-2xl font-extrabold text-[#002e50] mt-1">
                {rolEfectivo === 13
                  ? `${kpis.tiempo_promedio_horas ?? 0} h`
                  : `S/ ${Number(kpis.monto_generado_pen || 0).toLocaleString('es-PE')}`}
              </p>
            </div>
          </div>

          {/* BLOQUE COLABORADORES (ROL 12 O VISTA COLABORADORES ADMIN) */}
          {(rolEfectivo === 12 || (esAdmin && !filtroUsuarioId)) && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#002e50]">
                    Productividad de Colaboradores por Distrito (Propiedades y Servicios Colocados)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Participación de propiedades captadas y conversión a servicios inmobiliarios/ventas en el rango seleccionado.
                  </p>
                </div>
                <div className="flex gap-3 text-xs font-bold">
                  <span className="bg-blue-50 text-[#006aff] px-3 py-1.5 rounded-lg">
                    Propiedades: {resumenColab.propiedades_registradas ?? 0}
                  </span>
                  <span className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg">
                    Servicios Colocados: {resumenColab.servicios_colocados ?? 0}
                  </span>
                  <span className="bg-amber-50 text-amber-800 px-3 py-1.5 rounded-lg">
                    Vendidas: {resumenColab.propiedades_vendidas ?? 0}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
                {/* GRÁFICO PIE */}
                <div className="flex flex-col items-center justify-center gap-3">
                  <div
                    className="w-44 h-44 rounded-full shadow-inner border-4 border-white"
                    style={{ background: fondoPie }}
                    title="Distribución porcentual de propiedades registradas por colaborador"
                  />
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    % Propiedades Registradas por Colaborador
                  </span>
                </div>

                {/* DETALLE POR COLABORADOR */}
                <div className="lg:col-span-2 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="py-2 px-3 font-bold">Colaborador</th>
                        <th className="py-2 px-3 font-bold">Distrito Asignado</th>
                        <th className="py-2 px-3 font-bold text-right">Propiedades</th>
                        <th className="py-2 px-3 font-bold text-right">% Part.</th>
                        <th className="py-2 px-3 font-bold text-right">Servicios Colocados</th>
                        <th className="py-2 px-3 font-bold text-right">Vendidas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pieColab.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-4 text-center text-slate-400">
                            Sin registros de colaboradores en este rango/distrito.
                          </td>
                        </tr>
                      ) : (
                        pieColab.map((c, idx) => (
                          <tr key={c.usuario_id} className="border-b border-slate-100">
                            <td className="py-2 px-3 font-semibold flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                                style={{ backgroundColor: COLORES_PIE[idx % COLORES_PIE.length] }}
                              />
                              {c.nombre}
                            </td>
                            <td className="py-2 px-3 text-slate-600">{c.distrito}</td>
                            <td className="py-2 px-3 text-right font-bold">{c.propiedades_registradas}</td>
                            <td className="py-2 px-3 text-right font-bold text-[#006aff]">{c.porcentaje_propiedades}%</td>
                            <td className="py-2 px-3 text-right font-bold text-emerald-700">{c.servicios_colocados}</td>
                            <td className="py-2 px-3 text-right font-bold text-amber-700">{c.propiedades_vendidas}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* BLOQUE PRESTADOR DE SERVICIOS (ROL 13 O CONSOLIDADO ADMIN) */}
          {(rolEfectivo === 13 || (esAdmin && !filtroUsuarioId && modoVista !== 'colaboradores')) && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col gap-4">
              <h3 className="text-base font-extrabold text-[#002e50] border-b border-slate-100 pb-2">
                Ejecución de Servicios Inmobiliarios (Atendidos vs. No Atendidos)
              </h3>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* GRÁFICO BARRAS ATENDIDO VS NO ATENDIDO */}
                <div className="flex flex-col justify-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <p className="text-xs font-extrabold text-slate-700 uppercase">Estado Global de Atención</p>
                  {atendidoVsNo.map((item, idx) => {
                    const pct = totalAtencion > 0 ? Math.round((Number(item.cantidad || 0) / totalAtencion) * 100) : 0;
                    const colorBar = idx === 0 ? 'bg-emerald-500' : idx === 1 ? 'bg-amber-500' : 'bg-red-500';
                    return (
                      <div key={item.estado} className="flex flex-col gap-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span>{item.estado}</span>
                          <span>
                            {item.cantidad} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className={`h-full ${colorBar}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* DESGLOSE POR TIPO DE SERVICIO */}
                <div className="lg:col-span-2 overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="py-2 px-3 font-bold">Tipo de Servicio</th>
                        <th className="py-2 px-3 font-bold text-right">Asignados</th>
                        <th className="py-2 px-3 font-bold text-right text-red-600">No Atendidos</th>
                        <th className="py-2 px-3 font-bold text-right text-amber-600">En Atención</th>
                        <th className="py-2 px-3 font-bold text-right text-emerald-700">Atendidos / Entregados</th>
                      </tr>
                    </thead>
                    <tbody>
                      {desgloseServicios.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-4 text-center text-slate-400">
                            Sin servicios asignados en el rango de fechas seleccionado.
                          </td>
                        </tr>
                      ) : (
                        desgloseServicios.map((s) => (
                          <tr key={s.tipo_servicio} className="border-b border-slate-100">
                            <td className="py-2 px-3 font-bold text-slate-800">{s.tipo_servicio}</td>
                            <td className="py-2 px-3 text-right font-bold">{s.total_asignados}</td>
                            <td className="py-2 px-3 text-right font-bold text-red-600">{s.no_atendidos}</td>
                            <td className="py-2 px-3 text-right font-bold text-amber-600">{s.en_atencion}</td>
                            <td className="py-2 px-3 text-right font-bold text-emerald-700">{s.atendidos_entregados}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* BLOQUE SOCIOS PRESTAMISTAS (ROL 9 O CONSOLIDADO ADMIN) */}
          {(rolEfectivo === 9 || (esAdmin && !filtroUsuarioId && modoVista !== 'colaboradores')) && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col gap-4">
              <h3 className="text-base font-extrabold text-[#002e50] border-b border-slate-100 pb-2">
                Oportunidades Derivadas a Socios Prestamistas (% Participación, Atendidas y No Atendidas)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="py-2 px-3 font-bold">Prestamista / Ejecutivo</th>
                      <th className="py-2 px-3 font-bold">Tipo Entidad</th>
                      <th className="py-2 px-3 font-bold text-right">Oportunidades</th>
                      <th className="py-2 px-3 font-bold text-right">% Asignadas</th>
                      <th className="py-2 px-3 font-bold text-right text-emerald-700">Atendidas</th>
                      <th className="py-2 px-3 font-bold text-right text-red-600">No Atendidas</th>
                      <th className="py-2 px-3 font-bold text-right text-[#006aff]">Desembolsadas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparativoPrestamistas.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-4 text-center text-slate-400">
                          No hay derivaciones hipotecarias con los filtros actuales.
                        </td>
                      </tr>
                    ) : (
                      comparativoPrestamistas.map((p) => (
                        <tr key={p.prestamista_id} className="border-b border-slate-100">
                          <td className="py-2 px-3 font-bold text-slate-800">{p.nombre}</td>
                          <td className="py-2 px-3 text-slate-600">{p.tipo_prestamista}</td>
                          <td className="py-2 px-3 text-right font-bold">{p.total_oportunidades}</td>
                          <td className="py-2 px-3 text-right font-bold text-[#006aff]">{p.porcentaje_asignadas}%</td>
                          <td className="py-2 px-3 text-right font-bold text-emerald-700">{p.atendidas}</td>
                          <td className="py-2 px-3 text-right font-bold text-red-600">{p.no_atendidas}</td>
                          <td className="py-2 px-3 text-right font-bold text-[#002e50]">{p.desembolsadas}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* EVOLUCIÓN MENSUAL Y CSAT */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <h3 className="text-sm font-extrabold text-[#002e50] mb-4">Evolución Mensual (Asignados vs. Completados)</h3>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 items-end min-h-[160px]">
                {serieMensual.map((m) => {
                  const hAsig = Math.round((Number(m.asignados || 0) / maxSerie) * 110);
                  const hComp = Math.round((Number(m.completados || 0) / maxSerie) * 110);
                  return (
                    <div key={m.periodo} className="flex flex-col items-center gap-1.5">
                      <div className="flex items-end gap-1 h-[120px]">
                        <div
                          className="w-4 bg-[#006aff] rounded-t"
                          style={{ height: `${Math.max(4, hAsig)}px` }}
                          title={`Asignados: ${m.asignados}`}
                        />
                        <div
                          className="w-4 bg-emerald-500 rounded-t"
                          style={{ height: `${Math.max(4, hComp)}px` }}
                          title={`Completados: ${m.completados}`}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-slate-600">{m.periodo}</span>
                      <span className="text-[10px] text-slate-500">
                        {m.asignados}/{m.completados}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <h3 className="text-sm font-extrabold text-[#002e50] mb-3">Satisfacción Cliente (CSAT)</h3>
              <div className="flex flex-col gap-2">
                {csatLista.length === 0 ? (
                  <p className="text-xs text-slate-400">Sin encuestas registradas en este rango.</p>
                ) : (
                  csatLista.map((c) => (
                    <div key={c.nivel} className="flex items-center justify-between text-xs border-b border-slate-100 pb-1.5">
                      <span className="font-semibold text-slate-700">{c.nivel}</span>
                      <span className="font-extrabold text-[#002e50] bg-slate-100 px-2.5 py-0.5 rounded-full">
                        {c.cantidad}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* CONTROL DE CUOTA MÍNIMA MENSUAL (SOLO ADMIN) */}
          {esAdmin && controlCuota.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-extrabold text-[#002e50]">
                  Control de Cuota Mínima Mensual por Integrante (Meta actual: {datos?.cuota_minima_mensual ?? 4} operaciones/mes)
                </h3>
                <span className="text-[11px] text-slate-500">
                  Editable en Módulo 7 → Parámetros Sistema (cuota_minima_mensual_operaciones)
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#002e50] text-white">
                      <th className="py-2.5 px-3 font-bold">Integrante</th>
                      <th className="py-2.5 px-3 font-bold">Rol</th>
                      <th className="py-2.5 px-3 font-bold text-right">Operaciones Mes Actual</th>
                      <th className="py-2.5 px-3 font-bold text-right">Cuota Mínima</th>
                      <th className="py-2.5 px-3 font-bold text-center">Estado Meta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {controlCuota.map((item) => (
                      <tr key={item.usuario_id} className="border-b border-slate-100">
                        <td className="py-2 px-3 font-bold">{item.nombre}</td>
                        <td className="py-2 px-3 text-slate-600">{item.nombre_rol}</td>
                        <td className="py-2 px-3 text-right font-extrabold">{item.operaciones_mes_actual}</td>
                        <td className="py-2 px-3 text-right">{item.cuota_minima}</td>
                        <td className="py-2 px-3 text-center">
                          {item.cumple_cuota ? (
                            <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full">
                              Cumple Meta
                            </span>
                          ) : (
                            <span className="bg-red-100 text-red-700 font-bold px-2.5 py-0.5 rounded-full">
                              Bajo Cuota
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
