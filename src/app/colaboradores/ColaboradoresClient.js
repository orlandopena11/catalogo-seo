'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import LogoFormulario from '@/components/ui/LogoFormulario';


const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://' + 'supabase' + '.' + 'co';
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_uNtOayIxxDaxozSL4uA7Qw_j8adfYS1';
const CORREO_ALERTA_ADMIN = 'orlandopena11@yahoo.com';


async function notificarEquipoComercial(payload, codigoEntidad, distritoNombre) {
  try {
    const cuerpo =
      `Nuevo postulante a COLABORADOR DE CAMPO (Rol 12) registrado en estado PENDIENTE:\n\n` +
      `- Código Asignado: ${codigoEntidad}\n` +
      `- Nombre: ${payload.nombre} ${payload.apellido}\n` +
      `- Correo: ${payload.correo}\n` +
      `- Teléfono / WhatsApp: ${payload.telefono}\n` +
      `- Distrito de Operación: ${distritoNombre || payload.codigo_ubigeo_id_fk || 'No especificado'}\n` +
      `- Documento / RUC: ${payload.referencia || 'Por validar'}\n` +
      `- Dirección referencial: ${payload.direccion || 'No indicada'}\n\n` +
      `Por favor, contáctalo para validar su equipo móvil y habilitar su cuenta en el panel administrativo.`;

    await fetch(`${SUPABASE_URL}/functions/v1/enviar-correo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        destinatario: CORREO_ALERTA_ADMIN,
        asunto: `Nuevo Postulante Colaborador (${codigoEntidad}): ${payload.nombre} ${payload.apellido}`,
        mensaje: cuerpo,
      }),
    });
  } catch (err) {
    console.warn('No se pudo enviar alerta al administrador:', err.message);
  }
}

export default function ColaboradoresClient() {

    const [planes, setPlanes] = useState([]);
    const [config, setConfig] = useState({});
    const [paisSel, setPaisSel] = useState('PE');
    const [departamentos, setDepartamentos] = useState([]);
    const [provincias, setProvincias] = useState([]);
    const [distritos, setDistritos] = useState([]);
    const [deptoIdSel, setDeptoIdSel] = useState('');
    const [provIdSel, setProvIdSel] = useState('');
    const [ubigeoDistritoSel, setUbigeoDistritoSel] = useState('');
    const [cargandoDatos, setCargandoDatos] = useState(true);
  
  
    const [simExpress, setSimExpress] = useState(8);
    const [simDestacados, setSimDestacados] = useState(2);
    const [simDiagnosticos, setSimDiagnosticos] = useState(2);
    const [simVentasTrimestre, setSimVentasTrimestre] = useState(1);
  
    const [modalPostulacion, setModalPostulacion] = useState(false);
    const [enviando, setEnviando] = useState(false);
    const [registroExitoso, setRegistroExitoso] = useState(null);
  
    useEffect(() => {
      let activo = true;
  
      async function cargarParametros() {
        try {
          const [{ data: dataPlanes }, { data: dataConfig }, { data: dataUbicaciones }] = await Promise.all([
            supabase
              .from('lov_planes')
              .select('plan_id, nombre_plan, descripcion, precio_mensual, dias_duracion, max_avisos, max_destacados, vigente')
              .eq('vigente', 'si')
              .order('precio_mensual', { ascending: true }),
            supabase
              .from('configuracion_sistema')
              .select('clave, valor'),
              supabase
              .from('ubicaciones_territoriales')
              .select('id, nombre, codigo_oficial')
              .eq('pais_iso', paisSel)
              .eq('nivel_jerarquia', 1)
              .order('nombre', { ascending: true }),
          ]);
  
          if (!activo) return;
  
          setPlanes(dataPlanes || []);
  
          const mapaCfg = {};
          (dataConfig || []).forEach((item) => {
            mapaCfg[item.clave] = Number(item.valor);
          });
          setConfig(mapaCfg);
  
          setDepartamentos(dataUbicaciones || []);
        } catch (err) {
          console.error('Error cargando parámetros de colaboradores:', err.message);
        } finally {
          if (activo) setCargandoDatos(false);
        }
      }
  
      cargarParametros();
      return () => {
        activo = false;
      };
    }, [paisSel]);
  
    async function manejarCambioDepto(nuevoDeptoId) {
      setDeptoIdSel(nuevoDeptoId);
      setProvIdSel('');
      setUbigeoDistritoSel('');
      setProvincias([]);
      setDistritos([]);
      if (!nuevoDeptoId) return;
  
      const { data } = await supabase
        .from('ubicaciones_territoriales')
        .select('id, nombre, codigo_oficial')
        .eq('pais_iso', paisSel)
        .eq('nivel_jerarquia', 2)
        .eq('parent_id', Number(nuevoDeptoId))
        .order('nombre', { ascending: true });
  
      setProvincias(data || []);
    }
  
    async function manejarCambioProvincia(nuevaProvId) {
      setProvIdSel(nuevaProvId);
      setUbigeoDistritoSel('');
      setDistritos([]);
      if (!nuevaProvId) return;
  
      const { data } = await supabase
        .from('ubicaciones_territoriales')
        .select('id, nombre, codigo_oficial, zona_inmobiliaria')
        .eq('pais_iso', paisSel)
        .eq('nivel_jerarquia', 3)
        .eq('parent_id', Number(nuevaProvId))
        .order('nombre', { ascending: true });
  
      setDistritos(data || []);
    }
  
  

    const parametros = useMemo(() => {
        const planExpress = planes.find((p) => p.plan_id === 'EXPRESS_59_60D');
        const planEstandar = planes.find((p) => p.plan_id === 'ESTANDAR_69');
        const planDestacado = planes.find((p) => p.plan_id === 'DESTACADO_119');
    
        const precioExpress = Number(planExpress?.precio_mensual ?? 59);
        const diasExpress = Number(planExpress?.dias_duracion ?? 60);
        const costoDiarioExpress = diasExpress > 0 ? precioExpress / diasExpress : 0.98;
    
        const precioEstandar = Number(planEstandar?.precio_mensual ?? 69);
        const precioDestacado = Number(planDestacado?.precio_mensual ?? 119);
    
        const tarifaDiagnostico = Number(config.tarifa_diagnostico_justiprecio_pen ?? 290);
        const comExpressInicial = Number(config.comision_col_express_inicial_pen ?? 25);
        const pctDestacadoMes1 = Number(config.comision_col_destacado_mes1_pct ?? 0.4);
        const pctRenovacion = Number(config.comision_col_renovacion_pct ?? 0.25);
        const pctDiagBase = Number(config.comision_col_diagnostico_base_pct ?? 0.4);
        const pctDiagAcel = Number(config.comision_col_diagnostico_acel_pct ?? 0.5);
        const pctCorretaje = Number(config.comision_corretaje_exclusivo_pct ?? 0.03);
        const pctVentaBase = Number(config.comision_col_venta_base_pct ?? 0.15);
        const pctVentaAcel = Number(config.comision_col_venta_acel_pct ?? 0.2);
        const tipoCambio = Number(config.tipo_cambio_usd ?? 3.47);
        const fotosObligatorias = Number(config.fotos_obligatorias_captacion ?? 15);
    
        const valorEjemploUsd = 140000;
        const comisionTotalEjemploUsd = valorEjemploUsd * pctCorretaje;
        const gananciaVentaBaseUsd = comisionTotalEjemploUsd * pctVentaBase;
        const gananciaVentaAcelUsd = comisionTotalEjemploUsd * pctVentaAcel;
    
        return {
          precioExpress,
          diasExpress,
          costoDiarioExpress,
          precioEstandar,
          precioDestacado,
          tarifaDiagnostico,
          comExpressInicial,
          comDestacadoMes1Pen: precioDestacado * pctDestacadoMes1,
          comRenovacionEstandarPen: precioEstandar * pctRenovacion,
          comRenovacionDestacadoPen: precioDestacado * pctRenovacion,
          comDiagBasePen: tarifaDiagnostico * pctDiagBase,
          comDiagAcelPen: tarifaDiagnostico * pctDiagAcel,
          pctDestacadoMes1,
          pctRenovacion,
          pctDiagBase,
          pctDiagAcel,
          pctCorretaje,
          pctVentaBase,
          pctVentaAcel,
          tipoCambio,
          fotosObligatorias,
          valorEjemploUsd,
          comisionTotalEjemploUsd,
          gananciaVentaBaseUsd,
          gananciaVentaAcelUsd,
          gananciaVentaBasePen: gananciaVentaBaseUsd * tipoCambio,
          gananciaVentaAcelPen: gananciaVentaAcelUsd * tipoCambio,
        };
      }, [planes, config]);
    
      const resultadoSimulador = useMemo(() => {
        const esAceleradorDiag = simDiagnosticos >= 3;
        const esAceleradorVenta = simVentasTrimestre >= 2;
    
        const ingresoExpress = simExpress * parametros.comExpressInicial;
        const ingresoDestacados = simDestacados * parametros.comDestacadoMes1Pen;
        const tarifaDiagUnit = esAceleradorDiag ? parametros.comDiagAcelPen : parametros.comDiagBasePen;
        const ingresoDiagnosticos = simDiagnosticos * tarifaDiagUnit;
    
        const ventaUnitPen = esAceleradorVenta ? parametros.gananciaVentaAcelPen : parametros.gananciaVentaBasePen;
        const ingresoVentasProrrateoMes = (simVentasTrimestre * ventaUnitPen) / 3;
    
        const totalMensualPen = ingresoExpress + ingresoDestacados + ingresoDiagnosticos + ingresoVentasProrrateoMes;
    
        return {
          esAceleradorDiag,
          esAceleradorVenta,
          ingresoExpress,
          ingresoDestacados,
          ingresoDiagnosticos,
          ingresoVentasProrrateoMes,
          totalMensualPen,
        };
      }, [simExpress, simDestacados, simDiagnosticos, simVentasTrimestre, parametros]);
    

      async function manejarPostulacion(e) {
        e.preventDefault();
        setEnviando(true);
        try {
          const formData = new FormData(e.currentTarget);
          const raw = Object.fromEntries(formData.entries());
    
          const deptoObj = departamentos.find((d) => String(d.id) === String(deptoIdSel));
          const provObj = provincias.find((p) => String(p.id) === String(provIdSel));
          const distritoObj = distritos.find(
            (d) => String(d.codigo_oficial || d.id) === String(raw.codigo_ubigeo_id_fk)
          );
          const rutaUbicacion = [deptoObj?.nombre, provObj?.nombre, distritoObj?.nombre]
            .filter(Boolean)
            .join(' / ');
    
          const payload = {
            tipo_socio: 'colaborador',
            nombre: raw.nombre,
            apellido: raw.apellido,
            correo: raw.correo,
            telefono: raw.telefono,
            codigo_ubigeo_id_fk: raw.codigo_ubigeo_id_fk,
            direccion: raw.direccion,
            referencia: `DNI/RUC: ${raw.documento} | Zona: ${rutaUbicacion || 'Por asignar'} | Equipo: ${raw.modelo_celular || 'Smartphone HD'}`,
          };
    
    
          const { data, error } = await supabase.rpc('registrar_socio_potencial', {
            p_datos: payload,
          });
    
          if (error) throw new Error(error.message);
          if (!data || !data.exito) throw new Error(data?.error || 'No se pudo procesar tu postulación.');
    
          await supabase.auth.signInWithOtp({
            email: String(payload.correo || '').trim().toLowerCase(),
            options: {
              emailRedirectTo: `${window.location.origin}/login`,
            },
          });
    
          await notificarEquipoComercial(payload, data.codigo_entidad, rutaUbicacion || distritoObj?.nombre);

          setRegistroExitoso({
            codigo: data.codigo_entidad,
            nombre: `${payload.nombre} ${payload.apellido}`,
            correo: payload.correo,
          });
          setDeptoIdSel('');
          setProvIdSel('');
          setUbigeoDistritoSel('');
          setProvincias([]);
          setDistritos([]);
          setModalPostulacion(false);
    
        } catch (err) {
          alert('Error al registrar postulación: ' + err.message);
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
              ← Volver al Portal Inmobiliario
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/socios" className="hidden sm:inline text-xs text-slate-200 hover:text-white font-semibold">
                ¿Eres Agente MVCS?
              </Link>
              <button
                type="button"
                onClick={() => setModalPostulacion(true)}
                className="bg-[#ffb91d] hover:bg-amber-400 text-[#002e50] font-extrabold text-xs sm:text-sm px-4 py-2 rounded-lg transition cursor-pointer"
              >
                Postular Ahora
              </button>
            </div>
          </header>
    
          {registroExitoso && (
            <div className="bg-emerald-600 text-white px-6 py-4 shadow-md">
              <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <p className="font-extrabold text-base">
                    ✅ ¡Postulación recibida con éxito! Código: {registroExitoso.codigo}
                  </p>
                  <p className="text-sm text-emerald-100 mt-0.5">
                    Hola <strong>{registroExitoso.nombre}</strong>, hemos enviado un enlace de verificación a{' '}
                    <strong>{registroExitoso.correo}</strong>. Nuestro equipo validará tu zona y se comunicará por WhatsApp para activarte.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRegistroExitoso(null)}
                  className="text-xs underline font-bold shrink-0 cursor-pointer"
                >
                  Cerrar aviso
                </button>
              </div>
            </div>
          )}
    

    <section className="bg-gradient-to-br from-[#002e50] via-[#003c68] to-[#0055a5] text-white py-14 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <span className="inline-block bg-[#ffb91d] text-[#002e50] text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
              RED DE CAPTADORES TERRITORIALES · LIMA
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight">
              Gana ingresos extra caminando por tu distrito, sin horario fijo y cobrando desde la primera semana
            </h1>
            <p className="text-slate-200 text-base sm:text-lg mt-4 leading-relaxed">
              Conversa con propietarios que tienen letreros de <strong>“Se Vende”</strong> en tu zona, toma{' '}
              <strong>{parametros.fotosObligatorias} fotos HD horizontales</strong> con tu celular, regístralas desde tu móvil o casa y gana comisiones inmediatas más porcentajes por cierre de venta.
            </p>
            <div className="mt-7 flex flex-wrap gap-3.5">
              <button
                type="button"
                onClick={() => setModalPostulacion(true)}
                className="bg-[#ffb91d] hover:bg-amber-400 text-[#002e50] font-extrabold px-7 py-4 rounded-xl text-base shadow-lg transition cursor-pointer"
              >
                Quiero ser Colaborador en mi Distrito
              </button>
              <a
                href="#simulador-ingresos"
                className="bg-white/10 hover:bg-white/20 border border-white/30 text-white font-bold px-6 py-4 rounded-xl text-base transition"
              >
                Calcular mis ganancias
              </a>
            </div>
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/15 pt-6 text-center sm:text-left">
              <div>
                <strong className="text-2xl sm:text-3xl font-extrabold text-[#ffb91d] block">
                  S/ {parametros.comExpressInicial.toFixed(0)}
                </strong>
                <span className="text-xs text-slate-300">Por cada aviso Express aprobado</span>
              </div>
              <div>
                <strong className="text-2xl sm:text-3xl font-extrabold text-[#ffb91d] block">
                  Hasta S/ {(parametros.comDiagAcelPen + parametros.comDestacadoMes1Pen).toFixed(0)}
                </strong>
                <span className="text-xs text-slate-300">Por Diagnóstico Justiprecio + Aviso</span>
              </div>
              <div>
                <strong className="text-2xl sm:text-3xl font-extrabold text-[#ffb91d] block">
                  US$ {Math.round(parametros.gananciaVentaAcelUsd).toLocaleString('en-US')}
                </strong>
                <span className="text-xs text-slate-300">Bono por captación vendida (Ej. $140k)</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white text-slate-900 rounded-2xl p-6 sm:p-7 shadow-2xl border border-slate-200">
            <h2 className="text-xl font-extrabold text-[#002e50] mb-3">
              ¿Por qué es tan fácil convencer al propietario?
            </h2>
            <p className="text-sm text-slate-600 mb-4">
              Mientras los portales tradicionales cobran más de S/ 316 al mes y obligan al dueño a hacerlo solo:
            </p>
            <ul className="space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-extrabold">✓</span>
                <span>
                  <strong>Menos de S/ 1.00 al día:</strong> Nuestro Plan Express cuesta{' '}
                  <strong>S/ {parametros.precioExpress.toFixed(0)} por {parametros.diasExpress} días</strong> (S/ {parametros.costoDiarioExpress.toFixed(2)}/día).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-extrabold">✓</span>
                <span>
                  <strong>Servicio presencial incluido:</strong> Tú tomas las {parametros.fotosObligatorias} fotos HD en Drive y subes los datos; el dueño no pierde tiempo frente a la computadora.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-emerald-600 font-extrabold">✓</span>
                <span>
                  <strong>Justiprecio y Escudo Verificado:</strong> Un especialista MVCS valora su propiedad para que salga al precio real y se venda rápido.
                </span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setModalPostulacion(true)}
              className="mt-6 w-full bg-[#006aff] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-sm transition cursor-pointer"
            >
              Registrarme como Colaborador →
            </button>
          </div>
        </div>
      </section>


      <section className="max-w-6xl mx-auto px-6 py-14">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#002e50]">
            Tu trabajo paso a paso (100% claro y sin rodeos)
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-2">
            No necesitas oficina ni experiencia previa como corredor; solo un smartphone con buena cámara y actitud comercial.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
            <span className="w-9 h-9 rounded-lg bg-[#002e50] text-[#ffb91d] font-extrabold flex items-center justify-center mb-4">
              1
            </span>
            <h3 className="font-extrabold text-lg text-[#002e50]">Ubica y conversa</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Recorre tu distrito, identifica casas o departamentos con cartel de venta y presenta nuestro plan desde{' '}
              <strong>S/ {parametros.precioExpress.toFixed(0)} por {parametros.diasExpress} días</strong>.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
            <span className="w-9 h-9 rounded-lg bg-[#002e50] text-[#ffb91d] font-extrabold flex items-center justify-center mb-4">
              2
            </span>
            <h3 className="font-extrabold text-lg text-[#002e50]">
              Toma {parametros.fotosObligatorias} fotos HD
            </h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Captura exactamente <strong>{parametros.fotosObligatorias} fotografías horizontales (16:9 o 4:3)</strong>{' '}
              de fachada, sala, cocina, dormitorios y baños, y súbelas a tu carpeta de <strong>Google Drive</strong>.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
            <span className="w-9 h-9 rounded-lg bg-[#002e50] text-[#ffb91d] font-extrabold flex items-center justify-center mb-4">
              3
            </span>
            <h3 className="font-extrabold text-lg text-[#002e50]">Registra desde tu móvil</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Ingresa desde tu celular o casa los datos del inmueble en la app. Al colocar la{' '}
              <strong>dirección exacta</strong>, el sistema captura automáticamente la <strong>Latitud y Longitud</strong>.
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
            <span className="w-9 h-9 rounded-lg bg-[#002e50] text-[#ffb91d] font-extrabold flex items-center justify-center mb-4">
              4
            </span>
            <h3 className="font-extrabold text-lg text-[#002e50]">Cobra tus comisiones</h3>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              El Administrador valida las {parametros.fotosObligatorias} fotos en Drive, activa el anuncio y te liquida tu comisión esa misma semana previa emisión de tu Recibo por Honorarios (RHE).
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white border-y border-slate-200 py-14 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#006aff]">
              ESQUEMA TRANSPARENTE DE INGRESOS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#002e50] mt-1">
              Tus 4 fuentes de ganancia por cada propietario captado
            </h2>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-2xl shadow-xs">
            <table className="w-full text-left text-sm border-collapse min-w-[760px]">
              <thead className="bg-[#002e50] text-white">
                <tr>
                  <th className="py-4 px-5 font-bold">Servicio Contratado por el Dueño</th>
                  <th className="py-4 px-5 font-bold">Precio al Propietario</th>
                  <th className="py-4 px-5 font-bold">Tu Comisión Inmediata</th>
                  <th className="py-4 px-5 font-bold">Renovación / Bono Extra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-4 px-5">
                    <strong className="text-[#002e50] block">1. Publicación Express (60 días)</strong>
                    <span className="text-xs text-slate-500">
                      {parametros.fotosObligatorias} fotos HD en Drive + GPS automático (S/ {parametros.costoDiarioExpress.toFixed(2)}/día)
                    </span>
                  </td>
                  <td className="py-4 px-5 font-extrabold text-slate-900">
                    S/ {parametros.precioExpress.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-slate-500">(60 días)</span>
                  </td>
                  <td className="py-4 px-5 font-extrabold text-emerald-700 text-base">
                    S/ {parametros.comExpressInicial.toFixed(2)}
                  </td>
                  <td className="py-4 px-5 text-xs text-slate-600">
                    <strong>S/ {parametros.comRenovacionEstandarPen.toFixed(2)}/mes</strong> ({(parametros.pctRenovacion * 100).toFixed(0)}%) desde Mes 3 si renueva a S/ {parametros.precioEstandar.toFixed(0)}
                  </td>
                </tr>

                <tr>
                  <td className="py-4 px-5">
                    <strong className="text-[#002e50] block">2. Publicación Destacada</strong>
                    <span className="text-xs text-slate-500">
                      Primeros puestos en mapa/catálogo + difusión orgánica en redes
                    </span>
                  </td>
                  <td className="py-4 px-5 font-extrabold text-slate-900">
                    S/ {parametros.precioDestacado.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-slate-500">/ mes</span>
                  </td>
                  <td className="py-4 px-5 font-extrabold text-emerald-700 text-base">
                    S/ {parametros.comDestacadoMes1Pen.toFixed(2)}{' '}
                    <span className="text-xs font-semibold">({(parametros.pctDestacadoMes1 * 100).toFixed(0)}%)</span>
                  </td>
                  <td className="py-4 px-5 text-xs text-slate-600">
                    <strong>S/ {parametros.comRenovacionDestacadoPen.toFixed(2)}/mes</strong> ({(parametros.pctRenovacion * 100).toFixed(0)}%) recurrente desde Mes 2
                  </td>
                </tr>

                <tr>
                  <td className="py-4 px-5">
                    <strong className="text-[#002e50] block">3. Diagnóstico Justiprecio + Estudio Legal</strong>
                    <span className="text-xs text-slate-500">
                      Visita técnica de Especialista MVCS + lectura SUNARP + Publicación mensual aparte
                    </span>
                  </td>
                  <td className="py-4 px-5 font-extrabold text-slate-900">
                    S/ {parametros.tarifaDiagnostico.toFixed(2)} + Publicación
                  </td>
                  <td className="py-4 px-5 font-extrabold text-emerald-700 text-base">
                    S/ {parametros.comDiagBasePen.toFixed(0)} a S/ {parametros.comDiagAcelPen.toFixed(0)}
                    <span className="block text-[11px] font-semibold text-slate-500">+ comisión de publicación</span>
                  </td>
                  <td className="py-4 px-5 text-xs text-slate-600">
                    Sube de <strong>{(parametros.pctDiagBase * 100).toFixed(0)}%</strong> a <strong>{(parametros.pctDiagAcel * 100).toFixed(0)}%</strong> al colocar 3+ diagnósticos/mes
                  </td>
                </tr>

                <tr>
                  <td className="py-4 px-5">
                    <strong className="text-[#002e50] block">4. Corretaje Exclusivo (Hasta 6 meses)</strong>
                    <span className="text-xs text-slate-500">
                      Solo captas la oportunidad; el Especialista cierra la venta al Justiprecio
                    </span>
                  </td>
                  <td className="py-4 px-5 font-extrabold text-slate-900">
                    {(parametros.pctCorretaje * 100).toFixed(0)}% al venderse
                  </td>
                  <td className="py-4 px-5 font-extrabold text-emerald-700 text-base">
                    {(parametros.pctVentaBase * 100).toFixed(0)}% a {(parametros.pctVentaAcel * 100).toFixed(0)}% de comisión neta
                  </td>
                  <td className="py-4 px-5 text-xs text-slate-600">
                    <strong>Ej. Propiedad US$ 140,000:</strong> Comisión 3% = US$ {parametros.comisionTotalEjemploUsd.toLocaleString('en-US')} → Ganas{' '}
                    <strong>US$ {parametros.gananciaVentaBaseUsd.toFixed(0)}</strong> (Base) o <strong>US$ {parametros.gananciaVentaAcelUsd.toFixed(0)}</strong> (Acelerador)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>


      <section id="simulador-ingresos" className="max-w-5xl mx-auto px-6 py-14">
        <div className="bg-white border-2 border-[#002e50] rounded-2xl p-6 sm:p-8 shadow-lg">
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 pb-4 mb-6">
            <div>
              <span className="text-xs font-extrabold text-[#006aff] uppercase tracking-wider">
                SIMULADOR EN TIEMPO REAL
              </span>
              <h2 className="text-2xl font-extrabold text-[#002e50]">Proyecta tus ingresos mensuales</h2>
            </div>
            <span className="text-xs font-bold bg-slate-100 text-slate-700 px-3 py-1.5 rounded-full">
              T.C. Referencial: S/ {parametros.tipoCambio.toFixed(2)}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <div className="flex justify-between text-sm font-bold text-slate-800 mb-1">
                  <span>Captaciones Plan Express (S/ {parametros.precioExpress.toFixed(0)}) al mes:</span>
                  <span className="text-[#006aff]">{simExpress} propiedades</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={25}
                  value={simExpress}
                  onChange={(e) => setSimExpress(Number(e.target.value))}
                  className="w-full accent-[#006aff] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm font-bold text-slate-800 mb-1">
                  <span>Avisos Destacados (S/ {parametros.precioDestacado.toFixed(0)}) al mes:</span>
                  <span className="text-[#006aff]">{simDestacados} avisos</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={simDestacados}
                  onChange={(e) => setSimDestacados(Number(e.target.value))}
                  className="w-full accent-[#006aff] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm font-bold text-slate-800 mb-1">
                  <span>Diagnósticos Justiprecio + Legal (S/ {parametros.tarifaDiagnostico.toFixed(0)}) al mes:</span>
                  <span className="text-[#006aff]">
                    {simDiagnosticos} servicios {resultadoSimulador.esAceleradorDiag ? '(50% Acelerador)' : '(40% Base)'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={simDiagnosticos}
                  onChange={(e) => setSimDiagnosticos(Number(e.target.value))}
                  className="w-full accent-[#006aff] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm font-bold text-slate-800 mb-1">
                  <span>Propiedades captadas vendidas en el trimestre (Ej. $140k):</span>
                  <span className="text-[#006aff]">
                    {simVentasTrimestre} {simVentasTrimestre === 1 ? 'venta' : 'ventas'}{' '}
                    {resultadoSimulador.esAceleradorVenta ? '(20% Acelerador)' : '(15% Base)'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  value={simVentasTrimestre}
                  onChange={(e) => setSimVentasTrimestre(Number(e.target.value))}
                  className="w-full accent-[#006aff] cursor-pointer"
                />
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#002e50] text-white rounded-xl p-6 flex flex-col justify-between">
              <div className="space-y-2.5 text-sm border-b border-white/15 pb-4">
                <div className="flex justify-between">
                  <span className="text-slate-300">Por captaciones Express ({simExpress} × S/ {parametros.comExpressInicial.toFixed(0)}):</span>
                  <strong>S/ {resultadoSimulador.ingresoExpress.toFixed(2)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Por avisos Destacados ({simDestacados} × S/ {parametros.comDestacadoMes1Pen.toFixed(2)}):</span>
                  <strong>S/ {resultadoSimulador.ingresoDestacados.toFixed(2)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Por Diagnósticos Justiprecio ({simDiagnosticos}):</span>
                  <strong>S/ {resultadoSimulador.ingresoDiagnosticos.toFixed(2)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Prorrateo mensual por ventas cerradas:</span>
                  <strong>S/ {resultadoSimulador.ingresoVentasProrrateoMes.toFixed(2)}</strong>
                </div>
              </div>

              <div className="pt-4 text-center">
                <span className="text-xs uppercase tracking-wider text-[#ffb91d] font-bold">
                  Ingreso Mensual Estimado
                </span>
                <strong className="text-3xl sm:text-4xl font-extrabold text-white block mt-1">
                  S/ {resultadoSimulador.totalMensualPen.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </strong>
                <button
                  type="button"
                  onClick={() => setModalPostulacion(true)}
                  className="mt-4 w-full bg-[#ffb91d] hover:bg-amber-400 text-[#002e50] font-extrabold py-3.5 rounded-xl text-sm transition cursor-pointer"
                >
                  Postular Ahora y Reservar mi Distrito
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-xs">
          <span className="text-sm font-extrabold uppercase tracking-wider text-[#006aff]">
            PREGUNTAS FRECUENTES · TRABAJO EN LIMA
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#002e50] mt-1.5">
            Resolvemos tus dudas antes de postular
          </h2>

          <div className="mt-7 space-y-6 divide-y divide-slate-200">
            <div className="pt-0">
              <h3 className="font-extrabold text-lg sm:text-xl text-slate-900">
                ¿Necesito experiencia previa o contactos para este trabajo en Lima?
              </h3>
              <p className="text-base sm:text-[17px] text-slate-700 mt-2 leading-relaxed">
                No necesitas experiencia previa ni cartera de contactos. Buscamos jóvenes y personas extrovertidas, con facilidad para conversar con propietarios que tienen carteles de “Se Vende” o “Se Alquila” en su fachada y buen manejo de aplicaciones móviles desde su smartphone.
              </p>
            </div>

            <div className="pt-5">
              <h3 className="font-extrabold text-lg sm:text-xl text-slate-900">
                ¿Qué hago exactamente en campo y qué hace la inmobiliaria?
              </h3>
              <p className="text-base sm:text-[17px] text-slate-700 mt-2 leading-relaxed">
                Tu labor es ágil: ubicas inmuebles en venta o alquiler en tu distrito, conversas cordialmente con el propietario para obtener los datos básicos, tomas {parametros.fotosObligatorias} fotos claras con tu teléfono y subes la información desde nuestra app. Nuestro equipo legal y comercial MVCS se encarga de las visitas, negociación y cierre.
              </p>
            </div>

            <div className="pt-5">
              <h3 className="font-extrabold text-lg sm:text-xl text-slate-900">
                ¿Cuánto se gana y cuándo realizan los pagos?
              </h3>
              <p className="text-base sm:text-[17px] text-slate-700 mt-2 leading-relaxed">
                Los pagos son semanales vía transferencia bancaria contra emisión de Recibo por Honorarios electrónico (RHE). Ganas desde S/ {parametros.comExpressInicial.toFixed(0)} por cada inmueble validado y publicado, más comisiones en dólares por cierre de venta o alquiler.
              </p>
            </div>

            <div className="pt-5">
              <h3 className="font-extrabold text-lg sm:text-xl text-slate-900">
                ¿Es un trabajo con horario fijo o de oficina?
              </h3>
              <p className="text-base sm:text-[17px] text-slate-700 mt-2 leading-relaxed">
                No. Es un trabajo de campo 100% flexible y sin horario fijo: tú organizas tus propios días y horas para recorrer las zonas comerciales y residenciales de Lima.
              </p>
            </div>

            <div className="pt-5">
              <h3 className="font-extrabold text-lg sm:text-xl text-slate-900">
                ¿En qué distritos de Lima puedo captar propiedades?
              </h3>
              <p className="text-base sm:text-[17px] text-slate-700 mt-2 leading-relaxed">
                Puedes trabajar en toda Lima Metropolitana, con alta demanda en Lima Top (Miraflores, San Isidro, Santiago de Surco, La Molina, San Borja, Barranco) y Lima Moderna (Jesús María, Lince, Magdalena del Mar, Pueblo Libre, San Miguel, Surquillo).
              </p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-base font-bold text-slate-800">
              ¿Listo para empezar a generar ingresos semanales en tu distrito?
            </p>
            <button
              type="button"
              onClick={() => setModalPostulacion(true)}
              className="bg-[#006aff] hover:bg-blue-700 text-white font-extrabold text-base px-7 py-3.5 rounded-xl transition cursor-pointer shrink-0"
            >
              Postular Ahora →
            </button>
          </div>
        </div>
      </section>


      {modalPostulacion && (

        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalPostulacion(false);
          }}
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
          <button
              type="button"
              onClick={() => setModalPostulacion(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-900 font-bold text-lg cursor-pointer"
            >
              ✕
            </button>

            <LogoFormulario />

            <div className="text-center">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#006aff]">
                POSTULACIÓN COLABORADOR TERRITORIAL
              </span>
              <h3 className="text-xl font-extrabold text-[#002e50] mt-0.5">
                Completa tus datos para evaluar tu zona
              </h3>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Recibirás un correo de verificación y nos comunicaremos por WhatsApp para asignarte tu carpeta de Drive y credenciales.
              </p>
            </div>


            <form onSubmit={manejarPostulacion} className="flex flex-col gap-3.5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 text-xs block mb-1">Nombre *</label>
                  <input
                    type="text"
                    name="nombre"
                    required
                    placeholder="Ej. Luis"
                    className="w-full h-10 border border-slate-300 rounded-lg px-3"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 text-xs block mb-1">Apellido *</label>
                  <input
                    type="text"
                    name="apellido"
                    required
                    placeholder="Ej. Paredes"
                    className="w-full h-10 border border-slate-300 rounded-lg px-3"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 text-xs block mb-1">DNI / CE / RUC 10 *</label>
                  <input
                    type="text"
                    name="documento"
                    required
                    placeholder="Ej. 10456789012"
                    className="w-full h-10 border border-slate-300 rounded-lg px-3"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 text-xs block mb-1">Celular / WhatsApp *</label>
                  <input
                    type="tel"
                    name="telefono"
                    required
                    placeholder="Ej. 999 888 777"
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

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#002e50] block">
                  Ubicación Territorial donde trabajarás
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 text-xs block mb-1">País *</label>
                    <select
                      value={paisSel}
                      onChange={(e) => {
                        setPaisSel(e.target.value);
                        setDeptoIdSel('');
                        setProvIdSel('');
                        setUbigeoDistritoSel('');
                        setProvincias([]);
                        setDistritos([]);
                      }}
                      className="w-full h-10 border border-slate-300 rounded-lg px-3 bg-white"
                    >
                      <option value="PE">Perú (PE)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 text-xs block mb-1">Departamento *</label>
                    <select
                      value={deptoIdSel}
                      onChange={(e) => manejarCambioDepto(e.target.value)}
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
                      onChange={(e) => manejarCambioProvincia(e.target.value)}
                      required
                      disabled={!deptoIdSel}
                      className="w-full h-10 border border-slate-300 rounded-lg px-3 bg-white disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      <option value="">
                        {deptoIdSel ? 'Selecciona provincia...' : 'Primero elige departamento'}
                      </option>
                      {provincias.map((prov) => (
                        <option key={prov.id} value={prov.id}>
                          {prov.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 text-xs block mb-1">Distrito *</label>
                    <select
                      name="codigo_ubigeo_id_fk"
                      value={ubigeoDistritoSel}
                      onChange={(e) => setUbigeoDistritoSel(e.target.value)}
                      required
                      disabled={!provIdSel}
                      className="w-full h-10 border border-slate-300 rounded-lg px-3 bg-white disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      <option value="">
                        {provIdSel ? 'Selecciona distrito...' : 'Primero elige provincia'}
                      </option>
                      {distritos.map((d) => (
                        <option key={d.id} value={d.codigo_oficial || d.id}>
                          {d.nombre} {d.zona_inmobiliaria ? `(${d.zona_inmobiliaria})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>


              <div>
                <label className="font-bold text-slate-700 text-xs block mb-1">
                  Modelo de Smartphone (para validar cámara HD) *
                </label>
                <input
                  type="text"
                  name="modelo_celular"
                  required
                  placeholder="Ej. Samsung Galaxy A54 / iPhone 13 / Redmi Note 12"
                  className="w-full h-10 border border-slate-300 rounded-lg px-3"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 text-xs block mb-1">Dirección referencial (opcional)</label>
                <input
                  type="text"
                  name="direccion"
                  placeholder="Ej. Av. Benavides cdra. 34, Surco"
                  className="w-full h-10 border border-slate-300 rounded-lg px-3"
                />
              </div>

              <button
                type="submit"
                disabled={enviando || cargandoDatos}
                className="w-full mt-2 bg-[#006aff] hover:bg-blue-700 text-white font-bold py-3.5 rounded-lg transition cursor-pointer"
              >
                {enviando ? 'Enviando postulación...' : 'Enviar mi Postulación como Colaborador'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
