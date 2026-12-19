'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import LogoFormulario from '@/components/ui/LogoFormulario';




export default function VendeCliente({
  agentesIniciales = [],
  zonasDisponibles = [],
  rolPropietarioId = null,
  estadoLeadInicial = null,
}) {
  const agentesRef = useRef(null);
  const propietarioRef = useRef(null);

  const [zonaFiltro, setZonaFiltro] = useState('');
  const [agenteSeleccionado, setAgenteSeleccionado] = useState(null);
  const [nombreInteresado, setNombreInteresado] = useState('');
  const [apellidoInteresado, setApellidoInteresado] = useState('');
  const [correoInteresado, setCorreoInteresado] = useState('');
  const [telefonoInteresado, setTelefonoInteresado] = useState('');
  const [mensajeAgente, setMensajeAgente] = useState('');
  const [enviandoAgente, setEnviandoAgente] = useState(false);

  const [nombreProp, setNombreProp] = useState('');
  const [apellidoProp, setApellidoProp] = useState('');
  const [correoProp, setCorreoProp] = useState('');
  const [telefonoProp, setTelefonoProp] = useState('');
  const [direccionProp, setDireccionProp] = useState('');
  const [passwordProp, setPasswordProp] = useState('');
  const [mensajeProp, setMensajeProp] = useState('');
  const [enviandoProp, setEnviandoProp] = useState(false);

  const agentesFiltrados = useMemo(() => {
    const limpiar = (texto) =>
      String(texto || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();
    const q = limpiar(zonaFiltro);
    if (!q) return agentesIniciales;
    return agentesIniciales.filter((ag) => limpiar(ag.zona_servicio).includes(q));
  }, [agentesIniciales, zonaFiltro]);


  async function enviarSolicitudAgente(e) {
    e.preventDefault();
    setMensajeAgente('');

    if (!agenteSeleccionado?.agente_id) return;
    if (!nombreInteresado.trim() || !correoInteresado.trim() || !telefonoInteresado.trim()) {
      setMensajeAgente('Complete nombre, correo electrónico y teléfono para contactar al agente.');
      return;
    }

    setEnviandoAgente(true);
    const { error } = await supabase.from('contacte_agente').insert({
      anuncio_id_fk: null,
      propiedad_id_fk: null,
      agente_id_fk: agenteSeleccionado.agente_id,
      nombre: nombreInteresado.trim(),
      apellidos: apellidoInteresado.trim() || null,
      email_interesado: correoInteresado.trim(),
      telefono: telefonoInteresado.trim(),
      fecha_contacte: new Date().toISOString(),
      estado_lead: estadoLeadInicial,
      creado_por: correoInteresado.trim(),
    });

    if (error) {
      setMensajeAgente(`No se pudo registrar la solicitud: ${error.message}`);
    } else {
      setMensajeAgente('Solicitud enviada. El agente seleccionado se pondrá en contacto contigo.');
      setNombreInteresado('');
      setApellidoInteresado('');
      setCorreoInteresado('');
      setTelefonoInteresado('');
    }
    setEnviandoAgente(false);
  }

  async function registrarPropietario(e) {
    e.preventDefault();
    setMensajeProp('');

    if (!nombreProp.trim() || !correoProp.trim() || !passwordProp.trim()) {
      setMensajeProp('Complete nombre, correo electrónico y contraseña.');
      return;
    }

    setEnviandoProp(true);
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: correoProp.trim(),
      password: passwordProp.trim(),
    });

    if (authError || !authData?.user?.id) {
      setMensajeProp(`No se pudo crear la cuenta: ${authError?.message || 'Error de registro'}`);
      setEnviandoProp(false);
      return;
    }

    const hoy = new Date().toISOString().slice(0, 10);
    const { error: dbError } = await supabase.from('usuario_autenticado').insert({
      usuario_id: authData.user.id,
      rol_id_fk: rolPropietarioId,
      nombre: nombreProp.trim(),
      apellido: apellidoProp.trim() || null,
      correo: correoProp.trim(),
      password_hash: 'OTP_SUPABASE_AUTH',
      telefono: telefonoProp.trim() || null,
      estado_cuenta: 'activo',
      verificado: false,
      creado_por: correoProp.trim(),
      fecha_creacion: hoy,
      direccion: direccionProp.trim() || null,
    });

    if (dbError) {
      setMensajeProp(`Cuenta creada, pero no se pudo guardar el perfil: ${dbError.message}`);
    } else {
      setMensajeProp('Registro de propietario completado correctamente.');
      setNombreProp('');
      setApellidoProp('');
      setCorreoProp('');
      setTelefonoProp('');
      setDireccionProp('');
      setPasswordProp('');
    }
    setEnviandoProp(false);
  }

  return (
    <div className="space-y-16 pb-16">
      <section className="max-w-7xl mx-auto px-6 pt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight">
            Vende tu casa con confianza
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Elige vender acompañado por un agente inmobiliario asociado en tu distrito o publicar directamente como propietario.
          </p>
          <button
            type="button"
            onClick={() => agentesRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="mt-6 bg-[#006aff] hover:bg-blue-700 text-white font-bold text-sm px-6 py-3 rounded-lg transition cursor-pointer"
          >
            ↓ Explore sus opciones
          </button>
        </div>

        <div className="lg:col-span-6">
          <img
            src="/APP-Inmobiliaria-en-Surco.jpg"
            alt="Asesora inmobiliaria presentando opciones de venta"
            className="w-full h-80 object-cover rounded-2xl border border-slate-200 shadow-sm"
          />
        </div>
      </section>

      <section className="bg-emerald-900 text-white py-14 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-extrabold text-center max-w-2xl mx-auto">
            Vende con un agente asociado
          </h2>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white text-slate-900 rounded-2xl p-8 text-center shadow-sm">
              <h3 className="text-xl font-extrabold">Presentación destacada</h3>
              <p className="mt-2 text-sm text-slate-600">
                Publicación con fotografías de alta calidad, recorridos virtuales y posicionamiento en el catálogo interactivo.
              </p>
            </div>
            <div className="bg-white text-slate-900 rounded-2xl p-8 text-center shadow-sm">
              <h3 className="text-xl font-extrabold">Maximice la visibilidad</h3>
              <p className="mt-2 text-sm text-slate-600">
                Atención de compradores calificados, negociación profesional y acompañamiento legal hasta la firma.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section ref={agentesRef} className="max-w-7xl mx-auto px-6 scroll-mt-24 space-y-8">
        <div className="bg-[#002e50] text-white rounded-2xl p-8 sm:p-10">
          <h2 className="text-3xl font-extrabold">Encuentra tu propio agente</h2>
          <p className="mt-2 text-sm text-slate-200 max-w-2xl">
            Selecciona o escribe el distrito donde se encuentra tu propiedad para ver los agentes asociados disponibles en esa zona.
          </p>

          <div className="mt-5 flex flex-wrap gap-3 max-w-xl">
            <input
              type="text"
              list="zonas-agentes-list"
              value={zonaFiltro}
              onChange={(e) => setZonaFiltro(e.target.value)}
              placeholder="Escribe o elige un distrito..."
              className="flex-1 min-w-[220px] h-11 px-4 rounded-lg bg-white text-slate-900 text-sm focus:outline-none"
            />
            <datalist id="zonas-agentes-list">
              {zonasDisponibles.map((z) => (
                <option key={z} value={z} />
              ))}
            </datalist>
            <Link
              href={
                zonaFiltro.trim()
                  ? `/agentes?zona=${encodeURIComponent(zonaFiltro.trim())}`
                  : '/agentes'
              }
              className="px-5 h-11 rounded-lg bg-white hover:bg-blue-50 text-[#002e50] text-sm font-bold inline-flex items-center justify-center whitespace-nowrap transition"
            >
              Ver todos los agentes
            </Link>
          </div>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {agentesFiltrados.map((ag) => (
            <div
              key={ag.agente_id}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3.5">
                  {ag.foto ? (
                    <img
                      src={
                        ag.foto.startsWith('http') || ag.foto.startsWith('/')
                          ? ag.foto
                          : `/${ag.foto}`
                      }
                      alt={`${ag.nombre || ''} ${ag.apellido || ''}`.trim()}
                      className="w-14 h-14 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-[#002e50] text-white font-extrabold text-base flex items-center justify-center shrink-0">
                      {`${String(ag.nombre || '').slice(0, 1)}${String(ag.apellido || '').slice(0, 1)}`.toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {ag.nombre} {ag.apellido}
                    </h3>
                    {ag.especialidad && (
                      <p className="text-xs font-semibold text-[#006aff] mt-0.5">{ag.especialidad}</p>
                    )}
                  </div>
                </div>
                {ag.zona_servicio && (
                  <p className="text-xs text-slate-600 mt-3">Zona: {ag.zona_servicio}</p>
                )}
                {ag.licencia && (
                  <p className="text-xs text-slate-500 mt-1">Licencia: {ag.licencia}</p>
                )}
                {(ag.descripcion || ag.perfil_publico) && (
                  <p className="text-xs text-slate-600 mt-3 line-clamp-3">
                    {ag.descripcion || ag.perfil_publico}
                  </p>
                )}
              </div>


              <button
                type="button"
                onClick={() => {
                  setAgenteSeleccionado(ag);
                  setMensajeAgente('');
                }}
                className="mt-5 w-full border border-[#006aff] text-[#006aff] hover:bg-blue-50 font-bold text-sm py-2.5 rounded-lg transition cursor-pointer"
              >
                Contactar a {ag.nombre}
              </button>
            </div>
          ))}
        </div>

        {agenteSeleccionado && (
          <form
          onSubmit={enviarSolicitudAgente}
          className="bg-white border border-[#006aff] rounded-2xl p-6 shadow-sm max-w-2xl"
        >
          <LogoFormulario />

          <div className="flex items-center justify-between gap-2 mb-4">


              <h3 className="text-lg font-extrabold text-slate-900">
                Solicitar contacto de {agenteSeleccionado.nombre} {agenteSeleccionado.apellido}
              </h3>
              <button
                type="button"
                onClick={() => setAgenteSeleccionado(null)}
                className="text-sm font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                required
                value={nombreInteresado}
                onChange={(e) => setNombreInteresado(e.target.value)}
                placeholder="Nombre"
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                type="text"
                value={apellidoInteresado}
                onChange={(e) => setApellidoInteresado(e.target.value)}
                placeholder="Apellidos"
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                type="email"
                required
                value={correoInteresado}
                onChange={(e) => setCorreoInteresado(e.target.value)}
                placeholder="Correo electrónico"
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                type="tel"
                required
                value={telefonoInteresado}
                onChange={(e) => setTelefonoInteresado(e.target.value)}
                placeholder="Teléfono / WhatsApp"
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
            </div>

            {mensajeAgente && (
              <p className="mt-3 text-xs font-semibold text-[#006aff]">{mensajeAgente}</p>
            )}

            <button
              type="submit"
              disabled={enviandoAgente}
              className="mt-4 bg-[#006aff] hover:bg-blue-700 text-white font-bold text-sm px-5 py-2.5 rounded-lg transition cursor-pointer"
            >
              {enviandoAgente ? 'Enviando...' : 'Enviar solicitud al agente'}
            </button>
          </form>
        )}
      </section>

      <section ref={propietarioRef} className="max-w-7xl mx-auto px-6 space-y-8">
        <div className="bg-[#002e50] text-white rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-3xl font-extrabold">Vende tu casa tú mismo</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
              <li>✓ Llega a compradores interesados publicando directamente tu inmueble.</li>
              <li>✓ Gestiona visitas, coordinación y negociación bajo tu propio criterio.</li>
              <li>✓ Crea tu cuenta de propietario para administrar tu publicación.</li>
            </ul>
          </div>

          <form
            onSubmit={registrarPropietario}
            className="lg:col-span-7 bg-white text-slate-900 rounded-2xl p-6 shadow-sm"
          >
            <LogoFormulario />

            <h3 className="text-lg font-extrabold text-center">Propietario que quiere vender</h3>


            <p className="text-xs text-slate-600 mt-1">
              Registra tus datos para habilitar tu cuenta con perfil de propietario.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs">
              <input
                type="text"
                required
                value={nombreProp}
                onChange={(e) => setNombreProp(e.target.value)}
                placeholder="Nombre *"
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                type="text"
                value={apellidoProp}
                onChange={(e) => setApellidoProp(e.target.value)}
                placeholder="Apellido"
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                type="email"
                required
                value={correoProp}
                onChange={(e) => setCorreoProp(e.target.value)}
                placeholder="Correo electrónico *"
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                type="tel"
                value={telefonoProp}
                onChange={(e) => setTelefonoProp(e.target.value)}
                placeholder="Teléfono / WhatsApp"
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                type="text"
                value={direccionProp}
                onChange={(e) => setDireccionProp(e.target.value)}
                placeholder="Dirección del inmueble"
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
              <input
                type="password"
                required
                minLength={6}
                value={passwordProp}
                onChange={(e) => setPasswordProp(e.target.value)}
                placeholder="Contraseña (mínimo 6 caracteres) *"
                className="h-10 px-3 rounded-lg border border-slate-300"
              />
            </div>

            {mensajeProp && (
              <p className="mt-3 text-xs font-semibold text-[#006aff]">{mensajeProp}</p>
            )}

            <button
              type="submit"
              disabled={enviandoProp}
              className="mt-5 w-full bg-[#006aff] hover:bg-blue-700 text-white font-bold text-sm py-3 rounded-lg transition cursor-pointer"
            >
              {enviandoProp ? 'Registrando...' : 'Enviar solicitud de registro'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
