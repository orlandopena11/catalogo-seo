'use client';

import { useEffect, useMemo, useState } from 'react';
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

function obtenerBadgeEtapa(etapa) {
  const clave = normalizarClave(etapa);
  if (clave.includes('nuevo')) return 'bg-sky-100 text-sky-800 border-sky-300';
  if (clave.includes('proceso') || clave.includes('contact')) return 'bg-amber-100 text-amber-900 border-amber-300';
  if (clave.includes('calific')) return 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (clave.includes('cerrad') || clave.includes('ganad')) return 'bg-indigo-100 text-indigo-800 border-indigo-300';
  if (clave.includes('perdid')) return 'bg-rose-100 text-rose-800 border-rose-300';
  return 'bg-slate-100 text-slate-800 border-slate-300';
}
function evaluarUrgenciaLead(lead) {
  const claveEstado = normalizarClave(lead?.estado_lead);
  if (
    claveEstado.includes('cerrad') ||
    claveEstado.includes('ganad') ||
    claveEstado.includes('perdid')
  ) {
    return {
      nivel: 0,
      claseBorde: 'border-slate-200 bg-white',
      badge: {
        texto: 'Operación Finalizada',
        clase: 'bg-slate-100 text-slate-600 border border-slate-300',
      },
    };
  }

  const ahoraMs = Date.now();
  const esNuevoSinContacto = claveEstado.includes('nuevo');
  const fechaRefIso = esNuevoSinContacto
    ? lead.created_at
    : lead.proxima_accion_fecha || null;

  if (!fechaRefIso) {
    return {
      nivel: 0,
      claseBorde: 'border-slate-200 bg-white',
      badge: {
        texto: 'Sin recordatorio programado',
        clase: 'bg-slate-100 text-slate-700 border border-slate-300',
      },
    };
  }

  const diffHoras = (ahoraMs - new Date(fechaRefIso).getTime()) / (1000 * 60 * 60);

  if (diffHoras < 0) {
    const horasRestantes = Math.abs(Math.round(diffHoras));
    if (horasRestantes <= 24) {
      return {
        nivel: 1,
        claseBorde: 'border-amber-300 bg-amber-50/30',
        badge: {
          texto: `PARA HOY (en ${horasRestantes}h) — Seguimiento Activo`,
          clase: 'bg-amber-100 text-amber-900 border border-amber-300',
        },
      };
    }
    return {
      nivel: 0,
      claseBorde: 'border-slate-200 bg-white',
      badge: {
        texto: 'Recordatorio Programado',
        clase: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
      },
    };
  }

  const dias = Math.floor(diffHoras / 24);
  const horas = Math.floor(diffHoras % 24);
  const textoTiempo = dias > 0 ? `${dias}d ${horas}h` : `${Math.max(horas, 1)}h`;
  const motivoTexto = esNuevoSinContacto ? 'sin 1er contacto' : 'cita vencida';

  if (diffHoras >= 48) {
    return {
      nivel: 2,
      claseBorde: 'border-red-300 bg-red-50/30',
      badge: {
        texto: `ATRASADO ${textoTiempo} (${motivoTexto}) — Contestar Urgente`,
        clase: 'bg-[#e03e1a] text-white',
      },
    };
  }

  return {
    nivel: 1,
    claseBorde: 'border-amber-300 bg-amber-50/40',
    badge: {
      texto: `VENCIDO ${textoTiempo} (${motivoTexto})`,
      clase: 'bg-amber-400 text-amber-950',
    },
  };
}

function limpiarTelefonoWa(tel) {
  const soloDigitos = String(tel || '').replace(/\D/g, '');
  return soloDigitos.startsWith('51') ? soloDigitos : `51${soloDigitos}`;
}

function normalizarClaveCliente(lead) {
  const telLimpio = String(lead?.whatsapp || '').replace(/\D/g, '').slice(-9);
  if (telLimpio.length >= 7) return `TEL:${telLimpio}`;
  const mailLimpio = String(lead?.correo || '').toLowerCase().trim();
  if (mailLimpio) return `MAIL:${mailLimpio}`;
  return `ID:${lead?.id}`;
}

export default function PanelSeguimientoCRM() {

  const [lineasNegocio, setLineasNegocio] = useState([]);
  const [lineaFiltro, setLineaFiltro] = useState('TODAS');
  const [tiposServicio, setTiposServicio] = useState([]);
  const [filtroTipoServicio, setFiltroTipoServicio] = useState('');
  const [soloUrgentes, setSoloUrgentes] = useState(false);

  const [leads, setLeads] = useState([]);
  const [actividadesPorOportunidad, setActividadesPorOportunidad] = useState({});
  const [estados, setEstados] = useState([]);
  const [serviciosProf, setServiciosProf] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [opcionesSiNo, setOpcionesSiNo] = useState([]);
  const [responsables, setResponsables] = useState([]);

  const [leadBitacora, setLeadBitacora] = useState(null);
  const [leadAsignacion, setLeadAsignacion] = useState(null);
  const [modalNuevaOportunidad, setModalNuevaOportunidad] = useState(null);
  const [modalFusionar, setModalFusionar] = useState(null);
  const [destinoFusionId, setDestinoFusionId] = useState('');
  const [fusionando, setFusionando] = useState(false);
  const [guardandoNueva, setGuardandoNueva] = useState(false);
  const [cargando, setCargando] = useState(true);


  useEffect(() => {
    cargarTodoCRM();
  }, []);

  const cargarTodoCRM = async () => {
    setCargando(true);
    const [
      resLineas,
      resEstados,
      resServ,
      resPlanes,
      resSiNo,
      resTiposServ,
      resUsers,
      resLeads,
      resActividades,
    ] = await Promise.all([
      supabase.from('lov_linea_negocio').select('linea_negocio'),
      supabase.from('lov_estado_lead').select('estado_lead'),
      supabase.from('lov_servicios_profesionales').select('nombre'),
      supabase
        .from('lov_planes')
        .select('plan_id, nombre_plan, precio_mensual')
        .ilike('vigente', 'si')
        .order('precio_mensual', { ascending: true }),
      supabase.from('lov_si_no').select('si_no'),
      supabase.from('lov_tipo_servicio').select('nombre').order('nombre', { ascending: true }),
      supabase
        .from('usuario_autenticado')
        .select('usuario_id, nombre, apellido, rol_id_fk, estado_cuenta')
        .eq('estado_cuenta', 'activo')
        .order('nombre', { ascending: true }),
        supabase
        .from('crm_oportunidad_lead')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('crm_actividad_seguimiento')
        .select('*')
        .order('created_at', { ascending: true }),
    ]);


    if (resLineas.data && resLineas.data.length > 0) {
      setLineasNegocio(resLineas.data.map((l) => l.linea_negocio));
    }
    if (resEstados.data) setEstados(resEstados.data.map((e) => e.estado_lead));
    if (resServ.data) setServiciosProf(resServ.data.map((s) => s.nombre));
    if (resPlanes.data) setPlanes(resPlanes.data);
    if (resSiNo.data) setOpcionesSiNo(resSiNo.data.map((item) => item.si_no));
    if (resTiposServ.data) setTiposServicio(resTiposServ.data.map((t) => t.nombre));
    if (resUsers.data) setResponsables(resUsers.data);

    setLeads(resLeads.data || []);

    const mapaActividades = {};
    (resActividades.data || []).forEach((act) => {
      if (!mapaActividades[act.oportunidad_id]) {
        mapaActividades[act.oportunidad_id] = [];
      }
      mapaActividades[act.oportunidad_id].push(act);
    });
    setActividadesPorOportunidad(mapaActividades);
    setCargando(false);
  };
  const esLineaPlanes = (linea) => normalizarClave(linea).includes('plan');
  const esLineaHipoteca = (linea) => normalizarClave(linea).includes('hipotec');
  const serviciosInmobiliariosLov = tiposServicio.filter(
    (t) => !normalizarClave(t).includes('hipotec')
  );
  const servicioHipotecaLov =
    tiposServicio.find((t) => normalizarClave(t).includes('hipotec')) || 'hipoteca';

  const formatearServicio = (valor) => String(valor || '').replace(/_/g, ' ');

  const actualizarCampoLead = async (id, campo, valor) => {
    await supabase
      .from('crm_oportunidad_lead')
      .update({ [campo]: valor, updated_at: new Date().toISOString() })
      .eq('id', id);

    cargarTodoCRM();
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

  const abrirModalOportunidad = (leadOrigen = null) => {
    if (leadOrigen) {
      const confirmado = window.confirm(
        `¿Usted creará otra oportunidad de negocio para este mismo cliente (${leadOrigen.nombre_cliente})?`
      );
      if (!confirmado) return;
    }

    const lineaInicial = leadOrigen
      ? lineasNegocio.find((l) => l !== leadOrigen.linea_negocio) || lineasNegocio[0] || ''
      : lineaFiltro !== 'TODAS'
        ? lineaFiltro
        : lineasNegocio[0] || '';

    setModalNuevaOportunidad({
      origenId: leadOrigen?.id || null,
      origenLinea: leadOrigen?.linea_negocio || null,
      nombre_cliente: leadOrigen?.nombre_cliente || '',
      whatsapp: leadOrigen?.whatsapp || '',
      correo: leadOrigen?.correo || '',
      ubicacion_territorial_id: leadOrigen?.ubicacion_territorial_id || null,
      linea_negocio: lineaInicial,
      tipo_servicio: esLineaHipoteca(lineaInicial)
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

    // Verificar si el cliente ya tiene una oportunidad abierta (por WhatsApp o correo)
    const telNuevo = String(modalNuevaOportunidad.whatsapp || '').replace(/\D/g, '').slice(-9);
    const correoNuevo = String(modalNuevaOportunidad.correo || '').toLowerCase().trim();

    const oportunidadAbiertaExistente = leads.find((l) => {
      const claveEst = normalizarClave(l.estado_lead);
      const estaCerrada =
        claveEst.includes('cerrad') || claveEst.includes('ganad') || claveEst.includes('perdid');
      if (estaCerrada) return false;

      const telExist = String(l.whatsapp || '').replace(/\D/g, '').slice(-9);
      const correoExist = String(l.correo || '').toLowerCase().trim();

      const coincideTel = telNuevo.length >= 7 && telExist === telNuevo;
      const coincideCorreo = correoNuevo !== '' && correoExist === correoNuevo;
      return coincideTel || coincideCorreo;
    });

    if (oportunidadAbiertaExistente) {
      const detalleServicio = esPlanes
        ? `Plan ${planIdFinal}`
        : formatearServicio(tipoServicioFinal || lineaElegida);

      const { error: errSeg } = await supabase.from('crm_actividad_seguimiento').insert([
        {
          oportunidad_id: oportunidadAbiertaExistente.id,
          tipo_actividad: 'Seguimiento Nuevo Requerimiento',
          estado_lead_registrado: oportunidadAbiertaExistente.estado_lead,
          resumen_conversacion:
            `[${lineaElegida} - ${detalleServicio}] ` +
            (modalNuevaOportunidad.nota_inicial.trim() ||
              'Nuevo seguimiento agregado al cliente existente.'),
          registrado_por: user?.id || null,
        },
      ]);

      if (errSeg) {
        setGuardandoNueva(false);
        alert(`No se pudo agregar el seguimiento al cliente existente: ${errSeg.message}`);
        return;
      }

      await supabase
        .from('crm_oportunidad_lead')
        .update({
          proxima_accion_fecha: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          proxima_accion_nota: `Nuevo seguimiento: ${detalleServicio}`,
          updated_at: new Date().toISOString(),
        })
        .eq('id', oportunidadAbiertaExistente.id);

      setGuardandoNueva(false);
      setModalNuevaOportunidad(null);
      alert(
        `El cliente "${oportunidadAbiertaExistente.nombre_cliente}" ya tiene una oportunidad abierta. No se creó un duplicado: se agregó un nuevo seguimiento a su oportunidad actual.`
      );
      cargarTodoCRM();
      return;
    }

    const estadoInicial = estados[0] || 'nuevo';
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

    if (creada?.id) {
      await supabase.from('crm_actividad_seguimiento').insert([
        {
          oportunidad_id: creada.id,
          tipo_actividad: 'Nota interna',
          estado_lead_registrado: estadoInicial,
          resumen_conversacion:
            modalNuevaOportunidad.nota_inicial.trim() ||
            'Oportunidad registrada manualmente en CRM.',
          registrado_por: user?.id || null,
        },
      ]);
    }

    setGuardandoNueva(false);
    setModalNuevaOportunidad(null);
    cargarTodoCRM();
  };


  const oportunidadesPorCliente = useMemo(() => {
    const mapa = {};
    leads.forEach((l) => {
      const clave = normalizarClaveCliente(l);
      if (!mapa[clave]) mapa[clave] = [];
      mapa[clave].push(l);
    });
    return mapa;
  }, [leads]);

  const abrirModalFusion = (leadDuplicado) => {
    const clave = normalizarClaveCliente(leadDuplicado);
    const candidatas = (oportunidadesPorCliente[clave] || []).filter(
      (o) => o.id !== leadDuplicado.id
    );
    if (candidatas.length === 0) return;
    setModalFusionar({ origen: leadDuplicado, candidatas });
    setDestinoFusionId(candidatas[0].id);
  };

  const ejecutarFusionOportunidad = async (e) => {
    e.preventDefault();
    if (!modalFusionar?.origen?.id || !destinoFusionId) return;

    const origen = modalFusionar.origen;
    const destino = modalFusionar.candidatas.find((c) => c.id === destinoFusionId);
    if (!destino) return;

    const confirmado = window.confirm(
      `¿Confirmas fusionar esta oportunidad duplicada hacia la oportunidad de ${destino.nombre_cliente} (${destino.linea_negocio})?\n\n` +
        `• Se transferirán todas las etapas/actividades y asignaciones de servicio hacia la oportunidad principal.\n` +
        `• Se eliminará la tarjeta duplicada.`
    );
    if (!confirmado) return;

    setFusionando(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      // 1. Mover actividades de seguimiento
      const { error: errAct } = await supabase
        .from('crm_actividad_seguimiento')
        .update({ oportunidad_id: destino.id })
        .eq('oportunidad_id', origen.id);
      if (errAct) throw errAct;

      // 2. Mover asignaciones de servicios inmobiliarios
      const { error: errServ } = await supabase
        .from('asignacion_servicio_ejecucion')
        .update({ oportunidad_id: destino.id })
        .eq('oportunidad_id', origen.id);
      if (errServ) throw errServ;

      // 3. Mover derivaciones hipotecarias (evitando colisión con prestamistas ya asignados al destino)
      const [{ data: hipOrigen }, { data: hipDestino }] = await Promise.all([
        supabase
          .from('asignacion_prestamista_hipoteca')
          .select('id, prestamista_id')
          .eq('oportunidad_id', origen.id),
        supabase
          .from('asignacion_prestamista_hipoteca')
          .select('prestamista_id')
          .eq('oportunidad_id', destino.id),
      ]);

      const prestDestinoSet = new Set((hipDestino || []).map((h) => h.prestamista_id));
      for (const h of hipOrigen || []) {
        if (!prestDestinoSet.has(h.prestamista_id)) {
          await supabase
            .from('asignacion_prestamista_hipoteca')
            .update({ oportunidad_id: destino.id })
            .eq('id', h.id);
        } else {
          await supabase
            .from('asignacion_prestamista_hipoteca')
            .delete()
            .eq('id', h.id);
        }
      }

      // 4. Registrar auditoría de fusión en la bitácora de la oportunidad principal
      await supabase.from('crm_actividad_seguimiento').insert([
        {
          oportunidad_id: destino.id,
          tipo_actividad: 'Nota interna',
          estado_lead_registrado: destino.estado_lead,
          resumen_conversacion: `Fusión de oportunidad duplicada (${origen.linea_negocio}${
            origen.tipo_servicio ? ` - ${formatearServicio(origen.tipo_servicio)}` : ''
          }) consolidada en este registro.`,
          registrado_por: user?.id || null,
        },
      ]);

      // 5. Eliminar la oportunidad duplicada
      const { error: errDel } = await supabase
        .from('crm_oportunidad_lead')
        .delete()
        .eq('id', origen.id);
      if (errDel) throw errDel;

      setModalFusionar(null);
      setDestinoFusionId('');
      await cargarTodoCRM();
    } catch (err) {
      alert(`No se pudo completar la fusión: ${err.message}`);
    } finally {
      setFusionando(false);
    }
  };

  const leadsPorLinea = useMemo(() => {
    if (lineaFiltro === 'TODAS') return leads;
    return leads.filter((l) => l.linea_negocio === lineaFiltro);
  }, [leads, lineaFiltro]);


  const leadsFiltrados = useMemo(() => {
    return leadsPorLinea
      .filter((l) => (filtroTipoServicio ? l.tipo_servicio === filtroTipoServicio : true))
      .map((lead) => ({ ...lead, _alerta: evaluarUrgenciaLead(lead) }))
      .filter((l) => (soloUrgentes ? l._alerta.nivel > 0 : true))
      .sort((a, b) => {
        if (b._alerta.nivel !== a._alerta.nivel) {
          return b._alerta.nivel - a._alerta.nivel;
        }
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [leadsPorLinea, filtroTipoServicio, soloUrgentes]);

  const totalCriticos = leadsPorLinea.filter((l) => evaluarUrgenciaLead(l).nivel === 2).length;
  const totalAdvertencia = leadsPorLinea.filter((l) => evaluarUrgenciaLead(l).nivel === 1).length;
  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-[#002e50]">
            Seguimiento Comercial y Agenda CRM
          </h2>
          <p className="text-sm text-slate-500">
            Visualiza cada oportunidad de negocio junto con todas sus etapas de seguimiento en un solo lugar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="selector-linea-crm" className="text-xs font-extrabold text-slate-700">
              Línea de Negocio:
            </label>
            <select
              id="selector-linea-crm"
              value={lineaFiltro}
              onChange={(e) => {
                setLineaFiltro(e.target.value);
                setFiltroTipoServicio('');
              }}
              className="h-9 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-extrabold text-[#002e50]"
            >
              <option value="TODAS">Todas las Líneas ({leads.length})</option>
              {lineasNegocio.map((linea) => (
                <option key={linea} value={linea}>
                  {linea} ({leads.filter((l) => l.linea_negocio === linea).length})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => abrirModalOportunidad(null)}
            className="cursor-pointer rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
          >
            + Nueva Oportunidad
          </button>

          <button
            type="button"
            onClick={cargarTodoCRM}
            className="cursor-pointer rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            ↻ Actualizar
          </button>
        </div>
      </div>
      {!cargando && estados.length > 0 && (
        <div className="rounded-xl bg-slate-900 p-5 text-white shadow-inner">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                Embudo de Conversión — {lineaFiltro === 'TODAS' ? 'Todas las Líneas' : lineaFiltro}
              </h3>
              <p className="text-xs text-slate-400">
                Total de oportunidades en esta vista: {leadsPorLinea.length}
              </p>
            </div>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              Valor Pipeline: US${' '}
              {leadsPorLinea
                .reduce((acc, item) => acc + Number(item.valor_estimado_usd || 0), 0)
                .toLocaleString('en-US')}
            </span>
          </div>

          <div className="space-y-2.5">
            {estados.map((etapa) => {
              const cantidad = leadsPorLinea.filter((l) => l.estado_lead === etapa).length;
              const maxCantidad = Math.max(
                ...estados.map((e) => leadsPorLinea.filter((l) => l.estado_lead === e).length),
                1
              );
              const porcentajeAncho =
                cantidad === 0 ? 4 : Math.max((cantidad / maxCantidad) * 100, 8);
              const porcentajeTotal =
                leadsPorLinea.length > 0
                  ? ((cantidad / leadsPorLinea.length) * 100).toFixed(1)
                  : '0.0';
              const gradiente = obtenerGradienteEtapa(etapa);

              return (
                <div key={etapa} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <div className="col-span-4 truncate font-semibold capitalize text-slate-200 sm:col-span-3">
                    {etapa}
                  </div>
                  <div className="col-span-8 flex items-center gap-3 sm:col-span-9">
                    <div className="h-6 flex-1 overflow-hidden rounded-lg bg-slate-800 p-0.5">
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
        <p className="text-sm text-slate-500">Cargando oportunidades y seguimientos...</p>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <label htmlFor="filtro-tipo-servicio" className="font-bold text-slate-700">
                Tipo de Servicio:
              </label>
              <select
                id="filtro-tipo-servicio"
                value={filtroTipoServicio}
                onChange={(e) => setFiltroTipoServicio(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold capitalize text-slate-800"
              >
                <option value="">Todos ({leadsPorLinea.length})</option>
                {tiposServicio.map((ts) => (
                  <option key={ts} value={ts}>
                    {formatearServicio(ts)}
                  </option>
                ))}
              </select>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={soloUrgentes}
                  onChange={(e) => setSoloUrgentes(e.target.checked)}
                />
                Solo urgentes / vencidos
              </label>

              {totalCriticos > 0 && (
                <span className="rounded-full bg-[#e03e1a] px-3 py-1 text-[11px] font-extrabold text-white shadow-xs">
                  {totalCriticos} críticos (≥ 48h)
                </span>
              )}
              {totalAdvertencia > 0 && (
                <span className="rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-amber-950 shadow-xs">
                  {totalAdvertencia} para hoy / vencidos
                </span>
              )}
            </div>

            <span className="text-xs text-slate-600">
              Mostrando <strong>{leadsFiltrados.length}</strong> oportunidad(es) de negocio
            </span>
          </div>
          {leadsFiltrados.length === 0 ? (
            <div className="rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No hay oportunidades registradas con los filtros seleccionados.
            </div>
          ) : (
            <div className="space-y-5">
              {leadsFiltrados.map((lead, index) => {
                const historialEtapas = actividadesPorOportunidad[lead.id] || [];
                const grupoCliente = oportunidadesPorCliente[normalizarClaveCliente(lead)] || [];
                const tieneVariasOps = grupoCliente.length > 1;
                return (

                  <div
                    key={lead.id}
                    className={`overflow-hidden rounded-2xl border-2 shadow-xs transition-all ${lead._alerta.claseBorde}`}
                  >
                    <div className="p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-[#002e50] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                              Oportunidad #{index + 1}
                            </span>
                            <span className="rounded-md bg-blue-100 px-2.5 py-0.5 text-xs font-extrabold text-blue-900">
                              {lead.linea_negocio}
                            </span>
                            {lead.tipo_servicio && (
                              <span className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold capitalize text-blue-800">
                                {formatearServicio(lead.tipo_servicio)}
                              </span>
                            )}
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${lead._alerta.badge.clase}`}
                            >
                              {lead._alerta.badge.texto}
                            </span>
                          </div>

                          <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">
                            {lead.nombre_cliente}
                          </h3>
                          <p className="text-xs text-slate-600">
                            <strong>WhatsApp:</strong> {lead.whatsapp || '—'} ·{' '}
                            <strong>Correo:</strong> {lead.correo || '—'} ·{' '}
                            <strong>Registrado:</strong>{' '}
                            {new Date(lead.created_at).toLocaleString('es-PE', {
                              timeZone: 'America/Lima',
                            })}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {lead.whatsapp && (
                            <a
                              href={`https://wa.me/${limpiarTelefonoWa(lead.whatsapp)}?text=${encodeURIComponent(
                                `Hola ${lead.nombre_cliente}, te saluda el equipo de Inmobiliaria Orlando Peña respecto a tu consulta${lead.tipo_servicio ? ` de ${formatearServicio(lead.tipo_servicio)}` : ''}.`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
                            >
                              WhatsApp
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => setLeadBitacora(lead)}
                            className="cursor-pointer rounded-lg bg-[#006aff] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-blue-700"
                          >
                            + Registrar Etapa / Seguimiento
                          </button>

                          <button
                            type="button"
                            onClick={() => setLeadAsignacion(lead)}
                            title="Asignar a Banco/Caja o Prestador de Servicios"
                            className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-indigo-700"
                          >
                            Asignar
                          </button>

                          <button
                            type="button"
                            onClick={() => abrirModalOportunidad(lead)}
                            title="Crear otra oportunidad adicional para este cliente"
                            className="cursor-pointer rounded-lg border border-emerald-600 bg-white px-2.5 py-1.5 text-xs font-extrabold text-emerald-700 hover:bg-emerald-50"
                          >
                            + Oportunidad
                          </button>

                          {tieneVariasOps && (
                            <button
                              type="button"
                              onClick={() => abrirModalFusion(lead)}
                              title={`Este cliente tiene ${grupoCliente.length} oportunidades registradas. Úsalo si esta tarjeta es un duplicado.`}
                              className="cursor-pointer rounded-lg border border-amber-500 bg-amber-50 px-2.5 py-1.5 text-xs font-extrabold text-amber-900 hover:bg-amber-100"
                            >
                              Fusionar ({grupoCliente.length})
                            </button>
                          )}
                        </div>

                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                            Etapa Actual
                          </label>
                          <select
                            value={lead.estado_lead}
                            onChange={(e) =>
                              actualizarCampoLead(lead.id, 'estado_lead', e.target.value)
                            }
                            className={`h-9 w-full rounded-lg border px-2.5 text-xs font-extrabold capitalize ${obtenerBadgeEtapa(
                              lead.estado_lead
                            )}`}
                          >
                            {estados.map((est) => (
                              <option key={est} value={est}>
                                {est}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                            Oferta / Plan
                          </label>
                          {esLineaPlanes(lead.linea_negocio) ? (
                            <select
                              value={lead.plan_id || ''}
                              onChange={(e) =>
                                actualizarCampoLead(lead.id, 'plan_id', e.target.value || null)
                              }
                              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                            >
                              <option value="">-- Seleccionar Plan --</option>
                              {planes.map((p) => (
                                <option key={p.plan_id} value={p.plan_id}>
                                  {p.nombre_plan}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <select
                              value={lead.servicio_profesional || ''}
                              onChange={(e) =>
                                actualizarCampoLead(
                                  lead.id,
                                  'servicio_profesional',
                                  e.target.value || null
                                )
                              }
                              className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold"
                            >
                              <option value="">-- Seleccionar Servicio --</option>
                              {serviciosProf.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                            Quiere Algún Servicio
                          </label>
                          <select
                            value={lead.quiere_algun_servicio || 'No'}
                            onChange={(e) =>
                              actualizarCampoLead(lead.id, 'quiere_algun_servicio', e.target.value)
                            }
                            className={`h-9 w-full rounded-lg border px-2.5 text-xs font-extrabold ${
                              String(lead.quiere_algun_servicio || '').toLowerCase() === 'si'
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : 'border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            {opcionesSiNo.map((op) => (
                              <option key={op} value={op}>
                                {op}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">
                            Mover Línea de Negocio
                          </label>
                          <select
                            value={lead.linea_negocio}
                            onChange={(e) => cambiarLineaNegocioLead(lead, e.target.value)}
                            className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700"
                          >
                            {lineasNegocio.map((ln) => (
                              <option key={ln} value={ln}>
                                {ln}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-100/80 px-3 py-2 text-xs text-slate-700">
                        <div>
                          <strong>Próximo Recordatorio:</strong>{' '}
                          {lead.proxima_accion_fecha
                            ? new Date(lead.proxima_accion_fecha).toLocaleString('es-PE', {
                                timeZone: 'America/Lima',
                              })
                            : 'Sin agendar'}
                          {lead.proxima_accion_nota && (
                            <span className="text-slate-500">
                              {' '}
                              — <em>{lead.proxima_accion_nota}</em>
                            </span>
                          )}
                        </div>
                        {lead.valor_estimado_usd && (
                          <span className="font-extrabold text-emerald-700">
                            Valor Est.: US$ {Number(lead.valor_estimado_usd).toLocaleString('en-US')}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="border-t border-slate-200 bg-slate-50/90 px-4 py-3.5 sm:px-5">
                      <div className="mb-2.5 flex items-center justify-between">
                        <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                          Seguimiento por Etapas de esta Oportunidad ({historialEtapas.length})
                        </h4>
                        <button
                          type="button"
                          onClick={() => setLeadBitacora(lead)}
                          className="cursor-pointer text-xs font-extrabold text-[#006aff] hover:underline"
                        >
                          + Agregar nueva etapa / actividad
                        </button>
                      </div>

                      {historialEtapas.length === 0 ? (
                        <p className="text-xs italic text-slate-400">
                          Aún no hay etapas o actividades registradas en la bitácora de esta oportunidad.
                        </p>
                      ) : (
                        <div className="space-y-2 border-l-2 border-blue-300 pl-3.5">
                          {historialEtapas.map((act, idxAct) => (
                            <div
                              key={act.id}
                              className="rounded-xl border border-slate-200 bg-white p-2.5 text-xs shadow-2xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-[11px] font-bold text-slate-400">
                                    #{idxAct + 1}
                                  </span>
                                  {act.estado_lead_registrado && (
                                    <span
                                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold capitalize ${obtenerBadgeEtapa(
                                        act.estado_lead_registrado
                                      )}`}
                                    >
                                      Etapa: {act.estado_lead_registrado}
                                    </span>
                                  )}
                                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                                    {act.tipo_actividad}
                                  </span>
                                  {act.resultado_contacto && (
                                    <span className="text-[11px] font-semibold text-indigo-700">
                                      Resultado: {act.resultado_contacto}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-slate-500">
                                  {new Date(act.created_at).toLocaleString('es-PE', {
                                    timeZone: 'America/Lima',
                                  })}
                                </span>
                              </div>
                              <p className="mt-1.5 text-slate-700">{act.resumen_conversacion}</p>

                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {leadBitacora && (
        <ModalBitacoraLead
          lead={leadBitacora}
          onCerrar={() => setLeadBitacora(null)}
          onGuardado={cargarTodoCRM}
        />
      )}

      {leadAsignacion && (
        <ModalAsignacionOportunidad
          lead={leadAsignacion}
          onCerrar={() => setLeadAsignacion(null)}
          onGuardado={cargarTodoCRM}
        />
      )}

{modalFusionar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="inline-block rounded-full bg-amber-100 px-3 py-0.5 text-xs font-extrabold text-amber-900">
                  Deduplicación CRM
                </span>
                <h3 className="mt-1 text-lg font-extrabold text-[#002e50]">
                  Fusionar Oportunidad Duplicada
                </h3>
                <p className="text-xs text-slate-600">
                  Cliente: <strong>{modalFusionar.origen.nombre_cliente}</strong> (
                  {modalFusionar.origen.linea_negocio}
                  {modalFusionar.origen.tipo_servicio
                    ? ` · ${formatearServicio(modalFusionar.origen.tipo_servicio)}`
                    : ''}
                  )
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalFusionar(null)}
                className="cursor-pointer rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form onSubmit={ejecutarFusionOportunidad} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-700">
                  Selecciona la Oportunidad Principal donde se consolidará todo *
                </label>
                <select
                  required
                  value={destinoFusionId}
                  onChange={(e) => setDestinoFusionId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-semibold"
                >
                  {modalFusionar.candidatas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.linea_negocio}
                      {c.tipo_servicio ? ` (${formatearServicio(c.tipo_servicio)})` : ''} — Etapa:{' '}
                      {c.estado_lead} — Reg:{' '}
                      {new Date(c.created_at).toLocaleDateString('es-PE', {
                        timeZone: 'America/Lima',
                      })}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-950">
                <strong>Importante:</strong> Si ambas tarjetas son negocios distintos (por ejemplo,
                una es Valorización y otra es Hipoteca), pulsa <strong>Cancelar</strong> y
                consérvalas separadas. Úsalo solo cuando sean solicitudes repetidas del mismo
                negocio.
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalFusionar(null)}
                  className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 font-bold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={fusionando}
                  className="cursor-pointer rounded-lg bg-amber-600 px-4 py-2 font-extrabold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {fusionando ? 'Fusionando...' : 'Confirmar Fusión'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalNuevaOportunidad && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-extrabold text-emerald-800">
                  {modalNuevaOportunidad.origenId
                    ? 'Venta Cruzada (Mismo Cliente)'
                    : 'Nueva Oportunidad CRM'}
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
                className="cursor-pointer rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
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
                      Plan de Anuncio Vigente *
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
                  placeholder="Ej. Cliente consultó por valorización y también quiere publicar su departamento."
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
                className="w-full cursor-pointer rounded-xl bg-emerald-600 py-3 font-extrabold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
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
