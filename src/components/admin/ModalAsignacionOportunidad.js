'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import SelectorFechaHora from '@/components/ui/SelectorFechaHora';

function esLineaHipoteca(linea) {

  return String(linea || '').toLowerCase().includes('hipotec');
}

export default function ModalAsignacionOportunidad({ lead, onCerrar, onGuardado }) {
  const esHipoteca = esLineaHipoteca(lead?.linea_negocio);

  const [prestamistas, setPrestamistas] = useState([]);
  const [prestadores, setPrestadores] = useState([]);
  const [estadosEjecucion, setEstadosEjecucion] = useState([]);
  const [calificaciones, setCalificaciones] = useState([]);
  const [asignaciones, setAsignaciones] = useState([]);
  const [guardando, setGuardando] = useState(false);

  // Campos formulario Hipoteca -> Prestamista (Banco / Caja)
  const [prestamistaId, setPrestamistaId] = useState('');
  const [montoAprobado, setMontoAprobado] = useState(lead?.valor_estimado_usd || '');
  const [resultadoDetalle, setResultadoDetalle] = useState('');

  // Campos formulario Servicios Inmobiliarios -> Prestador / Admin
  const [prestadorUsuarioId, setPrestadorUsuarioId] = useState('');
  const [fechaCompromiso, setFechaCompromiso] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [tarifarioServicios, setTarifarioServicios] = useState([]);
  const [valorVentaPropiedad, setValorVentaPropiedad] = useState('');
  const [montoServicio, setMontoServicio] = useState('');
  const [monedaServicio, setMonedaServicio] = useState('PEN');

  const nombreServActual = String(lead?.servicio_profesional || lead?.tipo_servicio || '').toLowerCase().trim();
  const servicioTarifarioActivo = tarifarioServicios.find((t) => {
    const n = String(t.nombre || '').toLowerCase().trim();
    return n === nombreServActual || (nombreServActual && n.includes(nombreServActual)) || (n && nombreServActual.includes(n));
  });
  const pctComisionServicio = Number(servicioTarifarioActivo?.porcentaje_comision || 0);
  const esServicioPorcentaje = pctComisionServicio > 0;



  useEffect(() => {
    if (lead?.id) {
      cargarDatos();
    }
  }, [lead]);

  const cargarDatos = async () => {
    const [resEstados, resCalif] = await Promise.all([
      supabase.from('lov_estado_ejecucion').select('estado, orden').order('orden', { ascending: true }),
      supabase
        .from('lov_calificacion_servicio_feedback')
        .select('calificacion, orden')
        .order('orden', { ascending: true }),
    ]);

    if (resEstados.data) setEstadosEjecucion(resEstados.data.map((r) => r.estado));
    if (resCalif.data) setCalificaciones(resCalif.data.map((r) => r.calificacion));

    if (esHipoteca) {
      const [resPrest, resAsig] = await Promise.all([
        supabase
          .from('prestamista')
          .select('prestamista_id, nombre, tipo_prestamista, correo, telefono, porcentaje_comision, monto_fijo_comision_usd')
          .order('nombre', { ascending: true }),
        supabase
          .from('asignacion_prestamista_hipoteca')
          .select('*, prestamista(nombre, tipo_prestamista, correo)')
          .eq('oportunidad_id', lead.id)
          .order('fecha_asignacion', { ascending: false }),
      ]);

      const asignadosList = resAsig.data || [];
      setAsignaciones(asignadosList);

      if (resPrest.data) {
        setPrestamistas(resPrest.data);
        const idsYaAsignados = new Set(asignadosList.map((a) => a.prestamista_id));
        const disponible = resPrest.data.find((p) => !idsYaAsignados.has(p.prestamista_id));
        setPrestamistaId(disponible ? disponible.prestamista_id : '');
      }
    } else {
      const { data: rolesData } = await supabase
        .from('rol')
        .select('rol_id, nombres_rol')
        .in('nombres_rol', ['administrador', 'prestador de servicios']);

      const rolIds =
        rolesData && rolesData.length > 0
          ? rolesData.map((r) => r.rol_id)
          : new Array(8, 13);

      const queryUsuarios = supabase
        .from('usuario_autenticado')
        .select('usuario_id, nombre, apellido, correo, rol_id_fk')
        .eq('estado_cuenta', 'activo')
        .in('rol_id_fk', rolIds)
        .order('nombre', { ascending: true });

      const [resUsers, resAsigServ, resTarifas] = await Promise.all([
        queryUsuarios,
        supabase
          .from('asignacion_servicio_ejecucion')
          .select('*, usuario_autenticado(nombre, apellido, correo)')
          .eq('oportunidad_id', lead.id)
          .order('fecha_asignacion', { ascending: false }),
        supabase
          .from('lov_servicios_profesionales')
          .select('nombre, monto_servicio, porcentaje_comision, moneda, vigente')
          .ilike('vigente', 'si'),
      ]);

      if (resUsers.data) {
        setPrestadores(resUsers.data);
        if (resUsers.data.length > 0 && !prestadorUsuarioId) {
          setPrestadorUsuarioId(resUsers.data[0].usuario_id);
        }
      }
      if (resAsigServ.data) setAsignaciones(resAsigServ.data);

      if (resTarifas.data) {
        setTarifarioServicios(resTarifas.data);
        const servMatch = resTarifas.data.find((t) => {
          const n = String(t.nombre || '').toLowerCase();
          return (
            n === nombreServActual ||
            (nombreServActual.includes('corretaje') && n.includes('corretaje')) ||
            (nombreServActual.includes('valorizacion') && n.includes('valorizacion')) ||
            (nombreServActual.includes('legal') && n.includes('legal')) ||
            (nombreServActual.includes('marketing') && n.includes('marketing'))
          );
        });

        if (servMatch) {
          setMonedaServicio(servMatch.moneda || (esCorretajeVenta ? 'USD' : 'PEN'));
          if (Number(servMatch.porcentaje_comision || 0) > 0) {
            setMontoServicio('0');
          } else {
            setMontoServicio(String(servMatch.monto_servicio || 0));
          }
        }
      }
    }

  };

  const handleAsignar = async (e) => {
    e.preventDefault();
    setGuardando(true);

    if (esHipoteca) {
      if (!prestamistaId) {
        setGuardando(false);
        alert('Todos los representantes financieros registrados ya tienen asignada esta oportunidad.');
        return;
      }

      const yaAsignado = asignaciones.some((a) => a.prestamista_id === prestamistaId);
      if (yaAsignado) {
        setGuardando(false);
        alert('Esta oportunidad ya fue asignada a este representante financiero. Elige otro representante o entidad.');
        return;
      }

      const socio = prestamistas.find((p) => p.prestamista_id === prestamistaId);
      const { error } = await supabase.from('asignacion_prestamista_hipoteca').insert([
        {
          oportunidad_id: lead.id,
          prestamista_id: prestamistaId,
          monto_credito_aprobado_usd: montoAprobado ? Number(montoAprobado) : null,
          resultado_detalle: resultadoDetalle.trim() || null,
        },
      ]);

      if (error) {
        setGuardando(false);
        alert(`No se pudo asignar el prestamista: ${error.message}`);
        return;
      }


      if (socio?.correo) {
        let ultimaSimulacion = null;
        if (lead.correo) {
          const { data: simRows } = await supabase
            .from('simulacion_hipotecaria')
            .select(
              'tipo_propiedad, precio_propiedad, pago_inicial, porc_cuota_inicial, monto_prestamo, plazo_meses, ingreso_mensual, tasa_tea, ltv, pago_mensual_estimado'
            )
            .ilike('usuario_id_fk', lead.correo.trim())
            .order('fecha_creacion', { ascending: false })
            .limit(1);

          if (simRows && simRows.length > 0) {
            ultimaSimulacion = simRows[0];
          }
        }


        await supabase.functions.invoke('enviar-correo-solicitud', {
          body: {
            record: {
              id: lead.id,
              tipo_servicio: 'asignacion_prestamista',
              nombre_completo: socio.nombre,
              correo_electronico: socio.correo,
              resultado_calculo: {
                cliente_nombre: lead.nombre_cliente,
                cliente_whatsapp: lead.whatsapp,
                cliente_correo: lead.correo,
                monto_estimado_usd: montoAprobado || lead.valor_estimado_usd || 0,
                detalle: resultadoDetalle.trim() || lead.proxima_accion_nota || '',
                simulacion: ultimaSimulacion,
              },
            },
          },
        });
      }


      setResultadoDetalle('');
    } else {
      const ejecutor = prestadores.find((u) => u.usuario_id === prestadorUsuarioId);
      const ventaNum = esServicioPorcentaje && valorVentaPropiedad ? Number(valorVentaPropiedad) : null;
      const montoNum = esServicioPorcentaje
        ? ventaNum && ventaNum > 0
          ? Number((ventaNum * pctComisionServicio).toFixed(2))
          : 0
        : montoServicio
          ? Number(montoServicio)
          : 0;

      const { error } = await supabase.from('asignacion_servicio_ejecucion').insert([
        {
          oportunidad_id: lead.id,
          prestador_usuario_id: prestadorUsuarioId,
          tipo_servicio: lead.tipo_servicio || null,
          valor_venta_propiedad: ventaNum,
          monto_servicio: montoNum,
          moneda: monedaServicio || servicioTarifarioActivo?.moneda || 'PEN',

          fecha_compromiso_entrega: fechaCompromiso
            ? new Date(fechaCompromiso).toISOString()
            : null,
          observaciones_ejecucion: observaciones.trim() || null,
        },
      ]);


      if (error) {
        setGuardando(false);
        alert(`No se pudo asignar el servicio: ${error.message}`);
        return;
      }

      if (ejecutor?.correo) {
        await supabase.functions.invoke('enviar-correo-solicitud', {
          body: {
            record: {
              id: lead.id,
              tipo_servicio: 'asignacion_servicio',
              nombre_completo: `${ejecutor.nombre} ${ejecutor.apellido || ''}`.trim(),
              correo_electronico: ejecutor.correo,
              resultado_calculo: {
                servicio_nombre: String(lead.tipo_servicio || 'Servicio Inmobiliario').replace(/_/g, ' '),
                cliente_nombre: lead.nombre_cliente,
                cliente_whatsapp: lead.whatsapp,
                cliente_correo: lead.correo,
                fecha_compromiso: fechaCompromiso
                  ? new Date(fechaCompromiso).toLocaleString('es-PE', { timeZone: 'America/Lima' })
                  : 'Por coordinar',
                detalle: observaciones.trim() || lead.proxima_accion_nota || '',
              },
            },
          },
        });
      }

      setObservaciones('');
    }

    await supabase
      .from('crm_oportunidad_lead')
      .update({
        asesor_asignado_id: esHipoteca ? lead.asesor_asignado_id : prestadorUsuarioId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', lead.id);

    setGuardando(false);
    await cargarDatos();
    if (onGuardado) onGuardado();
  };

  const actualizarAsignacion = async (id, campo, valor) => {
    const tabla = esHipoteca
      ? 'asignacion_prestamista_hipoteca'
      : 'asignacion_servicio_ejecucion';

    await supabase.from(tabla).update({ [campo]: valor }).eq('id', id);
    await cargarDatos();
    if (onGuardado) onGuardado();
  };

  if (!lead) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <span className="inline-block rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-extrabold text-indigo-800">
              {esHipoteca
                ? 'Derivación a Socio Financiero (Banco / Caja)'
                : 'Asignación de Ejecución de Servicio'}
            </span>
            <h3 className="mt-1 text-lg font-extrabold text-[#002e50]">
              {lead.nombre_cliente}
            </h3>
            <p className="text-xs text-slate-500">
              {lead.whatsapp} · {lead.correo}
              {lead.tipo_servicio && ` · Servicio: ${String(lead.tipo_servicio).replace(/_/g, ' ')}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
          >
            ✕ Cerrar
          </button>
        </div>

        <form onSubmit={handleAsignar} className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
          {esHipoteca ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Socio Prestamista (Banco / Caja) *
                  </label>
                  <select
                    required
                    value={prestamistaId}
                    onChange={(e) => setPrestamistaId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-semibold"
                  >
                    {prestamistas.length === 0 && (
                      <option value="">-- Registra primero un prestamista en Admin --</option>
                    )}
                    {prestamistas.every((p) =>
                      asignaciones.some((a) => a.prestamista_id === p.prestamista_id)
                    ) &&
                      prestamistas.length > 0 && (
                        <option value="">
                          -- Todos los representantes disponibles ya fueron asignados --
                        </option>
                      )}
                    {prestamistas.map((p) => {
                      const yaAsignado = asignaciones.some(
                        (a) => a.prestamista_id === p.prestamista_id
                      );
                      return (
                        <option
                          key={p.prestamista_id}
                          value={p.prestamista_id}
                          disabled={yaAsignado}
                        >
                          {p.nombre} ({p.tipo_prestamista}) — Com:{' '}
                          {Number(p.porcentaje_comision) > 0
                            ? `${(Number(p.porcentaje_comision) * 100).toFixed(2)}%`
                            : `US$ ${Number(p.monto_fijo_comision_usd || 0)}`}
                          {yaAsignado ? ' [YA ASIGNADO]' : ''}
                        </option>
                      );
                    })}
                  </select>

                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Monto Crédito Estimado / Aprobado (USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={montoAprobado}
                    onChange={(e) => setMontoAprobado(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Detalle de Coordinación con el Ejecutivo del Banco / Caja
                </label>
                <input
                  type="text"
                  placeholder="Ej. Derivado con ejecutivo hipotecario para precalificación y asegurar comisión."
                  value={resultadoDetalle}
                  onChange={(e) => setResultadoDetalle(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3"
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Prestador de Servicios / Responsable *
                  </label>
                  <select
                    required
                    value={prestadorUsuarioId}
                    onChange={(e) => setPrestadorUsuarioId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-semibold"
                  >
                    {prestadores.map((u) => (
                      <option key={u.usuario_id} value={u.usuario_id}>
                        {u.nombre} {u.apellido || ''} ({u.correo})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Fecha Compromiso de Entrega
                  </label>
                  <SelectorFechaHora
                    tipo="datetime-local"
                    value={fechaCompromiso}
                    onChange={(nuevoValor) => setFechaCompromiso(nuevoValor)}
                  />
                </div>

              </div>

              {esServicioPorcentaje ? (
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-emerald-950">
                      Valor en que se vendió la propiedad ({monedaServicio})
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="Completar al cerrar venta"
                      value={valorVentaPropiedad}
                      onChange={(e) => setValorVentaPropiedad(e.target.value)}
                      className="h-10 w-full rounded-lg border border-emerald-300 bg-white px-3 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-emerald-950">
                      Comisión ({(pctComisionServicio * 100).toFixed(2)}% desde Tarifario)
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={`${monedaServicio} ${(
                        (Number(valorVentaPropiedad) || 0) * pctComisionServicio
                      ).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                      className="h-10 w-full rounded-lg border border-emerald-200 bg-emerald-100/70 px-3 font-extrabold text-emerald-900"
                    />
                  </div>
                </div>

              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Monto del Servicio (Tarifario)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={montoServicio}
                      onChange={(e) => setMontoServicio(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Moneda</label>
                    <select
                      value={monedaServicio}
                      onChange={(e) => setMonedaServicio(e.target.value)}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-bold"
                    >
                      <option value="PEN">PEN (Soles)</option>
                      <option value="USD">USD (Dólares)</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Instrucciones / Alcance del Servicio
                </label>
                <input
                  type="text"
                  placeholder="Ej. Realizar informe de valorización comercial y coordinar visita técnica."
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={guardando || (esHipoteca && !prestamistaId)}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-extrabold text-white shadow hover:bg-indigo-700 disabled:opacity-50"
          >
            {guardando
              ? 'Asignando y enviando correo...'
              : 'Guardar Asignación y Notificar por Correo'}
          </button>

        </form>

        <div className="mt-6 border-t border-slate-200 pt-4">
          <h4 className="mb-3 text-xs font-extrabold uppercase text-slate-600">
            Asignaciones Registradas y Feedback del Cliente ({asignaciones.length})
          </h4>

          {asignaciones.length === 0 ? (
            <p className="text-xs text-slate-400">
              Aún no se ha asignado esta oportunidad.
            </p>
          ) : (
            <div className="space-y-3">
              {asignaciones.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-extrabold text-slate-900">
                      {esHipoteca
                        ? `${item.prestamista?.nombre || item.prestamista_id} (${item.prestamista?.tipo_prestamista || ''})`
                        : `${item.usuario_autenticado?.nombre || ''} ${item.usuario_autenticado?.apellido || ''}`}
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Asignado:{' '}
                      {new Date(item.fecha_asignacion).toLocaleString('es-PE', {
                        timeZone: 'America/Lima',
                      })}
                    </span>
                  </div>

                  {esHipoteca && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
                      <span>
                        Comisión calc.:{' '}
                        <strong className="text-emerald-700">
                          US$ {Number(item.monto_comision_usd || 0).toLocaleString('en-US')}
                        </strong>
                      </span>
                      <label className="inline-flex items-center gap-1 font-semibold">
                        <input
                          type="checkbox"
                          checked={Boolean(item.comision_cobrada)}
                          onChange={(e) =>
                            actualizarAsignacion(item.id, 'comision_cobrada', e.target.checked)
                          }
                        />
                        Comisión cobrada
                      </label>
                    </div>
                  )}

                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Estado de Atención
                      </label>
                      <select
                        value={esHipoteca ? item.estado_derivacion : item.estado_ejecucion}
                        onChange={(e) =>
                          actualizarAsignacion(
                            item.id,
                            esHipoteca ? 'estado_derivacion' : 'estado_ejecucion',
                            e.target.value
                          )
                        }
                        className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold capitalize"
                      >
                        {estadosEjecucion.map((est) => (
                          <option key={est} value={est}>
                            {est.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Feedback del Cliente (CSAT)
                      </label>
                      <select
                        value={item.feedback_cliente || ''}
                        onChange={(e) =>
                          actualizarAsignacion(
                            item.id,
                            'feedback_cliente',
                            e.target.value || null
                          )
                        }
                        className="h-8 w-full rounded-lg border border-amber-300 bg-amber-50 px-2 text-xs font-bold text-amber-950"
                      >
                        <option value="">-- Pendiente encuesta cliente --</option>
                        {calificaciones.map((cal) => (
                          <option key={cal} value={cal}>
                            {cal}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
