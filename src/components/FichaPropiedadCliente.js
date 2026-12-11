'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase, crearSlug } from '@/lib/supabase';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://aohizylvnnrjhgplsods.supabase.co';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_uNtOayIxxDaxozSL4uA7Qw_j8adfYS1';

async function dispararCorreoEdgeFunction(destinatario, asunto, mensaje) {
  if (!destinatario || !String(destinatario).trim()) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/enviar-correo`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ destinatario, asunto, mensaje }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function obtenerTresDiasHabiles() {
  const diasSemana = ['DOM', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fechaBase = new Date();
  fechaBase.setDate(fechaBase.getDate() + 1);
  if (fechaBase.getDay() === 0) fechaBase.setDate(fechaBase.getDate() + 1);
  else if (fechaBase.getDay() === 6) fechaBase.setDate(fechaBase.getDate() + 2);

  const lista = [];
  for (let i = 0; i < 3; i++) {
    const f = new Date(fechaBase);
    f.setDate(fechaBase.getDate() + i);
    if (f.getDay() === 0) f.setDate(f.getDate() + 1);
    const iso = [
      f.getFullYear(),
      String(f.getMonth() + 1).padStart(2, '0'),
      String(f.getDate()).padStart(2, '0'),
    ].join('-');
    lista.push({
      iso,
      diaTexto: diasSemana[f.getDay()],
      fechaTexto: `${f.getDate()} de ${meses[f.getMonth()]}`,
    });
  }
  return lista;
}

const HORAS_TOUR = [
  { val: '09:00', label: '9:00 am' },
  { val: '09:30', label: '9:30 am' },
  { val: '10:00', label: '10:00 am' },
  { val: '10:30', label: '10:30 am' },
  { val: '11:00', label: '11:00 am' },
  { val: '11:30', label: '11:30 am' },
  { val: '12:00', label: '12:00 pm' },
  { val: '12:30', label: '12:30 pm' },
  { val: '13:00', label: '1:00 pm' },
  { val: '13:30', label: '1:30 pm' },
  { val: '14:00', label: '2:00 pm' },
];

export default function FichaPropiedadCliente({ prop, fotos, whatsapp, tasaciones = [], lovs }) {
  const [indiceFoto, setIndiceFoto] = useState(0);
  const [modalGaleria, setModalGaleria] = useState(false);

  const [modalTour, setModalTour] = useState(false);
  const [pasoTour, setPasoTour] = useState(1);
  const [diasDisponibles] = useState(() => obtenerTresDiasHabiles());
  const [fechaTour, setFechaTour] = useState(() => obtenerTresDiasHabiles()[0]?.iso || '');
  const [horaTour, setHoraTour] = useState('09:00');
  const [tourNombre, setTourNombre] = useState('');
  const [tourEmail, setTourEmail] = useState('');
  const [tourTelefono, setTourTelefono] = useState('');
  const [enviandoTour, setEnviandoTour] = useState(false);

  const [modalAgente, setModalAgente] = useState(false);
  const [agenteNombre, setAgenteNombre] = useState('');
  const [agenteEmail, setAgenteEmail] = useState('');
  const [agenteTelefono, setAgenteTelefono] = useState('');
  const [agenteMensaje, setAgenteMensaje] = useState(
    `Quiero que me contacte un agente para que me haga el servicio de buscar propiedades muy similares a la de ${prop.direccion || prop.titulo}.`
  );

  const [enviandoAgente, setEnviandoAgente] = useState(false);

  const [bannerExito, setBannerExito] = useState('');

  const [pctInicial, setPctInicial] = useState(lovs.inicial[0]?.cuota_inicial ?? 0.2);
  const [anosPlazo, setAnosPlazo] = useState(lovs.plazo[0]?.plazo_anos ?? 20);
  const [valorTea, setValorTea] = useState(lovs.tea[0]?.tasa_tea ?? 0.085);
  const [pctDesg, setPctDesg] = useState(lovs.desgravamen[0]?.seguro_desgravamen_mensual ?? 0.0005);
  const [pctInm, setPctInm] = useState(lovs.inmueble[0]?.seguro_inmueble_mensual ?? 0.00025);
  const [enviandoSim, setEnviandoSim] = useState(false);
  const [mensajeSim, setMensajeSim] = useState('');

  useEffect(() => {
    if (fotos.length <= 1) return;
    const timer = setInterval(() => {
      setIndiceFoto((prev) => (prev + 1) % fotos.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [fotos.length]);

  const precioBase = Number(prop.precio_base || 0);
  const areaConstruida = Number(prop.area_construida) || 100;
  const simbolo = prop.moneda === 'PEN' || prop.moneda === 'S/' ? 'S/' : 'USD $';
  const fMoneda = (val) => (val > 0 ? `$${Math.round(val).toLocaleString('en-US')}` : 'No disponible');

  const zestimateVenta = precioBase > 0 ? precioBase * 1.021 : 0;
  const rangoMin = zestimateVenta * 0.96;
  const rangoMax = zestimateVenta * 1.05;
  const zestimateAlquiler = precioBase > 0 ? (precioBase * 0.055) / 12 : 0;
  const impuestoAnual = precioBase * 0.0042;

  const PERIODOS_ZESTIMATE = [
    '2023-T1', '2023-T2', '2023-T3', '2023-T4',
    '2024-T1', '2024-T2', '2024-T3', '2024-T4',
    '2025-T1', '2025-T2', '2025-T3', '2025-T4', '2026-T1',
  ];

  const mapaM2Base = {
    '2023-T1': 1650, '2023-T2': 1670, '2023-T3': 1690, '2023-T4': 1710,
    '2024-T1': 1730, '2024-T2': 1750, '2024-T3': 1740, '2024-T4': 1760,
    '2025-T1': 1780, '2025-T2': 1800, '2025-T3': 1820, '2025-T4': 1840,
    '2026-T1': 1850,
  };

  (tasaciones || []).forEach((reg) => {
    if (mapaM2Base[reg.trimestre_ano] !== undefined) {
      mapaM2Base[reg.trimestre_ano] = Number(reg.venta_m2);
    }
  });

  const serieTasaciones = PERIODOS_ZESTIMATE.map((trimestre) => ({
    trimestre_ano: trimestre,
    venta_m2: mapaM2Base[trimestre],
    valor_estimado: mapaM2Base[trimestre] * areaConstruida,
  }));

  const valoresInmueble = serieTasaciones.map((t) => t.valor_estimado);
  const maxValor = Math.max(...valoresInmueble, precioBase) * 1.05;
  const minValor = Math.min(...valoresInmueble, precioBase) * 0.95;
  const rangoValores = maxValor - minValor || 1;
  const altoGrafico = 180;
  const anchoGrafico = 600;
  const pasoX = anchoGrafico / (serieTasaciones.length - 1);
  const puntosSvg = serieTasaciones.map((item, i) => {
    const x = i * pasoX;
    const y = altoGrafico - (((item.valor_estimado - minValor) / rangoValores) * altoGrafico);
    return `${x},${y}`;
  });
  const pathString = `M ${puntosSvg.join(' L ')}`;
  const ultimoPunto = puntosSvg[puntosSvg.length - 1]?.split(',') || [anchoGrafico, altoGrafico / 2];

  const montoInicial = precioBase * Number(pctInicial);
  const montoPrestamo = precioBase - montoInicial;
  const totalMeses = Number(anosPlazo) * 12;
  const tasaMensualTEM = Math.pow(1 + Number(valorTea), 1 / 12) - 1;
  const cuotaBase = montoPrestamo > 0 && tasaMensualTEM > 0 && totalMeses > 0
    ? (montoPrestamo * (tasaMensualTEM * Math.pow(1 + tasaMensualTEM, totalMeses))) / (Math.pow(1 + tasaMensualTEM, totalMeses) - 1)
    : 0;
  const costoDesgravamen = montoPrestamo * Number(pctDesg);
  const costoInmueble = precioBase * Number(pctInm);
  const cuotaTotal = cuotaBase + costoDesgravamen + costoInmueble;
  const ratioLtv = precioBase > 0 ? (montoPrestamo / precioBase) * 100 : 0;

  const comentarioActual = lovs.inicial.find((i) => Number(i.cuota_inicial) === Number(pctInicial))?.comentarios_sbs_mercado || '';

  async function manejarEnvioTour(e) {
    e.preventDefault();
    if (!tourNombre.trim() || !tourEmail.trim() || tourTelefono.trim().length < 9) {
      alert('Por favor completa tu nombre, correo y teléfono (mínimo 9 dígitos).');
      return;
    }

    setEnviandoTour(true);
    try {
      const timestampVisita = `${fechaTour} ${horaTour}:00-05`;
      const { data, error } = await supabase.rpc('registrar_tour_publico', {
        p_propiedad_id: String(prop.propiedad_id).trim(),
        p_nombre: tourNombre.trim(),
        p_email: tourEmail.trim().toLowerCase(),
        p_telefono: tourTelefono.trim(),
        p_fecha_visita: timestampVisita,
      });

      if (error) throw error;

      if (data?.correo_vendedor) {
        await dispararCorreoEdgeFunction(
          data.correo_vendedor,
          `Nueva solicitud de Tour - Propiedad ${prop.propiedad_id}`,
          `Estimado(a) ${data.tipo_vendedor || 'VENDEDOR'},\n\nUn interesado ha solicitado agendar un Tour presencial para su propiedad.\n\nDetalles:\n- Código de Propiedad: ${prop.propiedad_id}\n- Propiedad: ${prop.titulo} (${prop.distrito})\n- Fecha y Hora: ${fechaTour} ${horaTour}\n- Interesado: ${tourNombre.trim()}\n- Correo: ${tourEmail.trim()}\n- Teléfono: ${tourTelefono.trim()}\n\nPor favor, gestione la visita.`
        );
      }

      setModalTour(false);
      setPasoTour(1);
      setTourNombre('');
      setTourEmail('');
      setTourTelefono('');
      setBannerExito('¡Operación realizada satisfactoriamente! Tour agendado y notificado al vendedor.');
    } catch (err) {
      alert('Error al agendar el tour: ' + err.message);
    } finally {
      setEnviandoTour(false);
    }
  }

  async function manejarEnvioAgente(e) {
    e.preventDefault();
    if (!agenteNombre.trim() || !agenteEmail.trim() || agenteTelefono.trim().length < 9) {
      alert('Por favor completa tu nombre, correo y teléfono (mínimo 9 dígitos).');
      return;
    }

    setEnviandoAgente(true);
    try {
      const { data, error } = await supabase.rpc('asignar_lead_agente_publico', {
        p_propiedad_id: String(prop.propiedad_id).trim(),
        p_distrito: String(prop.distrito || '').trim(),
        p_nombre: agenteNombre.trim(),
        p_email: agenteEmail.trim().toLowerCase(),
        p_telefono: agenteTelefono.trim(),
      });

      if (error) throw error;

      if (data?.correo_agente) {
        await dispararCorreoEdgeFunction(
          data.correo_agente,
          `Nuevo lead asignado - Propiedad ${prop.propiedad_id}`,
          `Estimado Agente,\n\nUn interesado desea comunicarse con usted para recibir asesoría sobre una propiedad.\n\nDetalles:\n- Código de Propiedad: ${prop.propiedad_id}\n- Propiedad: ${prop.titulo} (${prop.distrito})\n- Interesado: ${agenteNombre.trim()}\n- Correo: ${agenteEmail.trim()}\n- Teléfono: ${agenteTelefono.trim()}\n- Mensaje: ${agenteMensaje}\n\nPor favor, contacte al cliente a la brevedad.`
        );
      }


      setModalAgente(false);
      setAgenteNombre('');
      setAgenteEmail('');
      setAgenteTelefono('');
      setBannerExito('¡Operación realizada satisfactoriamente! Tu solicitud fue asignada a un agente inmobiliario.');
    } catch (err) {
      alert('Error al contactar agente: ' + err.message);
    } finally {
      setEnviandoAgente(false);
    }
  }


  const [emailSimulacion, setEmailSimulacion] = useState('');
  const [reporteSimulacion, setReporteSimulacion] = useState(null);

  async function guardarSimulacion(e) {
    if (e) e.preventDefault();

    if (!emailSimulacion.trim()) {
      const deseaIngresar = window.confirm(
        '💡 ¿Te gustaría ingresar tu correo electrónico para enviarte este cronograma y que un asesor hipotecario te ayude con tu financiamiento?\n\n• Presiona "Aceptar" para escribir tu correo.\n• Presiona "Cancelar" para ver solo la simulación en pantalla.'
      );
      if (deseaIngresar) {
        const inputCorreo = document.getElementById('input-email-simulacion');
        if (inputCorreo) inputCorreo.focus();
        return;
      }
    }

    setEnviandoSim(true);


    const resumenReporte = {
      fecha: new Date().toLocaleDateString('es-PE'),
      propiedad: `${prop.titulo} (${prop.propiedad_id})`,
      distrito: prop.distrito,
      precioPropiedad: Math.round(precioBase),
      cuotaInicialPct: (Number(pctInicial) * 100).toFixed(0),
      pagoInicial: Math.round(montoInicial),
      montoFinanciado: Math.round(montoPrestamo),
      plazoAnos: anosPlazo,
      totalMeses,
      teaPct: (Number(valorTea) * 100).toFixed(2),
      temPct: (tasaMensualTEM * 100).toFixed(3),
      ltvPct: ratioLtv.toFixed(1),
      cuotaBase: Math.round(cuotaBase),
      seguroDesgravamen: Math.round(costoDesgravamen),
      seguroInmueble: Math.round(costoInmueble),
      cuotaMensualTotal: Math.round(cuotaTotal),
      ingresoMinimoSugerido: Math.round(cuotaTotal / 0.35),
      totalIntereses: Math.round(cuotaBase * totalMeses - montoPrestamo),
    };

    try {
      const { error: errorSimRpc } = await supabase.rpc('registrar_simulacion_hipotecaria', {
        p_usuario_id: emailSimulacion.trim().toLowerCase() || 'visitante_web_seo',
        p_propiedad_id: String(prop.propiedad_id),
        p_tipo_propiedad: prop.tipo_propiedad || 'Casa',
        p_precio_propiedad: precioBase,
        p_pago_inicial: montoInicial,
        p_porc_cuota_inicial: Number(pctInicial),
        p_monto_prestamo: montoPrestamo,
        p_plazo_meses: totalMeses,
        p_tasa_tea: Number(valorTea),
        p_tasa_tem: tasaMensualTEM,
        p_porc_seguro_desgravamen: Number(pctDesg),
        p_porc_seguro_inmueble: Number(pctInm),
        p_cuota_base_mensual: cuotaBase,
        p_seguro_desgravamen_mes1: costoDesgravamen,
        p_seguro_inmueble_mes1: costoInmueble,
        p_pago_mensual_estimado: cuotaTotal,
        p_ltv: precioBase > 0 ? montoPrestamo / precioBase : 0,
      });
      if (errorSimRpc) throw errorSimRpc;

      if (emailSimulacion.trim()) {
        await dispararCorreoEdgeFunction(
          emailSimulacion.trim().toLowerCase(),
          `Cronograma de Simulación Hipotecaria - ${prop.titulo} (${prop.propiedad_id})`,
          `Estimado(a) Cliente,\n\nAdjuntamos el reporte de su Simulación Hipotecaria SBS/BCRP para la propiedad ${prop.titulo} (${prop.propiedad_id}) en ${prop.distrito}:\n\n- Valor del Inmueble: USD $${resumenReporte.precioPropiedad.toLocaleString('en-US')}\n- Cuota Inicial (${resumenReporte.cuotaInicialPct}%): USD $${resumenReporte.pagoInicial.toLocaleString('en-US')}\n- Monto Neto a Financiar: USD $${resumenReporte.montoFinanciado.toLocaleString('en-US')} (LTV: ${resumenReporte.ltvPct}%)\n- Plazo: ${resumenReporte.plazoAnos} años (${resumenReporte.totalMeses} meses)\n- Tasa TEA: ${resumenReporte.teaPct}% | TEM: ${resumenReporte.temPct}%\n- Cuota Base (Capital + Interés): USD $${resumenReporte.cuotaBase.toLocaleString('en-US')}/mes\n- Seguro Desgravamen: USD $${resumenReporte.seguroDesgravamen.toLocaleString('en-US')}/mes\n- Seguro Inmueble Todo Riesgo: USD $${resumenReporte.seguroInmueble.toLocaleString('en-US')}/mes\n- CUOTA MENSUAL TOTAL ESTIMADA: USD $${resumenReporte.cuotaMensualTotal.toLocaleString('en-US')}/mes\n- Ingreso Neto Familiar Sugerido (Ratio 35% SBS): USD $${resumenReporte.ingresoMinimoSugerido.toLocaleString('en-US')}/mes\n\nAtentamente,\nInmobiliaria Orlando Peña`
        );
      }

      setReporteSimulacion(resumenReporte);
      setMensajeSim(
        emailSimulacion.trim()
          ? `¡Cronograma generado y enviado a ${emailSimulacion.trim()}!`
          : '¡Reporte de simulación generado en pantalla!'
      );
    } catch {
      setReporteSimulacion(resumenReporte);
      setMensajeSim('¡Reporte de simulación generado en pantalla!');
    } finally {
      setEnviandoSim(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 pb-16">
      {bannerExito && (
        <div className="bg-emerald-600 text-white px-6 py-3 text-sm font-bold flex items-center justify-between sticky top-0 z-50 shadow-md">
          <span>✅ {bannerExito}</span>
          <button type="button" onClick={() => setBannerExito('')} className="underline text-xs ml-4">
            Cerrar
          </button>
        </div>
      )}

      <div className="w-full h-[460px] md:h-[600px] relative bg-black overflow-hidden">
        <img
          key={indiceFoto}
          src={fotos[indiceFoto]}
          alt={prop.titulo}
          className="w-full h-full object-cover foto-cinematografica"
        />

        <Link
          href="/"
          className="absolute top-5 left-6 bg-white border border-slate-300 w-11 h-11 rounded-lg font-bold text-slate-900 flex items-center justify-center shadow-md hover:bg-slate-100 z-10"
          title="Volver al catálogo"
        >
          ✕
        </Link>

        <div className="absolute top-5 right-6 flex gap-2.5 z-10">
          <Link
            href={`/distrito/${crearSlug(prop.distrito)}`}
            className="h-11 bg-white border border-slate-300 px-4 rounded-lg text-sm font-semibold text-slate-900 flex items-center shadow-md hover:bg-slate-100"
          >
            Más en {prop.distrito}
          </Link>
        </div>

        {fotos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setIndiceFoto((indiceFoto - 1 + fotos.length) % fotos.length)}
              className="absolute top-1/2 left-5 -translate-y-1/2 bg-black/55 border border-white/40 w-11 h-11 rounded-full text-white text-2xl flex items-center justify-center hover:bg-black/80 z-10"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => setIndiceFoto((indiceFoto + 1) % fotos.length)}
              className="absolute top-1/2 right-5 -translate-y-1/2 bg-black/55 border border-white/40 w-11 h-11 rounded-full text-white text-2xl flex items-center justify-center hover:bg-black/80 z-10"
            >
              ›
            </button>
          </>
        )}

        <div className="absolute bottom-5 left-6 flex gap-2.5 z-10">
          {fotos.slice(0, 5).map((url, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setIndiceFoto(idx)}
              className={`w-12 h-12 rounded-lg overflow-hidden border-2 shadow ${idx === indiceFoto ? 'border-white scale-105' : 'border-white/40 opacity-75'}`}
            >
              <img src={url} alt={`Miniatura ${idx + 1}`} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>

        <div className="absolute bottom-5 right-6 flex items-center gap-3.5 z-10">
          <span className="hidden sm:inline text-white text-xs font-extrabold tracking-widest uppercase drop-shadow">
            SHOWCASE
          </span>
          <button
            type="button"
            onClick={() => setModalGaleria(true)}
            className="h-11 bg-white text-slate-900 border border-slate-300 px-4 rounded-lg text-sm font-semibold shadow-md hover:bg-slate-100"
          >
            Ver todas las fotos ({fotos.length})
          </button>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-6 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <div className="border-b border-slate-200 pb-6 flex flex-wrap justify-between items-start gap-6">
            <div>
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
                {prop.tipo_anuncio === 'Alquiler' ? 'En alquiler' : 'En venta'}
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900">
                {simbolo}{precioBase.toLocaleString('en-US')}
              </h1>
              <p className="text-base text-slate-700 font-medium mt-1">
                {prop.direccion || prop.titulo} ({prop.distrito})
              </p>
            </div>

            <div className="flex gap-8 items-center pt-2">
              <div>
                <strong className="text-2xl md:text-3xl font-extrabold text-slate-900 block">{prop.habitaciones || 0}</strong>
                <span className="text-sm text-slate-600">dorm.</span>
              </div>
              <div>
                <strong className="text-2xl md:text-3xl font-extrabold text-slate-900 block">{prop.banos || 0}</strong>
                <span className="text-sm text-slate-600">baños</span>
              </div>
              <div>
                <strong className="text-2xl md:text-3xl font-extrabold text-slate-900 block">{areaConstruida.toLocaleString('en-US')}</strong>
                <span className="text-sm text-slate-600">m² AC</span>
              </div>
            </div>
          </div>

          <div className="my-7">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Características esenciales</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-lg">
                <span className="text-xs text-slate-500 uppercase font-semibold block">Tipo</span>
                <strong className="text-base text-slate-900">{prop.tipo_propiedad || 'Casa'}</strong>
              </div>
              <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-lg">
                <span className="text-xs text-slate-500 uppercase font-semibold block">Área Terreno</span>
                <strong className="text-base text-slate-900">{prop.area_terreno || 0} m²</strong>
              </div>
              <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-lg">
                <span className="text-xs text-slate-500 uppercase font-semibold block">Área Const.</span>
                <strong className="text-base text-slate-900">{prop.area_construida || 0} m²</strong>
              </div>
              <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-lg">
                <span className="text-xs text-slate-500 uppercase font-semibold block">Año Const.</span>
                <strong className="text-base text-slate-900">{prop.ano_construccion || 'N/A'}</strong>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-3">¿Qué es especial de este hogar?</h2>
            <p className="text-slate-700 leading-relaxed whitespace-pre-line">{prop.descripcion}</p>
          </div>

          <div className="border-t border-slate-200 pt-7 mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Datos y características del inmueble</h2>
            <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl">
              <h3 className="text-sm font-bold text-[#006aff] uppercase tracking-wider mb-4">Interior</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-slate-500 block">Habitaciones y baños:</span>
                  <strong className="text-slate-900">{prop.habitaciones || 0} Dormitorios | {prop.banos || 0} Baños completos</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Estacionamientos:</span>
                  <strong className="text-slate-900">{prop.estacionamientos || 0} cochera(s)</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Sótanos y Almacenes:</span>
                  <strong className="text-slate-900">Sótano: {prop.sotano || 'No'} | Depósito/Almacén: {prop.almacen || 'No'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Vista:</span>
                  <strong className="text-slate-900">{prop.vista || 'Exterior'}</strong>
                </div>
              </div>
            </div>
          </div>
          <div className="border-t border-slate-200 pt-7 mb-8">
            <div className="flex items-center gap-2.5 mb-1">
              <h2 className="text-xl font-bold text-slate-900">Valor de mercado estimado</h2>
              <span className="bg-[#006aff] text-white text-[11px] font-bold px-2 py-0.5 rounded">ZESTIMATE</span>
            </div>
            <p className="text-sm text-slate-600 mb-5">Índice de valoración automatizado calculado en tiempo real con la data de la zona.</p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="border border-slate-200 p-4 rounded-xl bg-white shadow-xs">
                <span className="text-xs text-slate-500 font-semibold block">Precio de lista</span>
                <strong className="text-2xl font-extrabold text-slate-900 block my-1">{fMoneda(precioBase)}</strong>
                <span className="text-xs text-emerald-600 font-semibold">Valor base de tasación</span>
              </div>
              <div className="border border-slate-200 border-l-4 border-l-[#006aff] p-4 rounded-xl bg-white shadow-xs">
                <span className="text-xs text-slate-500 font-semibold block">Zestimate Actual</span>
                <strong className="text-2xl font-extrabold text-[#006aff] block my-1">{fMoneda(zestimateVenta)}</strong>
                <span className="text-xs text-slate-600">Rango: {fMoneda(rangoMin)} - {fMoneda(rangoMax)}</span>
              </div>
              <div className="border border-slate-200 p-4 rounded-xl bg-white shadow-xs">
                <span className="text-xs text-slate-500 font-semibold block">Alquiler estimado</span>
                <strong className="text-2xl font-extrabold text-slate-900 block my-1">{fMoneda(zestimateAlquiler)}/mes</strong>
                <span className="text-xs text-slate-600">Retorno anual calc. 5.5%</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-7 mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-900">Historia de Zestimate (Últimos 3 años)</h2>
              <span className="text-xs text-slate-600 font-semibold bg-slate-100 px-3 py-1 rounded-full">
                Ubigeo: {prop.codigo_ubigeo_id_fk || '150140'}
              </span>
            </div>

            <div className="bg-white border border-slate-200 p-5 rounded-xl mb-3">
              <div className="flex justify-between text-xs text-slate-500 font-bold border-b border-dashed border-slate-200 pb-2 mb-4">
                <span>Techo: {fMoneda(maxValor)}</span>
                <span>Valor m² Actual: ${serieTasaciones[serieTasaciones.length - 1]?.venta_m2.toLocaleString('en-US')}/m²</span>
                <span>Piso: {fMoneda(minValor)}</span>
              </div>

              <div className="w-full overflow-x-auto">
                <svg viewBox="0 0 680 235" className="w-full h-56 min-w-[560px] overflow-visible">
                  {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
                    const yPos = 15 + pct * 165;
                    const valorEje = maxValor - pct * (maxValor - minValor);
                    return (
                      <g key={i}>
                        <line x1="68" y1={yPos} x2="660" y2={yPos} stroke="#e2e8f0" strokeWidth="1" />
                        <text x="60" y={yPos + 4} textAnchor="end" fontSize="10" fill="#64748b" fontWeight="600">
                          ${Math.round(valorEje / 1000).toLocaleString('en-US')}k
                        </text>
                      </g>
                    );
                  })}

                  <path
                    d={`M ${serieTasaciones
                      .map((item, i) => {
                        const x = 75 + (i * 575) / (serieTasaciones.length - 1);
                        const y = 15 + 165 - ((item.valor_estimado - minValor) / rangoValores) * 165;
                        return `${x},${y}`;
                      })
                      .join(' L ')}`}
                    fill="none"
                    stroke="#006aff"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {serieTasaciones.map((item, i) => {
                    const x = 75 + (i * 575) / (serieTasaciones.length - 1);
                    const y = 15 + 165 - ((item.valor_estimado - minValor) / rangoValores) * 165;
                    return (
                      <g key={item.trimestre_ano}>
                        <circle cx={x} cy={y} r="4.5" fill="#006aff" stroke="#ffffff" strokeWidth="1.5">
                          <title>{`${item.trimestre_ano}: $${Math.round(item.valor_estimado).toLocaleString('en-US')} ($${item.venta_m2}/m²)`}</title>
                        </circle>
                        <text
                          x={x}
                          y="200"
                          fontSize="9.5"
                          fill={i === serieTasaciones.length - 1 ? '#006aff' : '#475569'}
                          fontWeight={i === serieTasaciones.length - 1 ? '700' : '600'}
                          textAnchor="end"
                          transform={`rotate(-35 ${x} 200)`}
                        >
                          {item.trimestre_ano}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <p className="text-xs text-slate-500 text-center mb-6">
              Curva de tasación automatizada para el área construida de <strong>{areaConstruida} m²</strong> en {prop.distrito}.
            </p>

            <h3 className="text-lg font-bold text-slate-900 mb-3">Vista de la tabla analítica completa</h3>
            <div className="border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="py-3 px-4 font-bold text-slate-700">Trimestre</th>
                    <th className="py-3 px-4 font-bold text-slate-700">Valor m² (USD)</th>
                    <th className="py-3 px-4 font-bold text-slate-700">Valor Comercial Estimado</th>
                  </tr>
                </thead>
                <tbody>
                  {serieTasaciones.map((t, idx) => (
                    <tr key={idx} className="border-b border-slate-100">
                      <td className="py-2.5 px-4 font-semibold text-slate-600">{t.trimestre_ano}</td>
                      <td className="py-2.5 px-4 text-slate-800">${Number(t.venta_m2).toLocaleString('en-US')} / m²</td>
                      <td className="py-2.5 px-4 font-bold text-[#006aff]">
                        ${Math.round(t.valor_estimado).toLocaleString('en-US')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-7 mb-8">
            <h2 className="text-lg font-bold text-slate-900 mb-3">Impuestos públicos estimados</h2>
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-wrap justify-between items-center gap-4">
              <div>
                <strong className="text-sm text-slate-900 block">Autovalúo predial estimado:</strong>
                <span className="text-xs text-slate-600">Monto tributario anual proyectado de acuerdo a los aranceles vigentes de la zona.</span>
              </div>
              <strong className="text-xl font-extrabold text-slate-900">{fMoneda(impuestoAnual)} / año</strong>
            </div>
          </div>

          <div className="border-t-2 border-[#002e50] pt-7">
            <div className="flex justify-between items-center mb-1">
              <h2 className="text-xl font-bold text-[#002e50]">Simulador Hipotecario Inteligente</h2>
              <span className="bg-[#002e50] text-[#ffb91d] text-[11px] font-bold px-2.5 py-0.5 rounded">CONEXIÓN DIRECTA</span>
            </div>
            <p className="text-sm text-slate-600 mb-5">
              Evaluación en base a las políticas SBS y BCRP vigentes para <strong>{prop.tipo_propiedad}</strong>.
            </p>

            <form onSubmit={guardarSimulacion} className="bg-white border border-slate-300 rounded-xl p-6 shadow-sm flex flex-col gap-5">
              <div className="text-center border-b border-slate-200 pb-4">
                <span className="text-sm font-semibold text-[#002e50]">Cuota Mensual Total Estimada</span>
                <p className="text-3xl font-extrabold text-[#002e50] mt-1">
                  ${Math.round(cuotaTotal).toLocaleString('en-US')}/mes
                </p>
                {comentarioActual && (
                  <p className="text-xs text-slate-500 italic mt-1">{comentarioActual}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-[#002e50] block mb-1">Cuota Inicial (%):</label>
                  <select
                    value={pctInicial}
                    onChange={(e) => setPctInicial(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-400 text-sm bg-white"
                  >
                    {lovs.inicial.map((item) => (
                      <option key={item.id} value={item.cuota_inicial}>
                        {(Number(item.cuota_inicial) * 100).toFixed(0)}% Inicial
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#002e50] block mb-1">Plazo de Financiamiento:</label>
                  <select
                    value={anosPlazo}
                    onChange={(e) => setAnosPlazo(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-400 text-sm bg-white"
                  >
                    {lovs.plazo.map((item) => (
                      <option key={item.id} value={item.plazo_anos}>
                        {item.plazo_anos} Años
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#002e50] block mb-1">Tasa de Interés Anual (TEA):</label>
                  <select
                    value={valorTea}
                    onChange={(e) => setValorTea(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-400 text-sm bg-white"
                  >
                    {lovs.tea.map((item) => (
                      <option key={item.id} value={item.tasa_tea}>
                        {(Number(item.tasa_tea) * 100).toFixed(2)}% TEA
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#002e50] block mb-1">Seguro Desgravamen Mensual:</label>
                  <select
                    value={pctDesg}
                    onChange={(e) => setPctDesg(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-400 text-sm bg-white"
                  >
                    {lovs.desgravamen.map((item) => (
                      <option key={item.id} value={item.seguro_desgravamen_mensual}>
                        {(Number(item.seguro_desgravamen_mensual) * 100).toFixed(3)}% Mensual
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#002e50] block mb-1">Seguro de Inmueble Mensual:</label>
                  <select
                    value={pctInm}
                    onChange={(e) => setPctInm(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg border border-slate-400 text-sm bg-white"
                  >
                    {lovs.inmueble.map((item) => (
                      <option key={item.id} value={item.seguro_inmueble_mensual}>
                        {(Number(item.seguro_inmueble_mensual) * 100).toFixed(3)}% Mensual
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#002e50] block mb-1">Tu correo (opcional para envío):</label>
                  <input
                  id="input-email-simulacion"
                  type="email"
                  value={emailSimulacion}

                    onChange={(e) => setEmailSimulacion(e.target.value)}
                    placeholder="cliente@correo.com"
                    className="w-full h-10 px-3 rounded-lg border border-slate-400 text-sm bg-white"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 text-sm text-slate-600 flex flex-col gap-2">
                <div className="flex justify-between"><span>Monto Neto Financiado:</span><strong className="text-slate-900">${Math.round(montoPrestamo).toLocaleString('en-US')}</strong></div>
                <div className="flex justify-between"><span>Cuota Base (Amortización + Interés):</span><strong className="text-slate-900">${Math.round(cuotaBase).toLocaleString('en-US')}</strong></div>
                <div className="flex justify-between"><span>Costo Seguro Desgravamen:</span><strong className="text-slate-900">${Math.round(costoDesgravamen).toLocaleString('en-US')}</strong></div>
                <div className="flex justify-between"><span>Costo Seguro Inmueble Todo Riesgo:</span><strong className="text-slate-900">${Math.round(costoInmueble).toLocaleString('en-US')}</strong></div>
              </div>

              <button
                type="submit"
                disabled={enviandoSim}
                className="w-full bg-[#ffb91d] hover:bg-amber-400 text-[#002e50] font-extrabold py-3.5 rounded-lg text-sm transition cursor-pointer"
              >
                {enviandoSim ? 'Generando reporte...' : 'Generar Reporte y Enviar Cronograma'}
              </button>

              {mensajeSim && <p className="text-center text-xs font-bold text-emerald-700">{mensajeSim}</p>}

              {reporteSimulacion && (
                <div className="mt-2 border-2 border-[#002e50] rounded-xl overflow-hidden bg-slate-50">
                  <div className="bg-[#002e50] text-white px-5 py-3 flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#ffb91d] font-bold block">Referencia SBS / BCRP</span>
                      <h3 className="font-bold text-sm">Resumen de Simulación Hipotecaria</h3>
                    </div>
                    <span className="bg-[#ffb91d] text-[#002e50] text-[11px] font-extrabold px-3 py-1 rounded tracking-wide">
                      ESTA ES UNA SIMULACIÓN
                    </span>
                  </div>

                  <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="bg-white p-3 rounded border border-slate-200">
                      <span className="text-slate-500 block">Inmueble evaluado:</span>
                      <strong className="text-slate-900">{reporteSimulacion.propiedad}</strong>
                    </div>
                    <div className="bg-white p-3 rounded border border-slate-200">
                      <span className="text-slate-500 block">Relación Deuda / Garantía (LTV):</span>
                      <strong className="text-slate-900">{reporteSimulacion.ltvPct}% ({reporteSimulacion.cuotaInicialPct}% inicial)</strong>
                    </div>
                    <div className="bg-white p-3 rounded border border-slate-200">
                      <span className="text-slate-500 block">Capital Financiado:</span>
                      <strong className="text-slate-900">USD ${reporteSimulacion.montoFinanciado.toLocaleString('en-US')}</strong>
                    </div>
                    <div className="bg-white p-3 rounded border border-slate-200">
                      <span className="text-slate-500 block">Plazo y Tasas:</span>
                      <strong className="text-slate-900">{reporteSimulacion.plazoAnos} años | TEA {reporteSimulacion.teaPct}% (TEM {reporteSimulacion.temPct}%)</strong>
                    </div>
                    <div className="bg-white p-3 rounded border border-slate-200">
                      <span className="text-slate-500 block">Intereses Totales Proyectados:</span>
                      <strong className="text-slate-900">USD ${reporteSimulacion.totalIntereses.toLocaleString('en-US')}</strong>
                    </div>
                    <div className="bg-white p-3 rounded border border-slate-200">
                      <span className="text-slate-500 block">Ingreso Neto Familiar Sugerido (35%):</span>
                      <strong className="text-emerald-700">USD ${reporteSimulacion.ingresoMinimoSugerido.toLocaleString('en-US')}/mes</strong>
                    </div>
                    </div>
                  <div className="bg-blue-50 border-t border-slate-200 px-5 py-3 flex justify-between items-center">
                    <span className="text-xs font-bold text-[#002e50]">Cuota Mensual Total (incluye seguros):</span>
                    <strong className="text-lg font-extrabold text-[#006aff]">
                      USD ${reporteSimulacion.cuotaMensualTotal.toLocaleString('en-US')}/mes
                    </strong>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>

        <aside className="lg:col-span-4 bg-white border border-slate-200 p-6 rounded-xl shadow-md lg:sticky lg:top-6">
          <h3 className="text-lg font-bold text-slate-900 text-center mb-4">Contactar con la inmobiliaria</h3>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => {
                setPasoTour(1);
                setModalTour(true);
              }}
              className="w-full bg-[#006aff] hover:bg-blue-700 text-white font-bold py-3.5 px-4 rounded-lg text-center transition cursor-pointer"
            >
              Solicitar un Tour
            </button>

            <button
              type="button"
              onClick={() => setModalAgente(true)}
              className="w-full bg-white text-[#006aff] border border-[#006aff] hover:bg-blue-50 font-bold py-3 px-4 rounded-lg text-center transition cursor-pointer"
            >
              Contactar Agente
            </button>
          </div>
        </aside>
      </div>
      {modalTour && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setModalTour(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-900 font-bold text-lg"
            >
              ✕
            </button>
            <h3 className="text-xl font-extrabold text-center text-slate-900 mb-4">Solicitar un tour</h3>

            <div className="flex items-center gap-3 border border-slate-200 rounded-lg p-2.5 mb-4 bg-slate-50">
              <img src={fotos[0]} alt={prop.titulo} className="w-16 h-14 object-cover rounded" />
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 truncate">{prop.direccion || prop.titulo}</p>
                <p className="text-xs text-slate-600">
                  {prop.habitaciones || 0} bd | {prop.banos || 0} ba | {prop.area_construida || 0} m² AC
                </p>
              </div>
            </div>

            {pasoTour === 1 ? (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-3 gap-2">
                  {diasDisponibles.map((d) => (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setFechaTour(d.iso)}
                      className={`border rounded-lg py-2.5 px-2 text-center text-xs font-bold transition ${
                        fechaTour === d.iso
                          ? 'border-[#006aff] text-[#006aff] bg-blue-50'
                          : 'border-slate-300 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      <div>{d.diaTexto}</div>
                      <div className="mt-0.5">{d.fechaTexto}</div>
                    </button>
                  ))}
                </div>

                <select
                  value={horaTour}
                  onChange={(e) => setHoraTour(e.target.value)}
                  className="w-full h-11 border border-slate-300 rounded-lg px-3 text-sm font-medium bg-white"
                >
                  {HORAS_TOUR.map((h) => (
                    <option key={h.val} value={h.val}>
                      {h.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setPasoTour(2)}
                  className="w-full bg-[#006aff] hover:bg-blue-700 text-white font-bold py-3 rounded-lg text-sm transition"
                >
                  Siguiente
                </button>
              </div>
            ) : (
              <form onSubmit={manejarEnvioTour} className="flex flex-col gap-3 text-sm">
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Nombre completo *</label>
                  <input
                    type="text"
                    required
                    value={tourNombre}
                    onChange={(e) => setTourNombre(e.target.value)}
                    placeholder="Ej. Orlando Peña"
                    className="w-full h-10 border border-slate-300 rounded-lg px-3"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Correo electrónico *</label>
                  <input
                    type="email"
                    required
                    value={tourEmail}
                    onChange={(e) => setTourEmail(e.target.value)}
                    placeholder="ejemplo@correo.com"
                    className="w-full h-10 border border-slate-300 rounded-lg px-3"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Teléfono *</label>
                  <input
                    type="tel"
                    required
                    minLength={9}
                    value={tourTelefono}
                    onChange={(e) => setTourTelefono(e.target.value)}
                    placeholder="Mínimo 9 dígitos"
                    className="w-full h-10 border border-slate-300 rounded-lg px-3"
                  />
                </div>

                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setPasoTour(1)}
                    className="w-1/3 border border-slate-300 text-slate-700 font-bold py-2.5 rounded-lg"
                  >
                    ‹ Atrás
                  </button>
                  <button
                    type="submit"
                    disabled={enviandoTour}
                    className="w-2/3 bg-[#006aff] hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg"
                  >
                    {enviandoTour ? 'Agendando...' : 'Confirmar Tour'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {modalAgente && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setModalAgente(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-900 font-bold text-lg"
            >
              ✕
            </button>
            <h3 className="text-xl font-extrabold text-center text-slate-900 mb-4">Contactar Agente</h3>

            <form onSubmit={manejarEnvioAgente} className="flex flex-col gap-3 text-sm">
              <div>
                <label className="font-bold text-slate-800 block mb-1">Nombre completo *</label>
                <input
                  type="text"
                  required
                  value={agenteNombre}
                  onChange={(e) => setAgenteNombre(e.target.value)}
                  placeholder="Ej. Orlando Peña"
                  className="w-full h-10 border border-slate-300 rounded-lg px-3"
                />
              </div>
              <div>
                <label className="font-bold text-slate-800 block mb-1">Correo electrónico *</label>
                <input
                  type="email"
                  required
                  value={agenteEmail}
                  onChange={(e) => setAgenteEmail(e.target.value)}
                  placeholder="ejemplo@correo.com"
                  className="w-full h-10 border border-slate-300 rounded-lg px-3"
                />
              </div>
              <div>
                <label className="font-bold text-slate-800 block mb-1">Teléfono *</label>
                <input
                  type="tel"
                  required
                  minLength={9}
                  value={agenteTelefono}
                  onChange={(e) => setAgenteTelefono(e.target.value)}
                  placeholder="Mínimo 9 dígitos"
                  className="w-full h-10 border border-slate-300 rounded-lg px-3"
                />
              </div>
              <div>
                <label className="font-bold text-slate-800 block mb-1">Mensaje</label>
                <textarea
                  rows={3}
                  value={agenteMensaje}
                  onChange={(e) => setAgenteMensaje(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-3"
                />
              </div>

              <button
                type="submit"
                disabled={enviandoAgente}
                className="w-full mt-1 bg-[#006aff] hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition"
              >
                {enviandoAgente ? 'Asignando Agente...' : 'Enviar Mensaje'}
              </button>
            </form>
          </div>
        </div>
      )}

{modalGaleria && (
        <div className="fixed inset-0 bg-black z-50 overflow-hidden">
          <img
            key={`modal-${indiceFoto}`}
            src={fotos[indiceFoto]}
            alt={prop.titulo}
            className="absolute inset-0 w-full h-full object-cover foto-cinematografica"
          />

          <div className="relative z-10 flex justify-between items-center text-white p-6 bg-gradient-to-b from-black/75 to-transparent">
            <button
              type="button"
              onClick={() => setModalGaleria(false)}
              className="bg-white text-slate-900 px-4 py-2 rounded-full text-sm font-bold shadow hover:bg-slate-100 cursor-pointer"
            >
              ‹ Volver al detalle
            </button>
            <span className="text-sm font-bold bg-black/50 px-3.5 py-1.5 rounded-full">
              Foto {indiceFoto + 1} de {fotos.length}
            </span>
            <span className="text-sm font-bold drop-shadow">
              {simbolo}{precioBase.toLocaleString('en-US')}
            </span>
          </div>

          {fotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIndiceFoto((indiceFoto - 1 + fotos.length) % fotos.length)}
                className="absolute top-1/2 left-6 -translate-y-1/2 z-10 bg-black/55 border border-white/30 w-12 h-12 rounded-full text-white text-2xl flex items-center justify-center hover:bg-black/80 cursor-pointer"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setIndiceFoto((indiceFoto + 1) % fotos.length)}
                className="absolute top-1/2 right-6 -translate-y-1/2 z-10 bg-black/55 border border-white/30 w-12 h-12 rounded-full text-white text-2xl flex items-center justify-center hover:bg-black/80 cursor-pointer"
              >
                ›
              </button>
            </>
          )}

          <div className="absolute bottom-0 inset-x-0 z-10 p-4 bg-gradient-to-t from-black/85 to-transparent flex gap-2.5 overflow-x-auto justify-start sm:justify-center">
            {fotos.map((url, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setIndiceFoto(idx)}
                className={`w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                  idx === indiceFoto ? 'border-white opacity-100 scale-105' : 'border-white/35 opacity-65 hover:opacity-100'
                }`}
              >
                <img src={url} alt={`Vista ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
