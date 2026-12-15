'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function ModalBitacoraLead({ lead, onCerrar, onGuardado }) {
  const [tiposActividad, setTiposActividad] = useState([]);
  const [estadosLead, setEstadosLead] = useState([]);
  const [historial, setHistorial] = useState([]);

  const [tipoActividad, setTipoActividad] = useState('');
  const [nuevoEstado, setNuevoEstado] = useState(lead?.estado_lead || '');
  const [resumen, setResumen] = useState('');
  const [resultadoContacto, setResultadoContacto] = useState('');
  const [proximaFecha, setProximaFecha] = useState('');
  const [proximaNota, setProximaNota] = useState(lead?.proxima_accion_nota || '');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (lead?.id) {
      cargarDatosIniciales();
    }
  }, [lead]);

  const cargarDatosIniciales = async () => {
    const [resTipos, resEstados, resHist] = await Promise.all([
      supabase.from('lov_tipo_actividad_crm').select('nombre'),
      supabase.from('lov_estado_lead').select('estado_lead'),
      supabase
        .from('crm_actividad_seguimiento')
        .select('*')
        .eq('oportunidad_id', lead.id)
        .order('created_at', { ascending: false }),
    ]);

    if (resTipos.data) {
      const lista = resTipos.data.map((t) => t.nombre);
      setTiposActividad(lista);
      if (lista.length > 0) setTipoActividad(lista[0]);
    }
    if (resEstados.data) setEstadosLead(resEstados.data.map((e) => e.estado_lead));
    if (resHist.data) setHistorial(resHist.data);
  };

  const handleGuardarSeguimiento = async (e) => {
    e.preventDefault();
    setGuardando(true);

    const { data: { user } } = await supabase.auth.getUser();

    const { error: errorAct } = await supabase.from('crm_actividad_seguimiento').insert([
      {
        oportunidad_id: lead.id,
        tipo_actividad: tipoActividad,
        estado_lead_registrado: nuevoEstado,
        resumen_conversacion: resumen.trim(),
        resultado_contacto: resultadoContacto.trim() || null,
        registrado_por: user?.id || null,
      },
    ]);

    if (errorAct) {
      setGuardando(false);
      alert(`No se pudo guardar la actividad: ${errorAct.message}`);
      return;
    }

    const updateOportunidad = {
      estado_lead: nuevoEstado,
      updated_at: new Date().toISOString(),
    };

    if (proximaFecha) {
      updateOportunidad.proxima_accion_fecha = new Date(proximaFecha).toISOString();
    }
    if (proximaNota.trim()) {
      updateOportunidad.proxima_accion_nota = proximaNota.trim();
    }

    await supabase
      .from('crm_oportunidad_lead')
      .update(updateOportunidad)
      .eq('id', lead.id);

    setGuardando(false);
    if (onGuardado) onGuardado();
    onCerrar();
  };

  if (!lead) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-block rounded-full bg-blue-100 px-3 py-0.5 text-xs font-bold text-blue-800">
                {lead.linea_negocio}
              </span>
              {lead.tipo_servicio && (
                <span className="inline-block rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold capitalize text-amber-900">
                  Servicio: {String(lead.tipo_servicio).replace(/_/g, ' ')}
                </span>
              )}
            </div>
            <h3 className="mt-1 text-lg font-extrabold text-[#002e50]">

              Seguimiento: {lead.nombre_cliente}
            </h3>
            <p className="text-xs text-slate-500">
              WhatsApp: <strong>{lead.whatsapp}</strong> · Correo: {lead.correo}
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

        <form onSubmit={handleGuardarSeguimiento} className="mt-4 space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Tipo de Contacto Realizado *
              </label>
              <select
                required
                value={tipoActividad}
                onChange={(e) => setTipoActividad(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
              >
                {tiposActividad.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Actualizar Etapa del Lead *
              </label>
              <select
                required
                value={nuevoEstado}
                onChange={(e) => setNuevoEstado(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold"
              >
                {estadosLead.map((est) => (
                  <option key={est} value={est}>
                    {est}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Resultado del Contacto
            </label>
            <input
              type="text"
              placeholder="Ej. Contestó interesado / No contestó / Pidió propuesta por WhatsApp"
              value={resultadoContacto}
              onChange={(e) => setResultadoContacto(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Resumen de la Conversación / Acuerdo *
            </label>
            <textarea
              rows={3}
              required
              placeholder="Ej. Se llamó al cliente, confirmó interés en vender en 3 meses y pidió revisar la promo de 3 meses gratis..."
              value={resumen}
              onChange={(e) => setResumen(e.target.value)}
              className="w-full rounded-lg border border-slate-300 p-3 text-xs"
            />
          </div>


          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <h4 className="mb-2 text-xs font-extrabold uppercase text-amber-900">
              Programar Próximo Recordatorio de Seguimiento
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Fecha y Hora Próxima Llamada
                </label>
                <input
                  type="datetime-local"
                  value={proximaFecha}
                  onChange={(e) => setProximaFecha(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Nota del Recordatorio
                </label>
                <input
                  type="text"
                  placeholder="Ej. Llamar para confirmar visita técnica"
                  value={proximaNota}
                  onChange={(e) => setProximaNota(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={guardando}
            className="w-full rounded-xl bg-[#006aff] py-3 text-xs font-extrabold text-white shadow hover:bg-blue-700 disabled:opacity-50"
          >
            {guardando ? 'Guardando gestión...' : 'Guardar Actividad y Actualizar Recordatorio'}
          </button>
        </form>

        {/* HISTORIAL DE ACTIVIDADES PREVIAS */}
        <div className="mt-6 border-t border-slate-200 pt-4">
          <h4 className="mb-3 text-xs font-extrabold uppercase text-slate-600">
            Historial de Seguimientos ({historial.length})
          </h4>
          {historial.length === 0 ? (
            <p className="text-xs text-slate-400">Aún no hay llamadas ni mensajes registrados para este lead.</p>
          ) : (
            <div className="space-y-2.5">
              {historial.map((item) => (
                <div key={item.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{item.tipo_actividad}</span>
                    <span className="text-[11px] font-normal text-slate-500">
                      {new Date(item.created_at).toLocaleString('es-PE', { timeZone: 'America/Lima' })}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">{item.resumen_conversacion}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
