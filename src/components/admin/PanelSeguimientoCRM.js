'use client';

import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import ModalBitacoraLead from '@/components/admin/ModalBitacoraLead';
import ModalAsignacionOportunidad from '@/components/admin/ModalAsignacionOportunidad';


function normalizarClave(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .trim();
}

function obtenerGradienteEtapa(etapa) {
  const clave = normalizarClave(etapa);
  if (clave.includes('nuevo')) return 'from-cyan-500 to-sky-400';
  if (clave.includes('proceso') || clave.includes('contact')) return 'from-amber-500 to-yellow-400';
  if (clave.includes('calific')) return 'from-emerald-500 to-teal-400';
  if (clave.includes('cerrad') || clave.includes('ganad')) return 'from-indigo-600 to-blue-500';
  if (clave.includes('perdid')) return 'from-red-600 to-rose-500';
  return 'from-slate-500 to-slate-400';
}

function evaluarUrgenciaLead(lead) {
  const claveEstado = normalizarClave(lead?.estado_lead);
  if (
    claveEstado.includes('cerrad') ||
    claveEstado.includes('ganad') ||
    claveEstado.includes('perdid')
  ) {
    return { nivel: 0, claseFila: 'bg-white hover:bg-slate-50', badge: null };
  }

  const ahoraMs = Date.now();
  const esNuevoSinContacto = claveEstado.includes('nuevo');
  const fechaRefIso = esNuevoSinContacto
    ? lead.created_at
    : lead.proxima_accion_fecha || null;

  if (!fechaRefIso) {
    return { nivel: 0, claseFila: 'bg-white hover:bg-slate-50', badge: null };
  }

  const diffHoras = (ahoraMs - new Date(fechaRefIso).getTime()) / (1000 * 60 * 60);

  if (diffHoras < 24) {
    return { nivel: 0, claseFila: 'bg-white hover:bg-slate-50', badge: null };
  }

  const dias = Math.floor(diffHoras / 24);
  const horasRestantes = Math.floor(diffHoras % 24);
  const textoTiempo = horasRestantes > 0 ? `${dias}d ${horasRestantes}h` : `${dias}d`;
  const motivoTexto = esNuevoSinContacto ? 'sin 1er contacto' : 'cita vencida';

  if (diffHoras >= 48) {
    return {
      nivel: 2,
      claseFila: 'bg-[#ffe4dc] hover:bg-[#ffd5c8]',
      badge: {
        texto: `${textoTiempo} ${motivoTexto} — Llamar hoy`,
        clase: 'bg-[#e03e1a] text-white',
      },
    };
  }

  return {
    nivel: 1,
    claseFila: 'bg-[#fef9c3] hover:bg-[#fef08a]',
    badge: {
      texto: `${textoTiempo} ${motivoTexto}`,
      clase: 'bg-amber-400 text-amber-950',
    },
  };
}

export default function PanelSeguimientoCRM() {
  const [lineasNegocio, setLineasNegocio] = useState([]);
  const [lineaActiva, setLineaActiva] = useState('');
  const [tiposServicio, setTiposServicio] = useState([]);
  const [filtroTipoServicio, setFiltroTipoServicio] = useState('');
  const [leads, setLeads] = useState([]);
  const [estados, setEstados] = useState([]);
  const [serviciosProf, setServiciosProf] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [opcionesSiNo, setOpcionesSiNo] = useState([]);
  const [responsables, setResponsables] = useState([]);
  const [leadBitacora, setLeadBitacora] = useState(null);
  const [leadAsignacion, setLeadAsignacion] = useState(null);
  const [modalNuevaOportunidad, setModalNuevaOportunidad] = useState(null);

  const [guardandoNueva, setGuardandoNueva] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [anchoTabla, setAnchoTabla] = useState(1250);

  const scrollSuperiorRef = useRef(null);
  const scrollTablaRef = useRef(null);
  const tablaRef = useRef(null);
  const bloqueandoScrollRef = useRef(false);

  const sincronizarScrollDesdeArriba = () => {
    if (bloqueandoScrollRef.current) return;
    bloqueandoScrollRef.current = true;
    if (scrollTablaRef.current && scrollSuperiorRef.current) {
      scrollTablaRef.current.scrollLeft = scrollSuperiorRef.current.scrollLeft;
    }
    requestAnimationFrame(() => {
      bloqueandoScrollRef.current = false;
    });
  };

  const sincronizarScrollDesdeTabla = () => {
    if (bloqueandoScrollRef.current) return;
    bloqueandoScrollRef.current = true;
    if (scrollSuperiorRef.current && scrollTablaRef.current) {
      scrollSuperiorRef.current.scrollLeft = scrollTablaRef.current.scrollLeft;
    }
    requestAnimationFrame(() => {
      bloqueandoScrollRef.current = false;
    });
  };

  useEffect(() => {
    if (tablaRef.current) {
      setAnchoTabla(tablaRef.current.scrollWidth);
    }
  }, [leads, lineaActiva, filtroTipoServicio, cargando]);

  useEffect(() => {
    cargarCatalogos();
  }, []);


  useEffect(() => {
    if (lineaActiva) {
      setFiltroTipoServicio('');
      cargarLeads();
    }
  }, [lineaActiva]);

  const cargarCatalogos = async () => {
    const [resLineas, resEstados, resServ, resPlanes, resSiNo, resTiposServ, resUsers] =
      await Promise.all([
        supabase.from('lov_linea_negocio').select('linea_negocio'),
        supabase.from('lov_estado_lead').select('estado_lead'),
        supabase.from('lov_servicios_profesionales').select('nombre'),
        supabase.from('lov_planes').select('plan_id, nombre_plan, precio_mensual'),
        supabase.from('lov_si_no').select('si_no'),
        supabase.from('lov_tipo_servicio').select('nombre').order('nombre', { ascending: true }),
        supabase
          .from('usuario_autenticado')
          .select('usuario_id, nombre, apellido, rol_id_fk, estado_cuenta')
          .eq('estado_cuenta', 'activo')
          .order('nombre', { ascending: true }),
      ]);

    if (resLineas.data && resLineas.data.length > 0) {
      const lista = resLineas.data.map((l) => l.linea_negocio);
      setLineasNegocio(lista);
      setLineaActiva(lista[0]);
    }
    if (resEstados.data) setEstados(resEstados.data.map((e) => e.estado_lead));
    if (resServ.data) setServiciosProf(resServ.data.map((s) => s.nombre));
    if (resPlanes.data) setPlanes(resPlanes.data);
    if (resSiNo.data) setOpcionesSiNo(resSiNo.data.map((item) => item.si_no));
    if (resTiposServ.data) setTiposServicio(resTiposServ.data.map((t) => t.nombre));
    if (resUsers.data) setResponsables(resUsers.data);
  };

  const esLineaPlanes = (linea) => normalizarClave(linea).includes('plan');
  const esLineaHipoteca = (linea) => normalizarClave(linea).includes('hipotec');
  const serviciosInmobiliariosLov = tiposServicio.filter(
    (t) => !normalizarClave(t).includes('hipotec')
  );
  const servicioHipotecaLov =
    tiposServicio.find((t) => normalizarClave(t).includes('hipotec')) || 'hipoteca';


  const formatearServicio = (valor) => String(valor || '').replace(/_/g, ' ');

  const cargarLeads = async () => {
    setCargando(true);
    const { data } = await supabase
      .from('crm_oportunidad_lead')
      .select('*')
      .eq('linea_negocio', lineaActiva)
      .order('created_at', { ascending: false });

    setLeads(data || []);
    setCargando(false);
  };

  const actualizarCampoLead = async (id, campo, valor) => {
    await supabase
      .from('crm_oportunidad_lead')
      .update({ [campo]: valor, updated_at: new Date().toISOString() })
      .eq('id', id);

    cargarLeads();
  };

  const cambiarLineaNegocioLead = async (lead, nuevaLinea) => {
    if (!nuevaLinea || nuevaLinea === lead.linea_negocio) return;

    const confirmado = window.confirm(
      `¿Deseas mover a ${lead.nombre_cliente} de "${lead.linea_negocio}" hacia "${nuevaLinea}"?\n\n` +
        `• Se conservará su motivo inicial (${formatearServicio(lead.tipo_servicio || 'Sin definir')}).\n` +
        `• Si el cliente desea contratar ambos servicios en paralelo, cancela aquí y usa el botón "+ Oportunidad".`
    );

    if (!confirmado) return;
    await actualizarCampoLead(lead.id, 'linea_negocio', nuevaLinea);
  };

  const abrirModalVentaCruzada = (leadOrigen = null) => {
    if (leadOrigen) {
      const confirmado = window.confirm(
        `¿Usted creará otra oportunidad de negocio para este mismo cliente (${leadOrigen.nombre_cliente})?`
      );
      if (!confirmado) return;
    }

    const otraLinea =
      lineasNegocio.find((l) => l !== (leadOrigen?.linea_negocio || lineaActiva)) ||
      lineaActiva;

    setModalNuevaOportunidad({
      origenId: leadOrigen?.id || null,
      origenLinea: leadOrigen?.linea_negocio || null,
      nombre_cliente: leadOrigen?.nombre_cliente || '',
      whatsapp: leadOrigen?.whatsapp || '',
      correo: leadOrigen?.correo || '',
      ubicacion_territorial_id: leadOrigen?.ubicacion_territorial_id || null,
      linea_negocio: otraLinea,
      tipo_servicio: esLineaHipoteca(otraLinea)
        ? servicioHipotecaLov
        : serviciosInmobiliariosLov[0] || '',
      plan_id: planes[0]?.plan_id || '',
      asesor_asignado_id: '',
      valor_estimado_usd: '',
      nota_inicial: leadOrigen
        ? `Venta cruzada desde ${leadOrigen.linea_negocio} (${formatearServicio(leadOrigen.tipo_servicio || 'consulta inicial')})`
        : '',
    });
  };

  const guardarNuevaOportunidad = async (e) => {
    e.preventDefault();
    if (!modalNuevaOportunidad) return;
    setGuardandoNueva(true);

    const estadoInicial = estados[0];
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const lineaElegida = modalNuevaOportunidad.linea_negocio;
    const esPlanes = esLineaPlanes(lineaElegida);
    const esHipoteca = esLineaHipoteca(lineaElegida);

    const tipoServicioFinal = esPlanes
      ? null
      : esHipoteca
        ? servicioHipotecaLov
        : modalNuevaOportunidad.tipo_servicio || null;

    const planIdFinal = esPlanes ? modalNuevaOportunidad.plan_id || null : null;

    const { data: creada, error } = await supabase
      .from('crm_oportunidad_lead')
      .insert([
        {
          linea_negocio: lineaElegida,
          tipo_servicio: tipoServicioFinal,
          plan_id: planIdFinal,
          asesor_asignado_id: modalNuevaOportunidad.asesor_asignado_id || null,
          nombre_cliente: modalNuevaOportunidad.nombre_cliente.trim(),
          whatsapp: modalNuevaOportunidad.whatsapp.trim(),
          correo: modalNuevaOportunidad.correo.trim(),
          ubicacion_territorial_id: modalNuevaOportunidad.ubicacion_territorial_id,
          estado_lead: estadoInicial,
          valor_estimado_usd: modalNuevaOportunidad.valor_estimado_usd
            ? Number(modalNuevaOportunidad.valor_estimado_usd)
            : null,
          proxima_accion_fecha: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          proxima_accion_nota:
            modalNuevaOportunidad.nota_inicial.trim() ||
            `Nueva oportunidad: ${esPlanes ? planIdFinal : formatearServicio(tipoServicioFinal)}`,
        },
      ])
      .select('id')
      .single();


    if (error) {
      setGuardandoNueva(false);
      alert(`No se pudo crear la oportunidad: ${error.message}`);
      return;
    }

    if (creada?.id && modalNuevaOportunidad.nota_inicial.trim()) {
      await supabase.from('crm_actividad_seguimiento').insert([
        {
          oportunidad_id: creada.id,
          tipo_actividad: 'Nota interna',
          estado_lead_registrado: estadoInicial,
          resumen_conversacion: modalNuevaOportunidad.nota_inicial.trim(),
          registrado_por: user?.id || null,
        },
      ]);
    }

    const lineaDestino = modalNuevaOportunidad.linea_negocio;
    setGuardandoNueva(false);
    setModalNuevaOportunidad(null);
    if (lineaDestino === lineaActiva) {
      cargarLeads();
    } else {
      setLineaActiva(lineaDestino);
    }
  };

  const leadsFiltrados = (
    filtroTipoServicio ? leads.filter((l) => l.tipo_servicio === filtroTipoServicio) : leads
  )
    .map((lead) => ({ ...lead, _alerta: evaluarUrgenciaLead(lead) }))
    .sort((a, b) => {
      if (b._alerta.nivel !== a._alerta.nivel) {
        return b._alerta.nivel - a._alerta.nivel;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  const totalCriticos = leadsFiltrados.filter((l) => l._alerta.nivel === 2).length;
  const totalAdvertencia = leadsFiltrados.filter((l) => l._alerta.nivel === 1).length;

  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Seguimiento Comercial (CRM)</h2>
          <p className="text-sm text-slate-500">
            Controla oportunidades y bitácora de Servicios Inmobiliarios, Planes de Anuncios e Hipoteca
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => abrirModalVentaCruzada(null)}
            className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
          >
            + Nuevo Lead
          </button>

          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {lineasNegocio.map((linea) => (
              <button
                key={linea}
                type="button"
                onClick={() => setLineaActiva(linea)}
                className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                  lineaActiva === linea
                    ? 'bg-[#006aff] text-white shadow'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {linea}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!cargando && estados.length > 0 && (
        <div className="rounded-xl bg-slate-900 p-5 text-white shadow-inner">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                Embudo de Conversión — {lineaActiva}
              </h3>
              <p className="text-xs text-slate-400">
                Total de oportunidades registradas en esta línea: {leads.length}
              </p>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              Valor Pipeline: US${' '}
              {leads
                .reduce((acc, item) => acc + Number(item.valor_estimado_usd || 0), 0)
                .toLocaleString('en-US')}
            </span>
          </div>

          <div className="space-y-3">
            {estados.map((etapa) => {
              const cantidad = leads.filter((l) => l.estado_lead === etapa).length;
              const maxCantidad = Math.max(
                ...estados.map((e) => leads.filter((l) => l.estado_lead === e).length),
                1
              );
              const porcentajeAncho =
                cantidad === 0 ? 4 : Math.max((cantidad / maxCantidad) * 100, 8);
              const porcentajeTotal =
                leads.length > 0 ? ((cantidad / leads.length) * 100).toFixed(1) : '0.0';
              const gradiente = obtenerGradienteEtapa(etapa);

              return (
                <div key={etapa} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <div className="col-span-4 truncate font-semibold capitalize text-slate-200 sm:col-span-3">
                    {etapa}
                  </div>
                  <div className="col-span-8 flex items-center gap-3 sm:col-span-9">
                    <div className="h-7 flex-1 overflow-hidden rounded-lg bg-slate-800 p-0.5">
                      <div
                        style={{ width: `${porcentajeAncho}%` }}
                        className={`h-full rounded-md bg-gradient-to-r ${gradiente} transition-all duration-500`}
                      />
                    </div>
                    <div className="w-24 text-right font-mono text-xs font-bold text-slate-200">
                      {cantidad} ({porcentajeTotal}%)
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

{cargando ? (
        <p className="text-sm text-slate-500">Cargando oportunidades...</p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label htmlFor="filtro-tipo-servicio" className="font-bold text-slate-700">
                Filtrar por Tipo de Servicio:
              </label>
              <select
                id="filtro-tipo-servicio"
                value={filtroTipoServicio}
                onChange={(e) => setFiltroTipoServicio(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold capitalize text-slate-800"
              >
                <option value="">Todos ({leads.length})</option>
                {tiposServicio.map((ts) => (
                  <option key={ts} value={ts}>
                    {formatearServicio(ts)}
                  </option>
                ))}
              </select>

              {totalCriticos > 0 && (
                <span className="rounded-full bg-[#e03e1a] px-3 py-1 text-[11px] font-extrabold text-white shadow-xs">
                  {totalCriticos} sin atención ≥ 2 días
                </span>
              )}
              {totalAdvertencia > 0 && (
                <span className="rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-amber-950 shadow-xs">
                  {totalAdvertencia} sin atención ≥ 1 día
                </span>
              )}
            </div>

            <span className="text-xs text-slate-500">
              Mostrando <strong>{leadsFiltrados.length}</strong> oportunidad(es)
            </span>
          </div>

          <div className="space-y-1">
            <div
              ref={scrollSuperiorRef}
              onScroll={sincronizarScrollDesdeArriba}
              className="overflow-x-auto rounded-t-lg border border-b-0 border-slate-200 bg-slate-100"
            >
              <div style={{ width: `${anchoTabla}px`, height: '1px' }} />
            </div>

            <div
              ref={scrollTablaRef}
              onScroll={sincronizarScrollDesdeTabla}
              className="overflow-x-auto rounded-b-lg border border-slate-200"
            >
              <table ref={tablaRef} className="min-w-full divide-y divide-slate-200 text-sm">

              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-600">Prospecto</th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-600">Tipo Servicio</th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-600">Etapa</th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-600">Oferta / Plan</th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-600">Promo 3M Gratis</th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-600">Valor Est. USD</th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-600">Próximo Contacto</th>
                  <th className="px-4 py-3 text-left text-xs font-bold uppercase text-slate-600">Seguimiento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">

              {leadsFiltrados.map((lead) => (
                  <tr key={lead.id} className={`transition-colors ${lead._alerta.claseFila}`}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{lead.nombre_cliente}</div>
                      <div className="text-xs text-slate-600">
                        {lead.whatsapp} · {lead.correo}
                      </div>
                      {lead._alerta.badge && (
                        <span
                          className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${lead._alerta.badge.clase}`}
                        >
                          {lead._alerta.badge.texto}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      {lead.tipo_servicio ? (
                        <span
                          title="Motivo inicial por el cual el cliente registró sus datos"
                          className="inline-block rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold capitalize text-blue-800"
                        >
                          {formatearServicio(lead.tipo_servicio)}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Sin definir</span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <select
                        value={lead.estado_lead}
                        onChange={(e) => actualizarCampoLead(lead.id, 'estado_lead', e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium"
                      >
                        {estados.map((est) => (
                          <option key={est} value={est}>
                            {est}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3">
                      {lineaActiva === lineasNegocio[0] ? (
                        <select
                          value={lead.servicio_profesional || ''}
                          onChange={(e) =>
                            actualizarCampoLead(lead.id, 'servicio_profesional', e.target.value)
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                        >
                          <option value="">-- Seleccionar --</option>
                          {serviciosProf.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <select
                          value={lead.plan_id || ''}
                          onChange={(e) => actualizarCampoLead(lead.id, 'plan_id', e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                        >
                          <option value="">-- Seleccionar --</option>
                          {planes.map((p) => (
                            <option key={p.plan_id} value={p.plan_id}>
                              {p.nombre_plan}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <select
                        value={lead.aplica_promo_3m_gratis}
                        onChange={(e) =>
                          actualizarCampoLead(lead.id, 'aplica_promo_3m_gratis', e.target.value)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        {opcionesSiNo.map((op) => (
                          <option key={op} value={op}>
                            {op}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      {lead.valor_estimado_usd
                        ? `$ ${Number(lead.valor_estimado_usd).toLocaleString('en-US')}`
                        : '-'}
                    </td>

                    <td className="px-4 py-3 text-xs text-slate-700">
                      {lead.proxima_accion_fecha
                        ? new Date(lead.proxima_accion_fecha).toLocaleString('es-PE', {
                            timeZone: 'America/Lima',
                          })
                        : 'Sin agendar'}
                      {lead.proxima_accion_nota && (
                        <div
                          className="max-w-[200px] truncate text-[11px] text-slate-500"
                          title={lead.proxima_accion_nota}
                        >
                          {lead.proxima_accion_nota}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                      <button
                          type="button"
                          onClick={() => setLeadBitacora(lead)}
                          className="rounded-lg bg-[#006aff] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
                        >
                          Bitácora
                        </button>
                        <button
                          type="button"
                          onClick={() => setLeadAsignacion(lead)}
                          title="Asignar a Banco/Caja (Hipoteca) o Prestador de Servicios y registrar Feedback"
                          className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-indigo-700"
                        >
                          Asignar
                        </button>
                        <button
                          type="button"
                          onClick={() => abrirModalVentaCruzada(lead)}

                          title="Registrar una oportunidad adicional para este mismo cliente (Venta Cruzada)"
                          className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
                        >
                          + Oportunidad
                        </button>
                        <select
                          aria-label="Mover línea de negocio"
                          value={lead.linea_negocio}
                          onChange={(e) => cambiarLineaNegocioLead(lead, e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                        >
                          {lineasNegocio.map((ln) => (
                            <option key={ln} value={ln}>
                              {ln}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}


{leadBitacora && (
        <ModalBitacoraLead
          lead={leadBitacora}
          onCerrar={() => setLeadBitacora(null)}
          onGuardado={cargarLeads}
        />
      )}

      {leadAsignacion && (
        <ModalAsignacionOportunidad
          lead={leadAsignacion}
          onCerrar={() => setLeadAsignacion(null)}
          onGuardado={cargarLeads}
        />
      )}


      {modalNuevaOportunidad && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-extrabold text-emerald-800">
                  {modalNuevaOportunidad.origenId
                    ? 'Venta Cruzada (Mismo Cliente)'
                    : 'Nuevo Prospecto CRM'}
                </span>
                <h3 className="mt-1 text-lg font-extrabold text-[#002e50]">
                  Registrar Nueva Oportunidad
                </h3>
                {modalNuevaOportunidad.origenId && (
                  <p className="text-xs text-slate-500">
                    Mantiene intacta la oportunidad original en{' '}
                    <strong>{modalNuevaOportunidad.origenLinea}</strong>.
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setModalNuevaOportunidad(null)}
                className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={guardarNuevaOportunidad} className="mt-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Línea de Negocio *</label>
                  <select
                    required
                    value={modalNuevaOportunidad.linea_negocio}
                    onChange={(e) => {
                      const nuevaLinea = e.target.value;
                      setModalNuevaOportunidad({
                        ...modalNuevaOportunidad,
                        linea_negocio: nuevaLinea,
                        tipo_servicio: esLineaHipoteca(nuevaLinea)
                          ? servicioHipotecaLov
                          : serviciosInmobiliariosLov[0] || '',
                      });
                    }}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-semibold"
                  >
                    {lineasNegocio.map((ln) => (
                      <option key={ln} value={ln}>
                        {ln}
                      </option>
                    ))}
                  </select>
                </div>

                {esLineaPlanes(modalNuevaOportunidad.linea_negocio) ? (
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Plan de Anuncio (`lov_planes`) *
                    </label>
                    <select
                      required
                      value={modalNuevaOportunidad.plan_id}
                      onChange={(e) =>
                        setModalNuevaOportunidad({
                          ...modalNuevaOportunidad,
                          plan_id: e.target.value,
                        })
                      }
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-semibold"
                    >
                      {planes.map((p) => (
                        <option key={p.plan_id} value={p.plan_id}>
                          {p.nombre_plan}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : esLineaHipoteca(modalNuevaOportunidad.linea_negocio) ? (
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Tipo de Servicio</label>
                    <input
                      type="text"
                      readOnly
                      value={formatearServicio(servicioHipotecaLov)}
                      className="h-10 w-full rounded-lg border border-blue-200 bg-blue-50 px-3 font-bold capitalize text-blue-900"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Tipo de Servicio *</label>
                    <select
                      required
                      value={modalNuevaOportunidad.tipo_servicio}
                      onChange={(e) =>
                        setModalNuevaOportunidad({
                          ...modalNuevaOportunidad,
                          tipo_servicio: e.target.value,
                        })
                      }
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-semibold capitalize"
                    >
                      {serviciosInmobiliariosLov.map((ts) => (
                        <option key={ts} value={ts}>
                          {formatearServicio(ts)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {esLineaHipoteca(modalNuevaOportunidad.linea_negocio) && (
                <div>
                  <label className="mb-1 block font-bold text-slate-700">
                    Socio Financiero / Asesor Asignado (Coordinación Comisión)
                  </label>
                  <select
                    value={modalNuevaOportunidad.asesor_asignado_id}
                    onChange={(e) =>
                      setModalNuevaOportunidad({
                        ...modalNuevaOportunidad,
                        asesor_asignado_id: e.target.value,
                      })
                    }
                    className="h-10 w-full rounded-lg border border-amber-300 bg-amber-50 px-3 font-semibold text-slate-800"
                  >
                    <option value="">-- Pendiente coordinar con Banco / Caja Metropolitana --</option>
                    {responsables.map((r) => (
                      <option key={r.usuario_id} value={r.usuario_id}>
                        {r.nombre} {r.apellido} (Rol #{r.rol_id_fk})
                      </option>
                    ))}
                  </select>
                </div>
              )}


              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Nombre Completo del Cliente *
                </label>
                <input
                  type="text"
                  required
                  value={modalNuevaOportunidad.nombre_cliente}
                  onChange={(e) =>
                    setModalNuevaOportunidad({
                      ...modalNuevaOportunidad,
                      nombre_cliente: e.target.value,
                    })
                  }
                  className="h-10 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={modalNuevaOportunidad.whatsapp}
                    onChange={(e) =>
                      setModalNuevaOportunidad({
                        ...modalNuevaOportunidad,
                        whatsapp: e.target.value,
                      })
                    }
                    className="h-10 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    value={modalNuevaOportunidad.correo}
                    onChange={(e) =>
                      setModalNuevaOportunidad({ ...modalNuevaOportunidad, correo: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-slate-300 px-3"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Valor Estimado Operación (USD)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Ej. 150000"
                  value={modalNuevaOportunidad.valor_estimado_usd}
                  onChange={(e) =>
                    setModalNuevaOportunidad({
                      ...modalNuevaOportunidad,
                      valor_estimado_usd: e.target.value,
                    })
                  }
                  className="h-10 w-full rounded-lg border border-slate-300 px-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Nota / Acuerdo Inicial *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Ej. Cliente consultó por valorización y también quiere publicar su departamento con plan destacado."
                  value={modalNuevaOportunidad.nota_inicial}
                  onChange={(e) =>
                    setModalNuevaOportunidad({
                      ...modalNuevaOportunidad,
                      nota_inicial: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 p-2.5"
                />
              </div>

              <button
                type="submit"
                disabled={guardandoNueva}
                className="w-full rounded-xl bg-emerald-600 py-3 font-extrabold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
              >
                {guardandoNueva ? 'Registrando oportunidad...' : 'Crear Nueva Oportunidad en CRM'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
