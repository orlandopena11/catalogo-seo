'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import ModalBitacoraLead from '@/components/admin/ModalBitacoraLead';

export default function PanelRecordatoriosSeguimiento() {
  const [leadsPendientes, setLeadsPendientes] = useState([]);
  const [leadSeleccionado, setLeadSeleccionado] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarAgendaSeguimiento();
  }, []);

  const cargarAgendaSeguimiento = async () => {
    setCargando(true);
    const { data } = await supabase
      .from('crm_oportunidad_lead')
      .select('*')
      .not('estado_lead', 'in', '("cerrado","perdido")')
      .order('proxima_accion_fecha', { ascending: true, nullsFirst: true });

    setLeadsPendientes(data || []);
    setCargando(false);
  };

  const obtenerEstadoAlerta = (fechaIso) => {
    if (!fechaIso) {
      return {
        etiqueta: 'Sin fecha programada',
        claseBadge: 'bg-slate-100 text-slate-700 border-slate-300',
        urgente: false,
      };
    }
    const ahora = new Date();
    const fecha = new Date(fechaIso);
    const diffHoras = (fecha.getTime() - ahora.getTime()) / (1000 * 60 * 60);

    if (diffHoras < 0) {
      return {
        etiqueta: 'ATRASADO — Contestar Urgente',
        claseBadge: 'bg-red-100 text-red-800 border-red-300',
        urgente: true,
      };
    }
    if (diffHoras <= 24) {
      return {
        etiqueta: 'PARA HOY — Seguimiento Activo',
        claseBadge: 'bg-amber-100 text-amber-800 border-amber-300',
        urgente: true,
      };
    }
    return {
      etiqueta: 'Programado',
      claseBadge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      urgente: false,
    };
  };

  const limpiarTelefonoWa = (tel) => {
    const soloDigitos = String(tel || '').replace(/\D/g, '');
    return soloDigitos.startsWith('51') ? soloDigitos : `51${soloDigitos}`;
  };

  const totalUrgentes = leadsPendientes.filter(
    (l) => obtenerEstadoAlerta(l.proxima_accion_fecha).urgente
  ).length;

  return (
    <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-[#002e50]">
            Agenda de Seguimiento y Recordatorios CRM
          </h2>
          <p className="text-sm text-slate-500">
            Leads activos ordenados por urgencia de respuesta y próxima llamada programada
          </p>
        </div>

        <div className="flex items-center gap-3">
          {totalUrgentes > 0 && (
            <span className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow">
              {totalUrgentes} Pendiente(s) Urgente(s)
            </span>
          )}
          <button
            type="button"
            onClick={cargarAgendaSeguimiento}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            ↻ Actualizar Agenda
          </button>
        </div>
      </div>

      {cargando ? (
        <p className="text-sm text-slate-500">Cargando recordatorios...</p>
      ) : leadsPendientes.length === 0 ? (
        <p className="text-sm text-slate-500">No hay leads pendientes de seguimiento.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {leadsPendientes.map((lead) => {
            const alerta = obtenerEstadoAlerta(lead.proxima_accion_fecha);
            return (
              <div
                key={lead.id}
                className={`flex flex-col justify-between rounded-xl border p-4 shadow-xs ${
                  alerta.urgente ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${alerta.claseBadge}`}
                    >
                      {alerta.etiqueta}
                    </span>
                    <span className="text-[11px] font-bold uppercase text-slate-500">
                      Etapa: {lead.estado_lead}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                      {lead.linea_negocio}
                    </span>
                    {lead.tipo_servicio && (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold capitalize text-amber-900">
                        {String(lead.tipo_servicio).replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 text-base font-extrabold text-slate-900">
                    {lead.nombre_cliente}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {lead.whatsapp} · {lead.correo}
                  </p>


                  <div className="mt-3 rounded-lg bg-slate-100 p-2.5 text-xs text-slate-700">
                    <div>
                      <strong>Próxima acción:</strong>{' '}
                      {lead.proxima_accion_fecha
                        ? new Date(lead.proxima_accion_fecha).toLocaleString('es-PE', {
                            timeZone: 'America/Lima',
                          })
                        : 'Pendiente agendar'}
                    </div>
                    {lead.proxima_accion_nota && (
                      <div className="mt-1 text-slate-600">
                        <strong>Nota:</strong> {lead.proxima_accion_nota}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={`https://wa.me{limpiarTelefonoWa(lead.whatsapp)}?text=${encodeURIComponent(
                      `Hola ${lead.nombre_cliente}, te saluda el equipo de Inmobiliaria Orlando Peña respecto a tu consulta${lead.tipo_servicio ? ` de ${String(lead.tipo_servicio).replace(/_/g, ' ')}` : ''}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 rounded-lg bg-emerald-600 py-2 text-center text-xs font-extrabold text-white hover:bg-emerald-700"
                  >
                    WhatsApp Directo
                  </a>

                  <button
                    type="button"
                    onClick={() => setLeadSeleccionado(lead)}
                    className="flex-1 rounded-lg bg-[#006aff] py-2 text-xs font-extrabold text-white hover:bg-blue-700"
                  >
                    Registrar Seguimiento
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {leadSeleccionado && (
        <ModalBitacoraLead
          lead={leadSeleccionado}
          onCerrar={() => setLeadSeleccionado(null)}
          onGuardado={cargarAgendaSeguimiento}
        />
      )}
    </div>
  );
}
