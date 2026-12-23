'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import LogoFormulario from '@/components/ui/LogoFormulario';


const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://' + 'https://cloudinary.com' + '/obw6ciov/image/upload/';
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_uNtOayIxxDaxozSL4uA7Qw_j8adfYS1';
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
      (payload.zona_servicio ? `- Distrito principal: ${payload.zona_servicio}\n` : '') +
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

export default function SociosClient() {

  const [perfilActivo, setPerfilActivo] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const rolUrl = params.get('rol');
    if (rolUrl) {
      const encontrado = PERFILES_SOCIOS.find((p) => p.id === rolUrl);
      if (encontrado) {
        setPerfilActivo(encontrado);
      }
    }
  }, []);

  const [planesB2B, setPlanesB2B] = useState([]);
  const [planFundador, setPlanFundador] = useState(null);
  const [cargandoPlanes, setCargandoPlanes] = useState(true);

  const [paisSel, setPaisSel] = useState('PE');
  const [departamentos, setDepartamentos] = useState([]);
  const [provincias, setProvincias] = useState([]);
  const [distritos, setDistritos] = useState([]);

  const [depIdSel, setDepIdSel] = useState('');
  const [provIdSel, setProvIdSel] = useState('');
  const [distritoIdSel, setDistritoIdSel] = useState('');

  useEffect(() => {
    let activo = true;
    async function cargarPlanesB2B() {
      try {
        const { data } = await supabase
          .from('lov_planes')
          .select('plan_id, nombre_plan, descripcion, precio_mensual, dias_duracion, max_avisos, max_destacados, vigente')
          .eq('vigente', 'si')
          .order('precio_mensual', { ascending: true });

        if (!activo) return;
        const lista = data || [];
        setPlanesB2B(lista.filter((p) => String(p.plan_id).startsWith('B2B_')));
        setPlanFundador(lista.find((p) => p.plan_id === 'SOCIO_FUNDADOR_60D') || null);
      } catch (err) {
        console.error('Error cargando planes B2B:', err.message);
      } finally {
        if (activo) setCargandoPlanes(false);
      }
    }
    cargarPlanesB2B();
    return () => { activo = false; };
  }, []);

  useEffect(() => {
    let activo = true;
    async function cargarDepartamentos() {
      setDepartamentos([]);
      setDepIdSel('');
      setProvincias([]);
      setProvIdSel('');
      setDistritos([]);
      setDistritoIdSel('');

      if (!paisSel) return;
      const { data } = await supabase
        .from('ubicaciones_territoriales')
        .select('id, nombre')
        .eq('pais_iso', paisSel)
        .eq('nivel_jerarquia', 1)
        .order('nombre', { ascending: true });

      if (activo) setDepartamentos(data || []);
    }
    cargarDepartamentos();
    return () => { activo = false; };
  }, [paisSel]);

  useEffect(() => {
    let activo = true;
    async function cargarProvincias() {
      setProvincias([]);
      setProvIdSel('');
      setDistritos([]);
      setDistritoIdSel('');

      if (!depIdSel) return;
      const { data } = await supabase
        .from('ubicaciones_territoriales')
        .select('id, nombre')
        .eq('parent_id', Number(depIdSel))
        .eq('nivel_jerarquia', 2)
        .order('nombre', { ascending: true });

      if (activo) setProvincias(data || []);
    }
    cargarProvincias();
    return () => { activo = false; };
  }, [depIdSel]);

  useEffect(() => {
    let activo = true;
    async function cargarDistritos() {
      setDistritos([]);
      setDistritoIdSel('');

      if (!provIdSel) return;
      const { data } = await supabase
        .from('ubicaciones_territoriales')
        .select('id, nombre, zona_inmobiliaria')
        .eq('parent_id', Number(provIdSel))
        .eq('nivel_jerarquia', 3)
        .order('nombre', { ascending: true });

      if (activo) setDistritos(data || []);
    }
    cargarDistritos();
    return () => { activo = false; };
  }, [provIdSel]);

  const tablaComparativaB2B = useMemo(() => {
    return planesB2B.map((plan) => {
      const precioNormal = Number(plan.precio_mensual || 0);
      return {
        ...plan,
        precioNormal,
        precioMercadoTradicional: precioNormal * 2,
        precioSocioFundador: precioNormal * 0.5,
      };
    });
  }, [planesB2B]);

  function abrirRegistroPerfil(idPerfil) {
    const encontrado = PERFILES_SOCIOS.find((p) => p.id === idPerfil);
    if (encontrado) {
      setPaisSel('PE');
      setDepIdSel('');
      setProvIdSel('');
      setDistritoIdSel('');
      setPerfilActivo(encontrado);
    }
  }

  async function manejarEnvioSolicitud(e) {
    e.preventDefault();
    if (!perfilActivo) return;

    setEnviando(true);
    try {
      const formData = new FormData(e.currentTarget);
      const payload = Object.fromEntries(formData.entries());
      payload.tipo_socio = perfilActivo.id;

      const { data: sessionData } = await supabase.auth.getUser();
      payload.creado_por = sessionData?.user?.email || null;

      if (perfilActivo.id === 'agente' || perfilActivo.id === 'constructor') {
        if (!distritoIdSel) {
          throw new Error(
            perfilActivo.id === 'agente'
              ? 'Debes seleccionar el distrito donde mejor operas.'
              : 'Debes seleccionar el distrito principal de la constructora.'
          );
        }
        const distritoObj = distritos.find((d) => String(d.id) === String(distritoIdSel));
        payload.ubicacion_id = Number(distritoIdSel);
        payload.zona_servicio = distritoObj ? distritoObj.nombre : null;
      }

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

      <section className="bg-gradient-to-br from-[#002e50] via-[#003b66] to-[#00529b] text-white py-14 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <span className="inline-block bg-[#ffb91d] text-[#002e50] text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
              PARA AGENTES MVCS, INMOBILIARIAS Y DESARROLLADORES
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
              Publica tu cartera en Lima pagando 50% menos que en los portales tradicionales
            </h1>
            <p className="text-slate-200 text-base sm:text-lg mt-4 leading-relaxed">
              Sin contratos anuales forzosos, sin subidas arbitrarias de tarifa y con{' '}
              <strong>cero fuga de clientes</strong>: en cada ficha de tu propiedad solo aparecen tus datos de contacto directo.
            </p>
            <div className="mt-7 flex flex-wrap gap-3.5">
              <button
                type="button"
                onClick={() => abrirRegistroPerfil('agente')}
                className="bg-[#ffb91d] hover:bg-amber-400 text-[#002e50] font-extrabold px-6 py-4 rounded-xl text-sm sm:text-base shadow-lg transition cursor-pointer"
              >
                Soy Agente MVCS · Postular
              </button>
              <button
                type="button"
                onClick={() => abrirRegistroPerfil('constructor')}
                className="bg-[#006aff] hover:bg-blue-500 text-white font-extrabold px-6 py-4 rounded-xl text-sm sm:text-base shadow-lg transition cursor-pointer"
              >
                Soy Constructor / Desarrollador
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white text-slate-900 rounded-2xl p-6 sm:p-7 shadow-2xl border border-slate-200">
            <span className="bg-amber-100 text-amber-800 text-[11px] font-extrabold uppercase px-2.5 py-1 rounded">
              BENEFICIOS EXCLUSIVOS DE SOCIO
            </span>
            <h2 className="text-xl font-extrabold text-[#002e50] mt-2 mb-4">
              Diseñado para ayudarte a cerrar ventas más rápido
            </h2>
            <ul className="space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-extrabold">✓</span>
                <span>
                  <strong>50% de ahorro real:</strong> Tarifas desde S/ 242/mes frente a los S/ 484–S/ 950+ de Urbania/Adondevivir.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-extrabold">✓</span>
                <span>
                  <strong>Cero fuga de leads:</strong> No mostramos avisos de la competencia debajo de tu inmueble ni cobramos por contacto.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-extrabold">✓</span>
                <span>
                  <strong>Simulador Hipotecario SBS/BCRP + Zestimate:</strong> Tu comprador calcula su cuota mensual en tu misma ficha.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-6 py-12">
        {!cargandoPlanes && tablaComparativaB2B.length > 0 && (
          <div className="mb-14">
            <div className="text-center max-w-3xl mx-auto mb-8">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#006aff]">
                TARIFARIO TRANSPARENTE B2B (SIN CONTRATOS FORZOSOS)
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#002e50] mt-1">
                Compara nuestro ahorro del 50% frente a los portales tradicionales
              </h2>
              {planFundador && (
                <p className="mt-3 inline-block bg-amber-100 border border-amber-300 text-amber-950 text-xs sm:text-sm font-bold px-4 py-2 rounded-xl">
                  🔥 Oferta Lanzamiento Socio Fundador (Primeros 20 Agentes MVCS): {planFundador.dias_duracion} días GRATIS + 50% de descuento vitalicio congelado.
                </p>
              )}
            </div>

            <div className="overflow-x-auto bg-white border border-slate-200 rounded-2xl shadow-sm">
              <table className="w-full text-left text-sm border-collapse min-w-[780px]">
                <thead className="bg-[#002e50] text-white">
                  <tr>
                    <th className="py-4 px-5 font-bold">Plan Profesional</th>
                    <th className="py-4 px-5 font-bold">Capacidad Mensual</th>
                    <th className="py-4 px-5 font-bold">Portales Tradicionales</th>
                    <th className="py-4 px-5 font-bold">Nuestra Tarifa (-50%)</th>
                    <th className="py-4 px-5 font-bold text-[#ffb91d]">Tarifa Socio Fundador</th>
                    <th className="py-4 px-5 font-bold text-center">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {tablaComparativaB2B.map((plan) => (
                    <tr key={plan.plan_id} className="hover:bg-slate-50">
                      <td className="py-4 px-5">
                        <strong className="text-[#002e50] block">{plan.nombre_plan}</strong>
                        <span className="text-xs text-slate-500">{plan.descripcion}</span>
                      </td>
                      <td className="py-4 px-5 text-slate-700 font-semibold">
                        {plan.max_avisos} avisos ({plan.max_destacados} destacados)
                      </td>
                      <td className="py-4 px-5 text-slate-400 line-through font-semibold">
                        S/ {plan.precioMercadoTradicional.toLocaleString('es-PE', { minimumFractionDigits: 2 })} / mes
                      </td>
                      <td className="py-4 px-5 font-extrabold text-slate-900 text-base">
                        S/ {plan.precioNormal.toLocaleString('es-PE', { minimumFractionDigits: 2 })} / mes
                      </td>
                      <td className="py-4 px-5 font-extrabold text-emerald-700 text-base">
                        S/ {plan.precioSocioFundador.toLocaleString('es-PE', { minimumFractionDigits: 2 })} / mes
                      </td>
                      <td className="py-4 px-5 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            abrirRegistroPerfil(plan.plan_id === 'B2B_CORP_1440' ? 'constructor' : 'agente')
                          }
                          className="bg-[#006aff] hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg transition cursor-pointer"
                        >
                          Elegir Plan
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

<div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#002e50] leading-tight">
            Selecciona tu perfil para postular como socio comercial
          </h2>
          <p className="text-slate-600 text-base sm:text-lg mt-3">
            Nuestro equipo validará tus datos para habilitar tu cuenta en la plataforma.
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
                  onClick={() => abrirRegistroPerfil(perfil.id)}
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

            <LogoFormulario />

            <h3 className="text-xl font-extrabold text-[#002e50] text-center">{perfilActivo.titulo}</h3>
            <p className="text-xs text-slate-500 text-center mt-1 mb-4">{perfilActivo.descripcion}</p>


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
              {(perfilActivo.id === 'agente' || perfilActivo.id === 'constructor') && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 text-xs block mb-1">País *</label>
                      <select
                        value={paisSel}
                        onChange={(e) => setPaisSel(e.target.value)}
                        required
                        className="w-full h-10 border border-slate-300 rounded-lg px-3 bg-white"
                      >
                        <option value="PE">Perú</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 text-xs block mb-1">Departamento *</label>
                      <select
                        value={depIdSel}
                        onChange={(e) => setDepIdSel(e.target.value)}
                        required
                        className="w-full h-10 border border-slate-300 rounded-lg px-3 bg-white"
                      >
                        <option value="">Selecciona departamento...</option>
                        {departamentos.map((dep) => (
                          <option key={dep.id} value={dep.id}>
                            {dep.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 text-xs block mb-1">Provincia *</label>
                      <select
                        value={provIdSel}
                        onChange={(e) => setProvIdSel(e.target.value)}
                        required
                        disabled={!depIdSel}
                        className="w-full h-10 border border-slate-300 rounded-lg px-3 bg-white disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        <option value="">
                          {depIdSel ? 'Selecciona provincia...' : 'Primero elige departamento'}
                        </option>
                        {provincias.map((prov) => (
                          <option key={prov.id} value={prov.id}>
                            {prov.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 text-xs block mb-1">
                        {perfilActivo.id === 'agente' ? 'Distrito donde mejor operas *' : 'Distrito principal *'}
                      </label>
                      <select
                        name="ubicacion_id"
                        value={distritoIdSel}
                        onChange={(e) => setDistritoIdSel(e.target.value)}
                        required
                        disabled={!provIdSel}
                        className="w-full h-10 border border-slate-300 rounded-lg px-3 bg-white disabled:bg-slate-100 disabled:text-slate-400"
                      >
                        <option value="">
                          {provIdSel ? 'Selecciona distrito...' : 'Primero elige provincia'}
                        </option>
                        {distritos.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.nombre} {d.zona_inmobiliaria ? `(${d.zona_inmobiliaria})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 text-xs block mb-1">
                        {perfilActivo.id === 'agente' ? 'Dirección (Oficina o domicilio)' : 'Dirección de la empresa *'}
                      </label>
                      <input
                        type="text"
                        name="direccion"
                        required={perfilActivo.id === 'constructor'}
                        placeholder="Ej. Av. El Polo 405, Of. 302"
                        className="w-full h-10 border border-slate-300 rounded-lg px-3 bg-white"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 text-xs block mb-1">Referencia</label>
                      <input
                        type="text"
                        name="referencia"
                        placeholder="Ej. Frente al C.C. El Polo"
                        className="w-full h-10 border border-slate-300 rounded-lg px-3 bg-white"
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-snug">
                    {perfilActivo.id === 'agente'
                      ? 'Este será el distrito principal donde te asignaremos oportunidades de negocio si activas el servicio de Agente Socio.'
                      : 'Ubicación principal de la constructora. Se creará automáticamente tu perfil de representante Desarrollador.'}
                  </p>
                </div>
              )}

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
