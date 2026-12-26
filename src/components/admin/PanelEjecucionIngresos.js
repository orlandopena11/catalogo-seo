'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { ROL_ID_ADMIN } from '@/lib/adminConfig';

function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function esHipotecaLinea(linea) {
  return normalizar(linea).includes('hipotec');
}

function evaluarSlaPlazo(estado, fechaCompromiso, fechaEntregaReal) {
  const est = normalizar(estado);
  if (est === 'entregado' || est === 'completado' || est === 'desembolsado') {
    return {
      texto: fechaEntregaReal
        ? `Entregado el ${new Date(fechaEntregaReal).toLocaleDateString('es-PE', { timeZone: 'America/Lima' })}`
        : 'Servicio Entregado / Completado',
      clase: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      nivel: 0,
    };
  }
  if (est === 'cancelado' || est === 'anulado' || est === 'rechazado') {
    return {
      texto: 'Cancelado / No procede',
      clase: 'bg-slate-200 text-slate-700 border-slate-300',
      nivel: 0,
    };
  }
  if (!fechaCompromiso) {
    return {
      texto: 'Sin fecha límite definida',
      clase: 'bg-slate-100 text-slate-600 border-slate-300',
      nivel: 1,
    };
  }

  const ahoraMs = Date.now();
  const limiteMs = new Date(fechaCompromiso).getTime();
  const diffHoras = (limiteMs - ahoraMs) / (1000 * 60 * 60);

  if (diffHoras < 0) {
    const horasAtraso = Math.abs(Math.round(diffHoras));
    const dias = Math.floor(horasAtraso / 24);
    const restoH = horasAtraso % 24;
    return {
      texto: `VENCIDO hace ${dias > 0 ? `${dias}d ${restoH}h` : `${Math.max(restoH, 1)}h`}`,
      clase: 'bg-red-600 text-white border-red-700',
      nivel: 3,
    };
  }

  if (diffHoras <= 24) {
    return {
      texto: `POR VENCER en ${Math.max(Math.round(diffHoras), 1)}h`,
      clase: 'bg-amber-400 text-amber-950 border-amber-500',
      nivel: 2,
    };
  }

  const diasRestantes = Math.ceil(diffHoras / 24);
  return {
    texto: `En plazo (${diasRestantes} día${diasRestantes === 1 ? '' : 's'} restante${diasRestantes === 1 ? '' : 's'})`,
    clase: 'bg-sky-100 text-sky-800 border-sky-300',
    nivel: 1,
  };
}
export default function PanelEjecucionIngresos({ usuarioActual, rolId }) {
    const esAdmin = Number(rolId) === ROL_ID_ADMIN;
  
    const [cargando, setCargando] = useState(true);
    const [tipoCambio, setTipoCambio] = useState(3.47);
    const [estadosEjecucion, setEstadosEjecucion] = useState([]);
    const [calificacionesCsat, setCalificacionesCsat] = useState([]);
  
    const [responsablesUsuarios, setResponsablesUsuarios] = useState([]);
    const [prestamistas, setPrestamistas] = useState([]);
    const [tarifarioServicios, setTarifarioServicios] = useState([]);
    const [oportunidades, setOportunidades] = useState([]);
  
    const [asigServicios, setAsigServicios] = useState([]);
    const [asigHipotecas, setAsigHipotecas] = useState([]);
  
    const [filtroResponsable, setFiltroResponsable] = useState('TODOS');
    const [filtroLinea, setFiltroLinea] = useState('TODAS');
    const [filtroEstado, setFiltroEstado] = useState('TODOS');
    const [ventasEditables, setVentasEditables] = useState({});
  
    const cargarDatos = useCallback(async () => {
        setCargando(true);
        try {
          const [
            resTc,
            resEstados,
            resCalif,
            resUsers,
            resPrest,
            resTarifas,
            resOps,
            resServ,
            resHip,
          ] = await Promise.all([
    
            supabase
              .from('configuracion_sistema')
              .select('valor')
              .eq('clave', 'tipo_cambio_usd')
              .maybeSingle(),
            supabase
              .from('lov_estado_ejecucion')
              .select('estado, orden')
              .order('orden', { ascending: true }),
            supabase
              .from('lov_calificacion_servicio_feedback')
              .select('calificacion, orden')
              .order('orden', { ascending: true }),
            supabase
              .from('usuario_autenticado')
              .select('usuario_id, nombre, apellido, correo, rol_id_fk')
              .in('rol_id_fk', [8, 13])
              .order('nombre', { ascending: true }),
              supabase
              .from('prestamista')
              .select('prestamista_id, nombre, tipo_prestamista')
              .order('nombre', { ascending: true }),
            supabase
              .from('lov_servicios_profesionales')
              .select('nombre, monto_servicio, porcentaje_comision, moneda, vigente'),
            supabase
              .from('crm_oportunidad_lead')
              .select('*')
              .order('created_at', { ascending: false }),
    
            supabase
              .from('asignacion_servicio_ejecucion')
              .select('*, usuario_autenticado(nombre, apellido, correo)')
              .order('fecha_asignacion', { ascending: false }),
            supabase
              .from('asignacion_prestamista_hipoteca')
              .select('*, prestamista(nombre, tipo_prestamista, correo)')
              .order('fecha_asignacion', { ascending: false }),
          ]);
    
          if (resTc.data?.valor) setTipoCambio(Number(resTc.data.valor));
          if (resEstados.data) setEstadosEjecucion(resEstados.data.map((r) => r.estado));
          if (resCalif.data) setCalificacionesCsat(resCalif.data.map((r) => r.calificacion));
          if (resUsers.data) setResponsablesUsuarios(resUsers.data);
          if (resPrest.data) setPrestamistas(resPrest.data);
          if (resTarifas.data) setTarifarioServicios(resTarifas.data);
          setOportunidades(resOps.data || []);
    
          setAsigServicios(resServ.data || []);
          setAsigHipotecas(resHip.data || []);
    
          if (!esAdmin && usuarioActual?.id && Number(rolId) === 13) {
            setFiltroResponsable(`USER:${usuarioActual.id}`);
          }
        } catch (err) {
          alert('Error cargando seguimiento de ejecución: ' + err.message);
        } finally {
          setCargando(false);
        }
      }, [esAdmin, usuarioActual, rolId]);
    
      useEffect(() => {
        cargarDatos();
      }, [cargarDatos]);
    
      const actualizarCampo = async (tipoTabla, id, campo, valor) => {
        const tabla =
          tipoTabla === 'HIPOTECA'
            ? 'asignacion_prestamista_hipoteca'
            : 'asignacion_servicio_ejecucion';
    
        const { error } = await supabase
          .from(tabla)
          .update({ [campo]: valor })
          .eq('id', id);
    
        if (error) {
          alert('No se pudo actualizar: ' + error.message);
          return;
        }
        await cargarDatos();
      };
      const tarjetasJerarquicas = useMemo(() => {
        const mapaServPorOp = {};
        asigServicios.forEach((s) => {
          if (!mapaServPorOp[s.oportunidad_id]) mapaServPorOp[s.oportunidad_id] = [];
          const montoBase = Number(s.monto_servicio || 0);
          mapaServPorOp[s.oportunidad_id].push({
            ...s,
            _tipo: 'SERVICIO',
            _responsableKey: `USER:${s.prestador_usuario_id}`,
            _responsableNombre: s.usuario_autenticado
              ? `${s.usuario_autenticado.nombre} ${s.usuario_autenticado.apellido || ''}`.trim()
              : s.prestador_usuario_id,
            _estadoActual: s.estado_ejecucion,
            _montoPen: s.moneda === 'USD' ? montoBase * tipoCambio : montoBase,
            _montoUsd:
              s.moneda === 'USD'
                ? montoBase
                : tipoCambio > 0
                  ? montoBase / tipoCambio
                  : 0,
          });
        });
    
        const mapaHipPorOp = {};
        asigHipotecas.forEach((h) => {
          if (!mapaHipPorOp[h.oportunidad_id]) mapaHipPorOp[h.oportunidad_id] = [];
          const comisionUsd = Number(h.monto_comision_usd || 0);
          mapaHipPorOp[h.oportunidad_id].push({
            ...h,
            _tipo: 'HIPOTECA',
            _responsableKey: `PREST:${h.prestamista_id}`,
            _responsableNombre: h.prestamista
              ? `${h.prestamista.nombre} (${h.prestamista.tipo_prestamista})`
              : h.prestamista_id,
            _estadoActual: h.estado_derivacion,
            _montoUsd: comisionUsd,
            _montoPen: comisionUsd * tipoCambio,
          });
        });
    
        return oportunidades
          .map((op) => ({
            ...op,
            asignaciones: [
              ...(mapaServPorOp[op.id] || []),
              ...(mapaHipPorOp[op.id] || []),
            ],
          }))
          .filter((op) => op.asignaciones.length > 0)
          .filter((op) => {
            if (filtroLinea === 'SERVICIOS') return !esHipotecaLinea(op.linea_negocio);
            if (filtroLinea === 'HIPOTECAS') return esHipotecaLinea(op.linea_negocio);
            return true;
          })
          .map((op) => ({
            ...op,
            asignaciones: op.asignaciones.filter((item) => {
              const pasaResp =
                filtroResponsable === 'TODOS' || item._responsableKey === filtroResponsable;
              const pasaEst =
                filtroEstado === 'TODOS' || item._estadoActual === filtroEstado;
              return pasaResp && pasaEst;
            }),
          }))
          .filter((op) => op.asignaciones.length > 0);
      }, [
        oportunidades,
        asigServicios,
        asigHipotecas,
        filtroLinea,
        filtroResponsable,
        filtroEstado,
        tipoCambio,
      ]);
    
      const resumenKpis = useMemo(() => {
        let totalItems = 0;
        let entregados = 0;
        let enProceso = 0;
        let vencidos = 0;
        let ingresosPen = 0;
        let ingresosUsd = 0;
    
        tarjetasJerarquicas.forEach((op) => {
          op.asignaciones.forEach((it) => {
            totalItems += 1;
            const est = normalizar(it._estadoActual);
            const esCompletado =
              est === 'entregado' || est === 'completado' || est === 'desembolsado';
    
            if (esCompletado) {
              entregados += 1;
            } else if (est !== 'cancelado' && est !== 'anulado' && est !== 'rechazado') {
              enProceso += 1;
            }
    
            const sla = evaluarSlaPlazo(
              it._estadoActual,
              it.fecha_compromiso_entrega || null,
              it.fecha_entrega_real || null
            );
            if (sla.nivel === 3) vencidos += 1;
    
            ingresosPen += it._montoPen;
            ingresosUsd += it._montoUsd;
          });
        });
    
        return { totalItems, entregados, enProceso, vencidos, ingresosPen, ingresosUsd };
      }, [tarjetasJerarquicas]);
      return (
        <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#002e50]">
                Control de Ejecución e Ingresos por Responsable
              </h2>
              <p className="text-sm text-slate-500">
                Seguimiento operativo y financiero de oportunidades asignadas (Servicios Inmobiliarios e Hipotecas)
              </p>
            </div>
    
            <button
              type="button"
              onClick={cargarDatos}
              className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
            >
              ↻ Actualizar Datos
            </button>
          </div>
    
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                Responsable / Prestador Asignado
              </label>
              <select
                value={filtroResponsable}
                disabled={!esAdmin && Number(rolId) === 13}
                onChange={(e) => setFiltroResponsable(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-extrabold text-[#002e50]"
              >
                <option value="TODOS">
                  Todos los Responsables ({asigServicios.length + asigHipotecas.length})
                </option>
                <optgroup label="Especialistas / Prestadores de Servicios">
                  {responsablesUsuarios.map((u) => (
                    <option key={u.usuario_id} value={`USER:${u.usuario_id}`}>
                      {u.nombre} {u.apellido || ''} ({u.correo})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Socios Financieros (Bancos / Cajas)">
                  {prestamistas.map((p) => (
                    <option key={p.prestamista_id} value={`PREST:${p.prestamista_id}`}>
                      {p.nombre} ({p.tipo_prestamista})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
    
            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                Línea de Negocio
              </label>
              <select
                value={filtroLinea}
                onChange={(e) => setFiltroLinea(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800"
              >
                <option value="TODAS">Todas (Servicios Inmobiliarios + Hipotecas)</option>
                <option value="SERVICIOS">Servicios Inmobiliarios</option>
                <option value="HIPOTECAS">Financiamiento e Hipotecas</option>
              </select>
            </div>
    
            <div>
              <label className="mb-1 block text-xs font-extrabold uppercase text-slate-700">
                Estado de Atención
              </label>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold capitalize text-slate-800"
              >
                <option value="TODOS">Todos los Estados</option>
                {estadosEjecucion.map((est) => (
                  <option key={est} value={est}>
                    {est.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>
    
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">Servicios Asignados</p>
              <p className="mt-1 text-2xl font-extrabold text-[#002e50]">{resumenKpis.totalItems}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">En Atención / Pend.</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-600">{resumenKpis.enProceso}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">Entregados / Cerrados</p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-600">{resumenKpis.entregados}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-bold uppercase text-slate-500">Fuera de Plazo (SLA)</p>
              <p className="mt-1 text-2xl font-extrabold text-red-600">{resumenKpis.vencidos}</p>
            </div>
            <div className="col-span-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 lg:col-span-1">
              <p className="text-[11px] font-bold uppercase text-emerald-800">Ingresos Generados</p>
              <p className="mt-1 text-lg font-extrabold text-emerald-950">
                S/ {resumenKpis.ingresosPen.toLocaleString('es-PE', { maximumFractionDigits: 2 })}
              </p>
              <p className="text-[11px] font-bold text-emerald-700">
                ≈ US$ {resumenKpis.ingresosUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })} (TC {tipoCambio})
              </p>
            </div>
          </div>
          {cargando ? (
        <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Cargando asignaciones de servicios e hipotecas...
        </div>
      ) : tarjetasJerarquicas.length === 0 ? (
        <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No hay oportunidades asignadas para los filtros seleccionados.
        </div>
      ) : (
        <div className="space-y-5">
          {tarjetasJerarquicas.map((op, idxOp) => (
            <div
              key={op.id}
              className="overflow-hidden rounded-2xl border-2 border-slate-200 bg-white shadow-xs"
            >
              <div className="border-b border-slate-200 bg-slate-50/90 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#002e50] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                      Oportunidad #{idxOp + 1}
                    </span>
                    <span className="rounded-md bg-blue-100 px-2.5 py-0.5 text-xs font-extrabold text-blue-900">
                      {op.linea_negocio}
                    </span>
                    {(op.servicio_profesional || op.tipo_servicio) && (
                      <span className="rounded-md border border-blue-200 bg-white px-2.5 py-0.5 text-xs font-bold capitalize text-blue-800">
                        {String(op.servicio_profesional || op.tipo_servicio).replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">
                    Creada:{' '}
                    {new Date(op.created_at).toLocaleDateString('es-PE', {
                      timeZone: 'America/Lima',
                    })}
                  </span>
                </div>

                <h3 className="mt-2 text-base font-extrabold text-slate-900 sm:text-lg">
                  {op.nombre_cliente}
                </h3>
                <p className="text-xs text-slate-600">
                  <strong>WhatsApp:</strong> {op.whatsapp || '—'} · <strong>Correo:</strong>{' '}
                  {op.correo || '—'}
                </p>
              </div>

              <div className="divide-y divide-slate-200">
                {op.asignaciones.map((item) => {
                  const esHip = item._tipo === 'HIPOTECA';
                  const sla = evaluarSlaPlazo(
                    item._estadoActual,
                    item.fecha_compromiso_entrega || null,
                    item.fecha_entrega_real || null
                  );

                  return (
                    <div key={item.id} className="space-y-4 p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
                        <div>
                          <span className="text-[11px] font-extrabold uppercase text-indigo-700">
                            {esHip ? 'Entidad Financiera Asignada' : 'Especialista / Prestador Asignado'}
                          </span>
                          <p className="text-sm font-extrabold text-slate-900">
                            {item._responsableNombre}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            <strong>Asignado el:</strong>{' '}
                            {new Date(item.fecha_asignacion).toLocaleString('es-PE', {
                              timeZone: 'America/Lima',
                            })}
                            {!esHip && (
                              <>
                                {' '}· <strong>Debe terminar el:</strong>{' '}
                                {item.fecha_compromiso_entrega
                                  ? new Date(item.fecha_compromiso_entrega).toLocaleString('es-PE', {
                                      timeZone: 'America/Lima',
                                    })
                                  : 'Sin plazo fijado'}
                              </>
                            )}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5">
                          <span
                            className={`rounded-full border px-3 py-1 text-xs font-extrabold ${sla.clase}`}
                          >
                            {sla.texto}
                          </span>
                          <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-900">
                            Ingreso:{' '}
                            {esHip
                              ? `US$ ${Number(item.monto_comision_usd || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                              : `${item.moneda || 'PEN'} ${Number(item.monto_servicio || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`}
                          </span>
                        </div>
                      </div>
                      {(() => {
                        if (esHip) return null;
                        const claveServ = normalizar(
                          op.servicio_profesional || item.tipo_servicio || op.tipo_servicio
                        );
                        const tarifa = tarifarioServicios.find((t) => {
                          const n = normalizar(t.nombre);
                          return n === claveServ || (claveServ && n.includes(claveServ)) || (n && claveServ.includes(n));
                        });
                        const pctCom = Number(tarifa?.porcentaje_comision || 0);
                        if (pctCom <= 0) return null;

                        return (
                          <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                            <div className="flex-1 min-w-[220px]">
                              <label className="mb-1 block text-[11px] font-extrabold uppercase text-emerald-950">
                                Valor en que se vendió la propiedad ({item.moneda || tarifa?.moneda || 'USD'}) — Comisión {(pctCom * 100).toFixed(2)}%
                              </label>

                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  placeholder="Ej. 180000"
                                  value={
                                    ventasEditables[item.id] !== undefined
                                      ? ventasEditables[item.id]
                                      : (item.valor_venta_propiedad ?? '')
                                  }
                                  onChange={(e) =>
                                    setVentasEditables((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  className="h-9 w-full rounded-lg border border-emerald-300 bg-white px-3 text-xs font-extrabold text-slate-900"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const raw =
                                      ventasEditables[item.id] !== undefined
                                        ? ventasEditables[item.id]
                                        : item.valor_venta_propiedad;
                                    const num = raw !== '' && raw !== null ? Number(raw) : null;
                                    await actualizarCampo(
                                      'SERVICIO',
                                      item.id,
                                      'valor_venta_propiedad',
                                      num
                                    );
                                  }}
                                  className="h-9 shrink-0 cursor-pointer rounded-lg bg-emerald-600 px-3 text-xs font-extrabold text-white hover:bg-emerald-700"
                                >
                                  Calcular {(pctCom * 100).toFixed(2)}%
                                </button>
                              </div>
                            </div>
                            <div className="text-right text-xs">
                              <span className="block text-[11px] font-bold text-emerald-800">
                                Comisión ({(pctCom * 100).toFixed(2)}%) Calculada:
                              </span>
                              <span className="text-sm font-extrabold text-emerald-950">
                                {item.moneda || tarifa?.moneda || 'USD'}{' '}
                                {Number(item.monto_servicio || 0).toLocaleString('en-US', {
                                  minimumFractionDigits: 2,
                                })}
                              </span>
                            </div>
                          </div>
                        );
                      })()}


                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <label className="mb-1 block text-[11px] font-extrabold uppercase text-slate-600">
                            1. Estado de Realización del Servicio
                          </label>

                          <select
                            value={item._estadoActual || ''}
                            onChange={(e) =>
                              actualizarCampo(
                                item._tipo,
                                item.id,
                                esHip ? 'estado_derivacion' : 'estado_ejecucion',
                                e.target.value
                              )
                            }
                            className="h-9 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-extrabold capitalize text-slate-900"
                          >
                            {estadosEjecucion.map((est) => (
                              <option key={est} value={est}>
                                {est.replace(/_/g, ' ')}
                              </option>
                            ))}
                          </select>
                          {(item.observaciones_ejecucion || item.resultado_detalle) && (
                            <p className="mt-1.5 text-xs text-slate-600">
                              <strong>Detalle:</strong>{' '}
                              {item.observaciones_ejecucion || item.resultado_detalle}
                            </p>
                          )}
                        </div>

                        <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3">
                          <label className="mb-1 block text-[11px] font-extrabold uppercase text-amber-900">
                            2. Nivel de Satisfacción del Cliente (CSAT)
                          </label>
                          <select
                            value={item.feedback_cliente || ''}
                            onChange={(e) =>
                              actualizarCampo(
                                item._tipo,
                                item.id,
                                'feedback_cliente',
                                e.target.value || null
                              )
                            }
                            className="h-9 w-full rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-extrabold text-amber-950"
                          >
                            <option value="">-- Pendiente encuesta de satisfacción --</option>
                            {calificacionesCsat.map((cal) => (
                              <option key={cal} value={cal}>
                                {cal}
                              </option>
                            ))}
                          </select>
                          {item.comentario_feedback && (
                            <p className="mt-1.5 text-xs italic text-slate-700">
                              "{item.comentario_feedback}"
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
              