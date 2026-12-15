'use client';

import { useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function AgentesCliente({
  agentesIniciales = [],
  zonasDisponibles = [],
  zonaInicial = '',
  estadoLeadInicial = null,
}) {
  const formularioRef = useRef(null);
  const [modoBusqueda, setModoBusqueda] = useState('ubicacion');
  const [textoBusqueda, setTextoBusqueda] = useState(zonaInicial);
  const [agenteSeleccionado, setAgenteSeleccionado] = useState(null);

  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [enviando, setEnviando] = useState(false);

  const agentesFiltrados = useMemo(() => {
    const limpiar = (texto) =>
      String(texto || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();
    const q = limpiar(textoBusqueda);
    if (!q) return agentesIniciales;
    if (modoBusqueda === 'nombre') {
      return agentesIniciales.filter((ag) =>
        limpiar(`${ag.nombre || ''} ${ag.apellido || ''}`).includes(q)
      );
    }
    return agentesIniciales.filter((ag) => limpiar(ag.zona_servicio).includes(q));
  }, [agentesIniciales, textoBusqueda, modoBusqueda]);


  function irAlFormulario(agente = null) {
    setAgenteSeleccionado(agente);
    setMensaje('');
    formularioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function enviarContacto(e) {
    e.preventDefault();
    setMensaje('');

    if (!nombre.trim() || !telefono.trim() || !correo.trim()) {
      setMensaje('Complete nombre, teléfono y correo electrónico.');
      return;
    }

    setEnviando(true);
    const { error } = await supabase.from('contacte_agente').insert({
      anuncio_id_fk: null,
      propiedad_id_fk: null,
      agente_id_fk: agenteSeleccionado?.agente_id || null,
      nombre: nombre.trim(),
      apellidos: null,
      email_interesado: correo.trim(),
      telefono: telefono.trim(),
      fecha_contacte: new Date().toISOString(),
      estado_lead: estadoLeadInicial,
      creado_por: correo.trim(),
    });

    if (error) {
      setMensaje(`No se pudo registrar la solicitud: ${error.message}`);
    } else {
      setMensaje('Solicitud enviada correctamente. Un agente se pondrá en contacto contigo.');
      setNombre('');
      setTelefono('');
      setCorreo('');
    }
    setEnviando(false);
  }

  return (
    <div className="space-y-14 pb-16">
      <section className="relative h-[380px] sm:h-[420px] w-full overflow-hidden">
        <img
          src="/APP-Inmobiliaria-en-Surco.jpg"
          alt="Agentes inmobiliarios asociados"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-slate-950/60" />
        <div className="absolute inset-0 max-w-4xl mx-auto px-6 flex flex-col items-center justify-center text-center">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white drop-shadow">
            Un gran agente hace toda la diferencia
          </h1>

          <div className="mt-6 w-full max-w-2xl bg-white rounded-xl p-4 shadow-lg text-left">
            <p className="text-xs font-bold text-slate-800 mb-2">
              Encuentre un agente inmobiliario
            </p>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => setModoBusqueda('ubicacion')}
                  className={`px-3.5 h-10 text-xs font-bold cursor-pointer ${
                    modoBusqueda === 'ubicacion'
                      ? 'bg-blue-50 text-[#006aff]'
                      : 'bg-white text-slate-700'
                  }`}
                >
                  Ubicación
                </button>
                <button
                  type="button"
                  onClick={() => setModoBusqueda('nombre')}
                  className={`px-3.5 h-10 text-xs font-bold border-l border-slate-300 cursor-pointer ${
                    modoBusqueda === 'nombre'
                      ? 'bg-blue-50 text-[#006aff]'
                      : 'bg-white text-slate-700'
                  }`}
                >
                  Nombre
                </button>
              </div>

              <input
                type="text"
                list={modoBusqueda === 'ubicacion' ? 'agentes-zonas-dl' : undefined}
                value={textoBusqueda}
                onChange={(e) => setTextoBusqueda(e.target.value)}
                placeholder={
                  modoBusqueda === 'ubicacion'
                    ? 'Distrito o zona de servicio'
                    : 'Nombre o apellido del agente'
                }
                className="flex-1 min-w-[180px] h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#006aff]"
              />
              <datalist id="agentes-zonas-dl">
                {zonasDisponibles.map((z) => (
                  <option key={z} value={z} />
                ))}
              </datalist>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Agentes inmobiliarios asociados
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Un agente local conoce su mercado y te acompaña en todo el proceso de compra, venta o alquiler.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {agentesFiltrados.map((ag) => (
            <div
              key={ag.agente_id}
              onClick={() => irAlFormulario(ag)}
              className="bg-white border border-slate-200 hover:border-[#006aff] rounded-2xl p-6 shadow-xs hover:shadow-md transition flex items-start gap-4 cursor-pointer"
            >
              {ag.foto ? (
                <img
                  src={
                    ag.foto.startsWith('http') || ag.foto.startsWith('/')
                      ? ag.foto
                      : `/${ag.foto}`
                  }
                  alt={`${ag.nombre || ''} ${ag.apellido || ''}`.trim()}
                  className="w-24 h-24 rounded-full object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-[#002e50] text-white font-extrabold text-2xl flex items-center justify-center shrink-0">
                  {`${String(ag.nombre || '').slice(0, 1)}${String(ag.apellido || '').slice(0, 1)}`.toUpperCase()}
                </div>
              )}

              <div className="flex-1 min-w-0">
                {ag.especialidad && (
                  <span className="text-[11px] font-bold uppercase text-slate-500">
                    {ag.especialidad}
                  </span>
                )}
                <h3 className="text-lg font-extrabold text-slate-900">
                  {ag.nombre} {ag.apellido}
                </h3>
                {ag.zona_servicio && (
                  <p className="text-xs text-slate-600 mt-1">Zona: {ag.zona_servicio}</p>
                )}
                {ag.licencia && (
                  <p className="text-xs text-slate-500 mt-0.5">Licencia: {ag.licencia}</p>
                )}
                {(ag.descripcion || ag.perfil_publico) && (
                  <p className="text-xs text-slate-600 mt-2 line-clamp-3">
                    {ag.descripcion || ag.perfil_publico}
                  </p>
                )}
              </div>

            </div>
          ))}

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-center">
            <h3 className="text-lg font-extrabold text-slate-900">
              Obtener ayuda para encontrar un agente
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Te conectamos con un agente asociado especializado en tu distrito.
            </p>
            <button
              type="button"
              onClick={() => irAlFormulario(null)}
              className="mt-3 text-left text-sm font-bold text-[#006aff] hover:underline cursor-pointer"
            >
              Conecta con un agente local
            </button>
          </div>
        </div>
      </section>

      <section ref={formularioRef} className="max-w-lg mx-auto px-6 scroll-mt-24">
        <form
          onSubmit={enviarContacto}
          className="bg-white border border-slate-200 rounded-2xl p-7 shadow-sm space-y-4"
        >
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Conecta con un agente local
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              {agenteSeleccionado
                ? `Solicitud dirigida a ${agenteSeleccionado.nombre} ${agenteSeleccionado.apellido}.`
                : 'Te emparejaremos con un agente asociado que te puede ayudar.'}
            </p>
          </div>

          <label className="block text-xs font-bold text-slate-800">
            Nombre *
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="mt-1 w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-normal text-slate-900"
            />
          </label>

          <label className="block text-xs font-bold text-slate-800">
            Teléfono *
            <input
              type="tel"
              required
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="mt-1 w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-normal text-slate-900"
            />
          </label>

          <label className="block text-xs font-bold text-slate-800">
            Email *
            <input
              type="email"
              required
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="mt-1 w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-normal text-slate-900"
            />
          </label>

          {mensaje && (
            <p className="text-xs font-semibold text-[#006aff]">{mensaje}</p>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="w-full h-11 rounded-lg bg-[#006aff] hover:bg-blue-700 text-white font-bold text-sm transition cursor-pointer disabled:opacity-60"
          >
            {enviando ? 'Enviando...' : 'Conecta ahora'}
          </button>
        </form>
      </section>
    </div>
  );
}
