'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import LogoFormulario from '@/components/ui/LogoFormulario';



function calcularEscenario({
  precio,
  porcInicial,
  anios,
  tea,
  porcDesgravamen,
  porcInmueble,
}) {
  const pagoInicial = precio * porcInicial;
  const montoPrestamo = Math.max(precio - pagoInicial, 0);
  const plazoMeses = anios * 12;
  const tem = Math.pow(1 + tea, 1 / 12) - 1;
  const factor =
    tem > 0 && plazoMeses > 0
      ? (tem * Math.pow(1 + tem, plazoMeses)) / (Math.pow(1 + tem, plazoMeses) - 1)
      : plazoMeses > 0
        ? 1 / plazoMeses
        : 0;
  const cuotaBase = montoPrestamo * factor;
  const seguroDesgravamen = montoPrestamo * porcDesgravamen;
  const seguroInmueble = precio * porcInmueble;
  const cuotaTotal = cuotaBase + seguroDesgravamen + seguroInmueble;
  const ltv = precio > 0 ? montoPrestamo / precio : 0;

  return {
    pagoInicial,
    montoPrestamo,
    plazoMeses,
    tem,
    cuotaBase,
    seguroDesgravamen,
    seguroInmueble,
    cuotaTotal,
    ltv,
  };
}

function formatoUSD(valor) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(valor || 0));
}

export default function HipotecaCliente({
  catalogosIniciales = {
    tipos: [],
    plazos: [],
    cuotas: [],
    teas: [],
    desgravamen: [],
    seguroInmueble: [],
  },
  precioReferencial = 0,
}) {
  const simuladorRef = useRef(null);
  const [catalogos, setCatalogos] = useState(catalogosIniciales);
  const [tipoPropiedad, setTipoPropiedad] = useState(catalogosIniciales.tipos?.[0] || '');
  const [precio, setPrecio] = useState(Number(precioReferencial || 0));
  const [porcInicial, setPorcInicial] = useState(null);
  const [anios, setAnios] = useState(null);
  const [tea, setTea] = useState(null);
  const [ingresoMensual, setIngresoMensual] = useState(0);
  const [nombreCliente, setNombreCliente] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [correo, setCorreo] = useState('');
  const [aceptaContacto, setAceptaContacto] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [enviando, setEnviando] = useState(false);


  useEffect(() => {
    if (catalogosIniciales.tipos?.length > 0) return;
    Promise.all([
      supabase
        .from('lov_tipo_propiedad')
        .select('tipo_propiedad')
        .eq('aplica_valorizacion', 'Si')
        .order('tipo_propiedad', { ascending: true }),
      supabase
        .from('LOV_hipoteca_plazo')
        .select('tipo_propiedad, plazo_anos')
        .eq('vigente', true)
        .order('plazo_anos', { ascending: false }),
      supabase
        .from('LOV_hipoteca_cuota_inicial')
        .select('tipo_propiedad, cuota_inicial')
        .eq('vigente', true)
        .order('cuota_inicial', { ascending: true }),
      supabase
        .from('LOV_hipoteca_TEA')
        .select('tipo_propiedad, tasa_tea')
        .eq('vigente', true)
        .order('tasa_tea', { ascending: true }),
      supabase
        .from('LOV_hipoteca_desgravamen')
        .select('tipo_propiedad, seguro_desgravamen_mensual')
        .eq('vigente', true),
      supabase
        .from('LOV_hipoteca_seguro_inmueble')
        .select('tipo_propiedad, seguro_inmueble_mensual')
        .eq('vigente', true),
    ]).then(([t, p, c, te, d, s]) => {
      const tipos = (t.data || []).map((r) => r.tipo_propiedad);
      setCatalogos({
        tipos,
        plazos: p.data || [],
        cuotas: c.data || [],
        teas: te.data || [],
        desgravamen: d.data || [],
        seguroInmueble: s.data || [],
      });
      if (tipos.length > 0) setTipoPropiedad(tipos[0]);
    });
  }, [catalogosIniciales]);

  const tiposDisponibles = catalogos.tipos || [];

  const plazosDisponibles = useMemo(
    () =>
      [
        ...new Set(
          (catalogos.plazos || [])
            .filter((r) => !tipoPropiedad || r.tipo_propiedad === tipoPropiedad)
            .map((r) => Number(r.plazo_anos))
            .filter((n) => n > 0)
        ),
      ].sort((a, b) => b - a),
    [catalogos.plazos, tipoPropiedad]
  );

  const cuotasIniciales = useMemo(
    () =>
      [
        ...new Set(
          (catalogos.cuotas || [])
            .filter((r) => !tipoPropiedad || r.tipo_propiedad === tipoPropiedad)
            .map((r) => Number(r.cuota_inicial))
            .filter((n) => !Number.isNaN(n))
        ),
      ].sort((a, b) => a - b),
    [catalogos.cuotas, tipoPropiedad]
  );

  const teasDisponibles = useMemo(
    () =>
      [
        ...new Set(
          (catalogos.teas || [])
            .filter((r) => !tipoPropiedad || r.tipo_propiedad === tipoPropiedad)
            .map((r) => Number(r.tasa_tea))
            .filter((n) => !Number.isNaN(n))
        ),
      ].sort((a, b) => a - b),
    [catalogos.teas, tipoPropiedad]
  );

  const porcDesgravamen = useMemo(() => {
    const fila = (catalogos.desgravamen || []).find(
      (r) => !tipoPropiedad || r.tipo_propiedad === tipoPropiedad
    );
    return fila ? Number(fila.seguro_desgravamen_mensual) : 0;
  }, [catalogos.desgravamen, tipoPropiedad]);

  const porcInmueble = useMemo(() => {
    const fila = (catalogos.seguroInmueble || []).find(
      (r) => !tipoPropiedad || r.tipo_propiedad === tipoPropiedad
    );
    return fila ? Number(fila.seguro_inmueble_mensual) : 0;
  }, [catalogos.seguroInmueble, tipoPropiedad]);

  useEffect(() => {
    if (cuotasIniciales.length > 0 && !cuotasIniciales.includes(porcInicial)) {
      setPorcInicial(cuotasIniciales[0]);
    }
  }, [cuotasIniciales, porcInicial]);

  useEffect(() => {
    if (plazosDisponibles.length > 0 && !plazosDisponibles.includes(anios)) {
      setAnios(plazosDisponibles[0]);
    }
  }, [plazosDisponibles, anios]);

  useEffect(() => {
    if (teasDisponibles.length > 0 && !teasDisponibles.includes(tea)) {
      setTea(teasDisponibles[0]);
    }
  }, [teasDisponibles, tea]);

  const tarjetas = useMemo(() => {
    if (porcInicial === null || tea === null) return [];
    return plazosDisponibles.slice(0, 3).map((plazoAnios) => ({
      anios: plazoAnios,
      calculo: calcularEscenario({
        precio,
        porcInicial,
        anios: plazoAnios,
        tea,
        porcDesgravamen,
        porcInmueble,
      }),
    }));
  }, [plazosDisponibles, precio, porcInicial, tea, porcDesgravamen, porcInmueble]);

  const actual = useMemo(
    () =>
      calcularEscenario({
        precio,
        porcInicial: porcInicial ?? 0,
        anios: anios ?? 0,
        tea: tea ?? 0,
        porcDesgravamen,
        porcInmueble,
      }),
    [precio, porcInicial, anios, tea, porcDesgravamen, porcInmueble]
  );

  function elegirPlazo(aniosElegido) {
    setAnios(aniosElegido);
    simuladorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function guardarSimulacion(e) {
    e.preventDefault();
    setMensaje('');

    if (!precio || Number(precio) <= 0) {
        setMensaje('Indique el valor aproximado de la vivienda que usted desea adquirir.');
        return;
      }
  
      if (!ingresoMensual || Number(ingresoMensual) <= 0) {
        setMensaje('Ingrese su ingreso mensual neto para poder calcular su cuota y capacidad de pago.');
        return;
      }
  
      const nombreLimpio = nombreCliente.trim();
      if (!nombreLimpio) {
        setMensaje('Ingrese su nombre completo para registrar su evaluación.');
        return;
      }
  
      const whatsappLimpio = whatsapp.trim();
      if (!whatsappLimpio) {
        setMensaje('Ingrese su número de WhatsApp para poder brindarle seguimiento.');
        return;
      }
  
      const correoLimpio = correo.trim();
      const formatoCorreoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio);
      if (!correoLimpio || !formatoCorreoValido) {
        setMensaje('Ingrese un correo electrónico válido para enviarle la información a su correo electrónico.');
        return;
      }
  
      if (!aceptaContacto) {
        setMensaje('Marque la casilla de autorización para que un asesor pueda contactarle.');
        return;
      }
  
      setEnviando(true);
      const { error } = await supabase.rpc('registrar_simulacion_hipotecaria', {
        p_usuario_id: correoLimpio,
        p_propiedad_id: null,
        p_tipo_propiedad: tipoPropiedad || null,
        p_precio_propiedad: Number(precio),
        p_pago_inicial: Number(actual.pagoInicial.toFixed(2)),
        p_porc_cuota_inicial: Number(porcInicial ?? 0),
        p_monto_prestamo: Number(actual.montoPrestamo.toFixed(2)),
        p_plazo_meses: actual.plazoMeses,
        p_tasa_tea: Number(tea ?? 0),
        p_tasa_tem: Number(actual.tem.toFixed(6)),
        p_porc_seguro_desgravamen: porcDesgravamen,
        p_porc_seguro_inmueble: porcInmueble,
        p_cuota_base_mensual: Number(actual.cuotaBase.toFixed(2)),
        p_seguro_desgravamen_mes1: Number(actual.seguroDesgravamen.toFixed(2)),
        p_seguro_inmueble_mes1: Number(actual.seguroInmueble.toFixed(2)),
        p_pago_mensual_estimado: Number(actual.cuotaTotal.toFixed(2)),
        p_ltv: Number(actual.ltv.toFixed(4)),
      });
  
      if (error) {
        setMensaje(`No se pudo registrar la simulación: ${error.message}`);
        setEnviando(false);
        return;
      }
  
      const [{ data: lineaLov }, { data: estadoLov }, { data: servicioLov }] = await Promise.all([
        supabase
          .from('lov_linea_negocio')
          .select('linea_negocio')
          .ilike('linea_negocio', '%hipotec%')
          .limit(1),
        supabase
          .from('lov_estado_lead')
          .select('estado_lead')
          .limit(1),
        supabase
          .from('lov_tipo_servicio')
          .select('nombre')
          .ilike('nombre', '%hipotec%')
          .limit(1),
      ]);
  
      const lineaNegocioLov = lineaLov?.[0]?.linea_negocio || null;
      const estadoLeadLov = estadoLov?.[0]?.estado_lead || null;
      const tipoServicioLov = servicioLov?.[0]?.nombre || null;
  
      if (lineaNegocioLov && estadoLeadLov) {
        const notaResumen = `Simulación ${tipoPropiedad || ''} | Plazo: ${anios} años | Cuota est.: ${formatoUSD(actual.cuotaTotal)}/mes | Ingreso: ${formatoUSD(ingresoMensual)}`;
        const proximaAccionIso = new Date(Date.now() + 15 * 60 * 1000).toISOString();
        const { data: leadExistente } = await supabase
          .from('crm_oportunidad_lead')
          .select('id')
          .eq('correo', correoLimpio)
          .eq('linea_negocio', lineaNegocioLov)
          .limit(1);
  
        if (leadExistente?.[0]?.id) {
          await supabase
            .from('crm_oportunidad_lead')
            .update({
              tipo_servicio: tipoServicioLov,
              nombre_cliente: nombreLimpio,
              whatsapp: whatsappLimpio,
              valor_estimado_usd: Number(actual.montoPrestamo.toFixed(2)),
              proxima_accion_fecha: proximaAccionIso,
              proxima_accion_nota: notaResumen,
              updated_at: new Date().toISOString(),
            })
            .eq('id', leadExistente[0].id);
        } else {
          await supabase.from('crm_oportunidad_lead').insert({
            linea_negocio: lineaNegocioLov,
            tipo_servicio: tipoServicioLov,
            nombre_cliente: nombreLimpio,
            whatsapp: whatsappLimpio,
            correo: correoLimpio,
            estado_lead: estadoLeadLov,
            valor_estimado_usd: Number(actual.montoPrestamo.toFixed(2)),
            proxima_accion_fecha: proximaAccionIso,
            proxima_accion_nota: notaResumen,
          });
        }
      }

  
      const { error: errorCorreo } = await supabase.functions.invoke('enviar-correo-solicitud', {
        body: {
          record: {
            id: `SIM-${Date.now()}`,
            tipo_servicio: 'hipoteca',
            nombre_completo: nombreLimpio,
            correo_electronico: correoLimpio,
            numero_whatsapp: whatsappLimpio,
            tipo_propiedad: tipoPropiedad || '',
            resultado_calculo: {
              precio_propiedad: Number(precio),
              pago_inicial: Number(actual.pagoInicial.toFixed(2)),
              porc_cuota_inicial_pct: ((porcInicial ?? 0) * 100).toFixed(0),
              monto_prestamo: Number(actual.montoPrestamo.toFixed(2)),
              plazo_anios: anios,
              plazo_meses: actual.plazoMeses,
              tasa_tea_pct: ((tea ?? 0) * 100).toFixed(2),
              cuota_base_mensual: Number(actual.cuotaBase.toFixed(2)),
              seguros_mes1: Number((actual.seguroDesgravamen + actual.seguroInmueble).toFixed(2)),
              pago_mensual_estimado: Number(actual.cuotaTotal.toFixed(2)),
            },
          },
        },
      });
  
      if (errorCorreo) {
        setMensaje('Simulación registrada, pero no se pudo enviar el correo en este momento.');
      } else {
        setMensaje('Simulación registrada y enviada a tu correo electrónico.');
      }
      setEnviando(false);
  
  
  }

  return (
    <div className="space-y-14">
      <section className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Compara tu cuota mensual según el plazo
          </h2>
          {porcInicial !== null && tea !== null && (
            <p className="mt-2 text-sm text-slate-600">
              Cálculo referencial para un inmueble de {formatoUSD(precio)} con{' '}
              {(porcInicial * 100).toFixed(0)}% de cuota inicial y TEA de {(tea * 100).toFixed(2)}%.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {tarjetas.map(({ anios: pl, calculo }) => (
            <div
              key={pl}
              className="border border-slate-200 hover:border-[#006aff] rounded-2xl p-6 bg-white shadow-xs hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">{pl} años fijo</h3>
                <div className="mt-4 bg-slate-50 rounded-xl p-4">
                  <p className="text-[11px] text-slate-500 font-semibold uppercase">
                    Cuota mensual total estimada
                  </p>
                  <p className="text-3xl font-extrabold text-[#006aff] mt-1">
                    {formatoUSD(calculo.cuotaTotal)}
                    <span className="text-sm font-medium text-slate-500">/mes</span>
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div>
                      <span className="block text-[10px] text-slate-400">TEA</span>
                      <strong className="text-slate-900">{((tea ?? 0) * 100).toFixed(2)}%</strong>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400">Préstamo</span>
                      <strong className="text-slate-900">{formatoUSD(calculo.montoPrestamo)}</strong>
                    </div>
                  </div>
                </div>

                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <li>
                    • Cuota inicial: {formatoUSD(calculo.pagoInicial)} ({((porcInicial ?? 0) * 100).toFixed(0)}%)
                  </li>
                  <li>• Cuota base: {formatoUSD(calculo.cuotaBase)}/mes</li>
                  <li>
                    • Seguros mes 1: {formatoUSD(calculo.seguroDesgravamen + calculo.seguroInmueble)}/mes
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => elegirPlazo(pl)}
                className="mt-6 w-full border border-[#006aff] text-[#006aff] hover:bg-blue-50 font-bold text-sm py-2.5 rounded-lg transition cursor-pointer"
              >
                Personalizar {pl} años
              </button>
            </div>
          ))}
        </div>
      </section>
      <section ref={simuladorRef} className="max-w-5xl mx-auto px-6 scroll-mt-24">
      <form
          onSubmit={guardarSimulacion}
          noValidate
          className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm"
        >
          <LogoFormulario />

          <div className="flex flex-wrap items-center justify-between gap-2 pb-5 border-b border-slate-100">


            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Simulador Hipotecario Personalizado
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Ajusta tus datos y recibe tu cronograma referencial por correo.
              </p>
            </div>
            <div className="text-right">
              <span className="block text-[11px] text-slate-500">Cuota total estimada</span>
              <span className="text-2xl font-extrabold text-[#006aff]">
                {formatoUSD(actual.cuotaTotal)}/mes
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 text-xs">
            <label className="flex flex-col gap-1 font-semibold text-slate-700">
              Tipo de propiedad
              <select
                value={tipoPropiedad}
                onChange={(e) => setTipoPropiedad(e.target.value)}
                className="h-10 px-3 rounded-lg border border-slate-300 text-slate-900 bg-white"
              >
                {tiposDisponibles.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 font-semibold text-slate-700">
              Valor de la propiedad (USD)
              <input
                type="number"
                min={0}
                value={precio}
                onChange={(e) => setPrecio(Number(e.target.value || 0))}
                className="h-10 px-3 rounded-lg border border-slate-300 text-slate-900"
              />
              <span className="text-[11px] font-semibold text-red-600">
                Indique el valor aproximado de la vivienda que usted desea adquirir.
              </span>
            </label>


            <label className="flex flex-col gap-1 font-semibold text-slate-700">
              Cuota inicial (%)
              <select
                value={porcInicial ?? ''}
                onChange={(e) => setPorcInicial(Number(e.target.value))}
                className="h-10 px-3 rounded-lg border border-slate-300 text-slate-900 bg-white"
              >
                {cuotasIniciales.map((ci) => (
                  <option key={ci} value={ci}>
                    {(ci * 100).toFixed(0)}% Inicial
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 font-semibold text-slate-700">
              Plazo de financiamiento
              <select
                value={anios ?? ''}
                onChange={(e) => setAnios(Number(e.target.value))}
                className="h-10 px-3 rounded-lg border border-slate-300 text-slate-900 bg-white"
              >
                {plazosDisponibles.map((pl) => (
                  <option key={pl} value={pl}>
                    {pl} años
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 font-semibold text-slate-700">
              Tasa Efectiva Anual (TEA %)
              <select
                value={tea ?? ''}
                onChange={(e) => setTea(Number(e.target.value))}
                className="h-10 px-3 rounded-lg border border-slate-300 text-slate-900 bg-white"
              >
                {teasDisponibles.map((t) => (
                  <option key={t} value={t}>
                    {(t * 100).toFixed(2)}%
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 font-semibold text-slate-700">
              Ingreso mensual neto (USD)
              <input
                type="number"
                min={0}
                required
                value={ingresoMensual}
                onChange={(e) => setIngresoMensual(Number(e.target.value || 0))}
                className="h-10 px-3 rounded-lg border border-slate-300 text-slate-900"
              />
              <span className="text-[11px] font-semibold text-red-600">
                Ingrese su ingreso mensual neto; sin este dato no es posible calcular un valor exacto.
              </span>
            </label>


            <label className="flex flex-col gap-1 font-semibold text-slate-700">
              Nombre completo
              <input
                type="text"
                required
                value={nombreCliente}
                onChange={(e) => setNombreCliente(e.target.value)}
                placeholder="Nombre y apellido"
                className="h-10 px-3 rounded-lg border border-slate-300 text-slate-900"
              />
            </label>

            <label className="flex flex-col gap-1 font-semibold text-slate-700">
              WhatsApp de contacto
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+51 999 999 999"
                className="h-10 px-3 rounded-lg border border-slate-300 text-slate-900"
              />
            </label>

            <label className="flex flex-col gap-1 font-semibold text-slate-700">
              Tu correo electrónico
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="cliente@correo.com"
                className="h-10 px-3 rounded-lg border border-slate-300 text-slate-900"
              />
              <span className="text-[11px] font-normal text-slate-500">
                A este correo se le enviará la información de su hipoteca con los valores que usted seleccionó.
              </span>
            </label>
          </div>

          <div className="mt-5 p-4 rounded-xl bg-slate-50 text-xs text-slate-700 flex flex-wrap justify-between gap-2">
            <span>
              Monto financiado: <strong>{formatoUSD(actual.montoPrestamo)}</strong>
            </span>
            <span>
              Relación cuota / ingreso:{' '}
              <strong>
                {ingresoMensual > 0
                  ? `${((actual.cuotaTotal / ingresoMensual) * 100).toFixed(1)}%`
                  : '—'}
              </strong>
            </span>
          </div>

          {ingresoMensual > 0 && actual.cuotaTotal / ingresoMensual > 0.35 && (
            <p className="mt-3 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Recomendación bancaria: la cuota supera el 35% de su ingreso neto. Considere ampliar el plazo o la cuota inicial; igual puede enviar su solicitud para asesoría personalizada.
            </p>
          )}

          <label className="mt-4 flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={aceptaContacto}
              onChange={(e) => setAceptaContacto(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Autorizo a Inmobiliaria Orlando Peña a contactarme por correo o WhatsApp para dar seguimiento a mi evaluación hipotecaria.
            </span>
          </label>


          {mensaje && (
            <p className="mt-4 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {mensaje}
            </p>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="mt-6 w-full bg-[#ffb91d] hover:bg-amber-400 text-[#002e50] font-extrabold text-sm py-3 rounded-xl transition cursor-pointer disabled:opacity-60"
          >
            {enviando ? 'Guardando evaluación...' : 'Generar Reporte y Enviar Cronograma'}
          </button>
        </form>
      </section>
    </div>
  );
}
