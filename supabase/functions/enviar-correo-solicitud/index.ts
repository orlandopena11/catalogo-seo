import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'; 
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import nodemailer from "npm:nodemailer@6.9.16";

const GMAIL_USER = Deno.env.get('GMAIL_USER')!;
const GMAIL_APP_PASSWORD = Deno.env.get('GMAIL_APP_PASSWORD')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);


  try {
    const payload = await req.json();
    const record = payload.record;

    if (!record || !record.correo_electronico) {
      return new Response(JSON.stringify({ error: 'Sin correo destinatario' }), { status: 400 });
    }

    const calc = record.resultado_calculo || {};
    let asunto = 'Confirmación de solicitud - Inmobiliaria Orlando Peña';
    let htmlBody = `<p>Hola <strong>${record.nombre_completo}</strong>, hemos recibido tu solicitud.</p>`;

    if (record.tipo_servicio === 'valorizacion') {
      asunto = 'Informe de Valorización Estimada de tu Propiedad';
      htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
          <h2 style="color: #002e50; margin-top: 0;">Valorización Comercial Estimada</h2>
          <p>Hola <strong>${record.nombre_completo}</strong>,</p>
          <p>De acuerdo con las características de tu <strong>${record.tipo_propiedad}</strong> (${record.area_m2} m²) y la estadística oficial de tu distrito (${calc.trimestre_referencia || 'vigente'}):</p>
          <div style="background: #f0fdf4; border-left: 4px solid #059669; padding: 16px; margin: 18px 0;">
            <div style="font-size: 13px; color: #475569;">Valor Comercial Estimado:</div>
            <div style="font-size: 26px; font-weight: bold; color: #065f46; margin: 4px 0;">
              US$ ${Number(calc.valor_final_usd || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
            <div style="font-size: 13px; color: #475569;">
              Equivalente en Soles: <strong>S/ ${Number(calc.valor_final_sol || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</strong> (T.C. S/ ${calc.tipo_cambio_usd})
            </div>
          </div>
          <p style="font-size: 13px; color: #475569;">¿Deseas obtener el justiprecio exacto con visita técnica y estrategia de venta? Agenda una sesión personalizada con nuestro equipo.</p>
        </div>
      `;
    } else if (record.tipo_servicio === 'impuestos') {
      asunto = 'Liquidación Referencial de Impuestos Inmobiliarios (Alcabala / Renta)';
      htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
          <h2 style="color: #002e50; margin-top: 0;">Cálculo Referencial de Impuestos Inmobiliarios</h2>
          <p>Hola <strong>${record.nombre_completo}</strong> (${record.operacion_impuesto || ''}):</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin: 16px 0;">
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Valor del Inmueble</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">S/ ${Number(calc.valor_inmueble_soles || 0).toLocaleString('es-PE')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>UIT Vigente Aplicada</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">S/ ${Number(calc.uit_aplicada || 0).toLocaleString('es-PE')}</td></tr>
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Tramo Inafecto (10 UIT)</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">S/ ${Number(calc.tramo_inafecto_10_uit || 0).toLocaleString('es-PE')}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Monto Afecto a Alcabala</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">S/ ${Number(calc.monto_afecto_alcabala || 0).toLocaleString('es-PE')}</td></tr>
            <tr style="background: #eff6ff;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Cálculo Alcabala Comprador (3%)</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; color: #1d4ed8;">S/ ${Number(calc.alcabala_comprador_sol || 0).toLocaleString('es-PE')} (US$ ${calc.alcabala_comprador_usd})</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Costo Adquisición Estimado (80%)</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">S/ ${Number(calc.costo_adquisicion_estimado || 0).toLocaleString('es-PE')}</td></tr>
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Renta Neta Estimada</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">S/ ${Number(calc.renta_neta_estimada || 0).toLocaleString('es-PE')}</td></tr>
            <tr style="background: #f0fdf4;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Cálculo Renta 2da Categoría Vendedor (5%)</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; color: #047857;">S/ ${Number(calc.impuesto_renta_vendedor_sol || 0).toLocaleString('es-PE')} (US$ ${calc.impuesto_renta_vendedor_usd})</td></tr>
          </table>
        </div>
      `;
    } else if (record.tipo_servicio === 'cita_asesoria') {
      asunto = 'Confirmación de Reserva de Cita - Inmobiliaria Orlando Peña';
      htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
          <h2 style="color: #002e50; margin-top: 0;">Solicitud de Cita Recibida</h2>
          <p>Hola <strong>${record.nombre_completo}</strong>,</p>
          <p>Hemos registrado tu solicitud para <strong>${record.servicio_cita}</strong> en la fecha <strong>${record.fecha_preferida_cita}</strong> (${record.horario_cita}).</p>
          <p>Nos comunicaremos contigo al <strong>${record.numero_whatsapp}</strong> para confirmar tu sesión.</p>
        </div>
      `;
    } else if (record.tipo_servicio === 'hipoteca') {
      asunto = 'Resumen de tu Simulación Hipotecaria - Inmobiliaria Orlando Peña';
      htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
          <h2 style="color: #002e50; margin-top: 0;">Simulación Hipotecaria Referencial</h2>
          <p>Hola <strong>${record.nombre_completo}</strong>,</p>
          <p>Este es el detalle calculado para tu <strong>${record.tipo_propiedad || ''}</strong>:</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin: 16px 0;">
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Valor de la Propiedad</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">US$ ${Number(calc.precio_propiedad || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Cuota Inicial (${calc.porc_cuota_inicial_pct}%)</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">US$ ${Number(calc.pago_inicial || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr>
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Monto Financiado</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">US$ ${Number(calc.monto_prestamo || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Plazo y TEA</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${calc.plazo_anios} años (${calc.plazo_meses} meses) · TEA ${calc.tasa_tea_pct}%</td></tr>
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Cuota Base Mensual</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">US$ ${Number(calc.cuota_base_mensual || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Seguros Mes 1 (Desgravamen + Inmueble)</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">US$ ${Number(calc.seguros_mes1 || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr>
            <tr style="background: #eff6ff;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Cuota Total Mensual Estimada</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; color: #1d4ed8;">US$ ${Number(calc.pago_mensual_estimado || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr>
          </table>
          <p style="font-size: 13px; color: #475569;">Un asesor de nuestro equipo te contactará al <strong>${record.numero_whatsapp}</strong> para revisar opciones bancarias según tu perfil.</p>
        </div>
      `;
    } else if (record.tipo_servicio === 'asignacion_prestamista') {
      const sim = calc.simulacion || null;
      const bloqueSimulacion = sim
        ? `
          <h3 style="color: #002e50; font-size: 14px; margin: 18px 0 8px;">Simulación Hipotecaria Realizada en Nuestra Plataforma</h3>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px;">
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Tipo de Inmueble</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${sim.tipo_propiedad || 'No especificado'}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Valor del Inmueble</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">US$ ${Number(sim.precio_propiedad || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr>
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Cuota Inicial</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">US$ ${Number(sim.pago_inicial || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} (${Number(sim.porc_cuota_inicial || 0).toFixed(1)}%)</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Monto Préstamo Solicitado</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; color: #047857;">US$ ${Number(sim.monto_prestamo || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} (LTV: ${Number(sim.ltv || 0).toFixed(1)}%)</td></tr>
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Plazo</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${sim.plazo_meses || 0} meses (${Math.round(Number(sim.plazo_meses || 0) / 12)} años)</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>TEA Referencial</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${(Number(sim.tasa_tea || 0) * 100).toFixed(2)}%</td></tr>
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Cuota Mensual Estimada</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; color: #1d4ed8;">US$ ${Number(sim.pago_mensual_estimado || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })} / mes</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Ingreso Mensual Declarado</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">US$ ${Number(sim.ingreso_mensual || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr>
          </table>
        `
        : '';

      asunto = `Cliente Referido para Crédito Hipotecario: ${calc.cliente_nombre || 'Cliente'} - Inmobiliaria Orlando Peña`;
      htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 620px; margin: auto; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
          <h2 style="color: #002e50; margin-top: 0;">Derivación Oficial de Cliente Referido — Crédito Hipotecario</h2>
          <p>Estimado(a) <strong>${record.nombre_completo}</strong>,</p>
          <p>Por medio de la presente te referimos formalmente a un cliente interesado en financiamiento hipotecario captado y precalificado por <strong>Inmobiliaria Orlando Peña</strong>:</p>
          <h3 style="color: #002e50; font-size: 14px; margin: 16px 0 8px;">Datos de Contacto del Cliente Referido</h3>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 12px;">
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Nombre Completo</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold;">${calc.cliente_nombre || ''}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Teléfono / WhatsApp</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold;">${calc.cliente_whatsapp || ''}</td></tr>
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Correo Electrónico</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${calc.cliente_correo || ''}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Monto Estimado Préstamo</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; color: #047857;">US$ ${Number(calc.monto_estimado_usd || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td></tr>
            <tr style="background: #eff6ff;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Resumen / Coordinación</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${calc.detalle || 'Contactar al cliente a la brevedad'}</td></tr>
          </table>
          ${bloqueSimulacion}
          <p style="font-size: 12px; color: #475569; background: #fef9c3; padding: 10px; border-radius: 8px; border: 1px solid #fde047;">
            <strong>Nota de Referido Comercial:</strong> Este cliente ha sido derivado oficialmente por <strong>Inmobiliaria Orlando Peña</strong> bajo nuestro acuerdo de comisión por colocación hipotecaria. Agradeceremos confirmarnos la recepción y el avance de su evaluación.
          </p>
        </div>
      `;
    } else if (record.tipo_servicio === 'asignacion_servicio') {

      asunto = `Nuevo Servicio Asignado (${calc.servicio_nombre || 'Servicio'}): ${calc.cliente_nombre || 'Cliente'}`;
      htmlBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
          <h2 style="color: #002e50; margin-top: 0;">Orden de Ejecución de Servicio Inmobiliario</h2>
          <p>Hola <strong>${record.nombre_completo}</strong>,</p>
          <p>Se te ha asignado la ejecución de un nuevo servicio:</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin: 16px 0;">
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Servicio a Ejecutar</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0; font-weight: bold; color: #1d4ed8;">${calc.servicio_nombre || ''}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Cliente</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${calc.cliente_nombre || ''}</td></tr>
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>WhatsApp</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${calc.cliente_whatsapp || ''}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Correo del Cliente</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${calc.cliente_correo || ''}</td></tr>
            <tr style="background: #f8fafc;"><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Fecha Compromiso</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${calc.fecha_compromiso || 'Por coordinar'}</td></tr>
            <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Observaciones</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${calc.detalle || '-'}</td></tr>
          </table>
          <p style="font-size: 12px; color: #64748b;">Recuerda registrar el avance y entregable en el panel de gestión al finalizar.</p>
        </div>
      `;
    }


    const transporter = nodemailer.createTransport({
      host: "smtp" + "." + "gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_APP_PASSWORD,
      },
    });

    await transporter.sendMail({
      from: `"Inmobiliaria Orlando Peña" <${GMAIL_USER}>`,
      to: record.correo_electronico,
      subject: asunto,
      html: htmlBody,
    });



    await supabase.from('sistema_log').insert({
      fecha_hora: new Date().toISOString(),
      tabla: 'solicitud_servicio_web',
      estado: 'OK',
      mensaje_detalle: `Correo Gmail SMTP enviado a ${record.correo_electronico} | Solicitud: ${record.id}`,
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    await supabase.from('sistema_log').insert({
      fecha_hora: new Date().toISOString(),
      tabla: 'solicitud_servicio_web',
      estado: 'ERROR',
      mensaje_detalle: `Error Gmail SMTP: ${err instanceof Error ? err.message : String(err)}`,
    });

    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

