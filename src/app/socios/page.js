'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://supabase.co';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_uNtOayIxxDaxozSL4uA7Qw_j8adfYS1';
const CORREO_ALERTA_ADMIN = 'orlandopena11@yahoo.com';

const PERFILES_SOCIOS = [
  {
    id: 'agente',
    titulo: 'Soy un agente o corredor',
    descripcion: 'Recibe prospectos calificados y gestiona tu cartera de propiedades en venta y alquiler.',
    imagen: 'https://res.cloudinary.com/obw6ciov/image/upload/v1794453428/agenteInmobiliario_zqqnbq.jpg',
    camposExtra: [
      { name: 'licencia', label: 'Código de Agente Inmobiliario (MVCS)', type: 'text', required: true, placeholder: 'Ej. PN-12345' },
      { name: 'especialidad', label: 'Especialidad', type: 'select', options: ['Residencial', 'Comercial', 'Terrenos', 'Lujo'], required: true },
      { name: 'zona_servicio', label: 'Distritos donde operas', type: 'text', required: true, placeholder: 'Ej. Surco, Miraflores, San Borja' },
    ],
  },
  {
    id: 'propietario_venta',
    titulo: 'Propietario que quiere vender',
    descripcion: 'Publica tu inmueble directamente y conéctate con compradores interesados en la zona.',
    imagen: 'https://res.cloudinary.com/obw6ciov/image/upload/v1794453427/propietario_ebgh3z.jpg',
    camposExtra: [],
  },
  {
    id: 'propietario_alquiler',
    titulo: 'Propietario que quiere alquilar',
    descripcion: 'Oferta tus propiedades en alquiler y gestiona tus solicitudes de visita.',
    imagen: 'https://res.cloudinary.com/obw6ciov/image/upload/v1794453427/quieroAlquilar_xfcizn.jpg',
    camposExtra: [],
  },
  {
    id: 'constructor',
    titulo: 'Soy un constructor / Inmobiliaria',
    descripcion: 'Promociona tus proyectos inmobiliarios en planos, construcción o entrega inmediata.',
    imagen: 'https://res.cloudinary.com/obw6ciov/image/upload/v1794453427/soyConstructor_hsvg8e.jpg',
    camposExtra: [
      { name: 'nombre_empresa', label: 'Razón Social / Constructora', type: 'text', required: true, placeholder: 'Ej. Constructora Surco S.A.C.' },
      { name: 'ciudad', label: 'Ciudad principal', type: 'text', required: true, placeholder: 'Lima' },
      { name: 'sitio_web', label: 'Sitio Web Corporativo', type: 'url', required: false, placeholder: 'https://...' },
    ],
  },
  {
    id: 'prestamista',
    titulo: 'Soy prestamista o entidad financiera',
    descripcion: 'Ofrece alternativas de crédito hipotecario a clientes que simulan su compra en el portal.',
    imagen: 'https://res.cloudinary.com/obw6ciov/image/upload/v1794453426/entidadFinanciera_m583tr.jpg',
    camposExtra: [
      { name: 'nombre_empresa', label: 'Nombre de la Entidad Financiera', type: 'text', required: true, placeholder: 'Ej. Banco / Financiera' },
      { name: 'ciudad', label: 'Ciudad / Sede', type: 'text', required: true, placeholder: 'Lima' },
      { name: 'sitio_web', label: 'Sitio Web', type: 'url', required: false, placeholder: 'https://...' },
    ],
  },
  {
    id: 'anunciante',
    titulo: 'Soy una marca o anunciante local',
    descripcion: 'Posiciona tus servicios de mudanza, arquitectura, diseño interior o seguros.',
    imagen: 'https://res.cloudinary.com/obw6ciov/image/upload/v1794453425/anunciante_h7cidv.jpg',
    camposExtra: [
      { name: 'nombre_empresa', label: 'Nombre Comercial de la Marca', type: 'text', required: true, placeholder: 'Ej. Mudanzas Express Perú' },
      { name: 'ciudad', label: 'Ciudad', type: 'text', required: true, placeholder: 'Lima' },
      { name: 'sitio_web', label: 'Sitio Web o Red Social', type: 'url', required: false, placeholder: 'https://...' },
    ],
  },
];

async function notificarEquipoComercial(payload, codigoEntidad) {
  try {
    const cuerpo =
      `Nuevo postulante a Socio Comercial registrado en estado PENDIENTE:\n\n` +
      `- Perfil: ${payload.tipo_socio.toUpperCase()}\n` +
      `- Código Asignado: ${codigoEntidad}\n` +
      `- Nombre: ${payload.nombre} ${payload.apellido}\n` +
      `- Correo: ${payload.correo}\n` +
      `- Teléfono: ${payload.telefono}\n` +
      (payload.nombre_empresa ? `- Empresa: ${payload.nombre_empresa}\n` : '') +
      (payload.licencia ? `- Licencia MVCS: ${payload.licencia}\n` : '') +
      `\nPor favor, contáctalo para validar sus datos y cambiar su estado a ACTIVO desde el panel administrativo.`;

    await fetch(`${SUPABASE_URL}/functions/v1/enviar-correo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        destinatario: CORREO_ALERTA_ADMIN,
        asunto: `Nuevo Socio Potencial (${payload.tipo_socio}): ${payload.nombre} ${payload.apellido}`,
        mensaje: cuerpo,
      }),
    });
  } catch (err) {
    console.warn('No se pudo enviar alerta al administrador:', err.message);
  }
}

export default function SociosPage() {
    const [perfilActivo, setPerfilActivo] = useState(null);
    const [enviando, setEnviando] = useState(false);
  
    async function manejarEnvioSolicitud(e) {
      e.preventDefault();
      if (!perfilActivo) return;
  
      setEnviando(true);
      try {
        const formData = new FormData(e.currentTarget);
        const payload = Object.fromEntries(formData.entries());
        payload.tipo_socio = perfilActivo.id;
  
        const { data, error } = await supabase.rpc('registrar_socio_potencial', {
          p_datos: payload,
        });
  
        if (error) throw new Error(error.message);
        if (!data || !data.exito) throw new Error(data?.error || 'No se pudo procesar el registro.');
  
        await supabase.auth.signInWithOtp({
          email: String(payload.correo || '').trim().toLowerCase(),
          options: {
            emailRedirectTo: `${window.location.origin}/login`,
          },
        });
  
        await notificarEquipoComercial(payload, data.codigo_entidad);
  
        alert('¡Solicitud enviada con éxito! Revisa tu correo electrónico para confirmar tu dirección. Un asesor de nuestro equipo se comunicará contigo pronto para activar tu cuenta.');
        setPerfilActivo(null);
      } catch (err) {
        alert('Error al registrar solicitud: ' + err.message);
      } finally {
        setEnviando(false);
      }
    }
  
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#002e50] text-white px-6 py-4 flex items-center justify-between sticky top-0 z-30 shadow-md">
        <Link
          href="/"
          className="text-white hover:text-[#ffb91d] text-sm font-bold flex items-center gap-2 transition"
        >
          ← Volver al Buscador de Propiedades
        </Link>
        <span className="text-[#ffb91d] font-extrabold text-xs sm:text-sm tracking-wider uppercase">
          PROGRAMA DE SOCIOS
        </span>
      </header>
  
      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#002e50] leading-tight">
            Impulsa tu negocio inmobiliario con nosotros
          </h1>
          <p className="text-slate-600 text-base sm:text-lg mt-3">
            Selecciona tu perfil para postular como socio comercial. Nuestro equipo validará tus datos para habilitar tu cuenta.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {PERFILES_SOCIOS.map((perfil) => (
            <article
              key={perfil.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
            >
              <img
                src={perfil.imagen}
                alt={perfil.titulo}
                className="w-full h-52 object-cover"
                loading="lazy"
              />
              <div className="p-6 flex-1 flex flex-col justify-between text-center">
                <div>
                  <h2 className="text-xl font-extrabold text-[#002e50] leading-snug">{perfil.titulo}</h2>
                  <p className="text-base text-slate-600 mt-3 leading-relaxed">{perfil.descripcion}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPerfilActivo(perfil)}
                  className="mt-6 w-full bg-[#006aff] hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg text-base transition cursor-pointer"
                >
                  ¡Empieza!
                </button>
              </div>
            </article>
          ))}
        </div>
      </main>

        {perfilActivo && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPerfilActivo(null);
          }}
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setPerfilActivo(null)}
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-900 font-bold text-lg cursor-pointer"
            >
              ✕
            </button>

            <h3 className="text-xl font-extrabold text-[#002e50] pr-6">{perfilActivo.titulo}</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">{perfilActivo.descripcion}</p>

            <form onSubmit={manejarEnvioSolicitud} className="flex flex-col gap-3.5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 text-xs block mb-1">Nombre *</label>
                  <input
                    type="text"
                    name="nombre"
                    required
                    placeholder="Ej. Carlos"
                    className="w-full h-10 border border-slate-300 rounded-lg px-3"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 text-xs block mb-1">Apellido *</label>
                  <input
                    type="text"
                    name="apellido"
                    required
                    placeholder="Ej. Mendoza"
                    className="w-full h-10 border border-slate-300 rounded-lg px-3"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 text-xs block mb-1">Correo Electrónico *</label>
                <input
                  type="email"
                  name="correo"
                  required
                  placeholder="correo@ejemplo.com"
                  className="w-full h-10 border border-slate-300 rounded-lg px-3"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 text-xs block mb-1">Teléfono / WhatsApp *</label>
                <input
                  type="tel"
                  name="telefono"
                  required
                  placeholder="Ej. 999 888 777"
                  className="w-full h-10 border border-slate-300 rounded-lg px-3"
                />
              </div>

              {perfilActivo.camposExtra.map((campo) => (
                <div key={campo.name}>
                  <label className="font-bold text-slate-700 text-xs block mb-1">
                    {campo.label} {campo.required ? '*' : ''}
                  </label>
                  {campo.type === 'select' ? (
                    <select
                      name={campo.name}
                      required={campo.required}
                      className="w-full h-10 border border-slate-300 rounded-lg px-3 bg-white"
                    >
                      {campo.options.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={campo.type}
                      name={campo.name}
                      required={campo.required}
                      placeholder={campo.placeholder || ''}
                      className="w-full h-10 border border-slate-300 rounded-lg px-3"
                    />
                  )}
                </div>
              ))}

              <button
                type="submit"
                disabled={enviando}
                className="w-full mt-2 bg-[#006aff] hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition cursor-pointer"
              >
                {enviando ? 'Enviando solicitud...' : 'Enviar solicitud de registro'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

