'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import SelectorUbicacionPublico from '@/components/servicios/SelectorUbicacionPublico';
import LogoFormulario from '@/components/ui/LogoFormulario';


export default function FormularioAgendaCita() {
  const [serviciosCita, setServiciosCita] = useState([]);
  const [horariosCita, setHorariosCita] = useState([]);
  const [opcionesSiNo, setOpcionesSiNo] = useState([]);
  const [ubicacionId, setUbicacionId] = useState('');
  const [archivoVoucher, setArchivoVoucher] = useState(null);

  const [form, setForm] = useState({
    nombre_completo: '',
    numero_whatsapp: '',
    correo_electronico: '',
    servicio_cita: '',
    referencia_zona: '',
    fecha_preferida_cita: '',
    horario_cita: '',
    motivo_detalles: '',
    realizo_pago: '',
  });

  const [enviando, setEnviando] = useState(false);
  const [enviadoOk, setEnviadoOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    cargarCatalogos();
  }, []);

  const cargarCatalogos = async () => {
    const [resServ, resHor, resSiNo] = await Promise.all([
      supabase.from('lov_servicio_cita').select('nombre'),
      supabase.from('lov_horario_cita').select('nombre'),
      supabase.from('lov_si_no').select('si_no'),
    ]);

    if (resServ.data) setServiciosCita(resServ.data.map((s) => s.nombre));
    if (resHor.data) setHorariosCita(resHor.data.map((h) => h.nombre));
    if (resSiNo.data) setOpcionesSiNo(resSiNo.data.map((o) => o.si_no));
  };

  const handleChange = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!ubicacionId) {
      setErrorMsg('Por favor selecciona Departamento, Provincia y Distrito.');
      return;
    }

    setEnviando(true);
    setErrorMsg('');

    try {
      let urlVoucherSubido = null;

      if (archivoVoucher) {
        const ext = archivoVoucher.name.split('.').pop();
        const nombreArchivo = `voucher_${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('vouchers-citas')
          .upload(nombreArchivo, archivoVoucher);

        if (uploadError) throw new Error('Error al subir voucher: ' + uploadError.message);

        const { data: urlData } = supabase.storage
          .from('vouchers-citas')
          .getPublicUrl(nombreArchivo);

        urlVoucherSubido = urlData?.publicUrl || null;
      }

      const payload = {
        tipo_servicio: 'cita_asesoria',
        nombre_completo: form.nombre_completo.trim(),
        numero_whatsapp: form.numero_whatsapp.trim(),
        correo_electronico: form.correo_electronico.trim(),
        servicio_cita: form.servicio_cita,
        ubicacion_territorial_id: Number(ubicacionId),
        referencia_zona: form.referencia_zona.trim() || null,
        fecha_preferida_cita: form.fecha_preferida_cita,
        horario_cita: form.horario_cita,
        motivo_detalles: form.motivo_detalles.trim() || null,
        realizo_pago: form.realizo_pago || null,
        voucher_pago_url: urlVoucherSubido,
      };

      const { error } = await supabase.from('solicitud_servicio_web').insert([payload]);
      if (error) throw error;

      setEnviadoOk(true);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setEnviando(false);
    }
  };

  if (enviadoOk) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-xl font-bold text-white">
          ✓
        </div>
        <h3 className="text-xl font-extrabold text-[#002e50]">
          ¡Solicitud de cita registrada con éxito!
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-700">
          Hemos enviado la confirmación de tu cita a <strong>{form.correo_electronico}</strong> (si no lo ves,
          revisa tu carpeta de Spam) y validaremos tu horario por WhatsApp al{' '}
          <strong>{form.numero_whatsapp}</strong>.
        </p>
        <button
          type="button"
          onClick={() => setEnviadoOk(false)}
          className="mt-6 rounded-xl bg-[#002e50] px-5 py-2.5 text-xs font-bold text-white"
        >
          Agendar otra cita
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-md">
      <LogoFormulario />

      <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">

        <strong>¿Por qué asegurar tu asesoría personalizada?</strong> Contar con un diagnóstico técnico,
        legal y comparativo real de tu zona te permite defender el <strong>justiprecio de tu propiedad</strong>,
        evitar descuentos innecesarios y cerrar una venta segura sin contratiempos notariales.
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-700">{errorMsg}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 text-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Nombres y Apellidos *</label>
            <input type="text" required value={form.nombre_completo} onChange={(e) => handleChange('nombre_completo', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Número de WhatsApp *</label>
            <input type="tel" required value={form.numero_whatsapp} onChange={(e) => handleChange('numero_whatsapp', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3" />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Correo Electrónico *</label>
          <input type="email" required value={form.correo_electronico} onChange={(e) => handleChange('correo_electronico', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3" />
          <p className="mt-1 text-[11px] font-medium text-amber-700">
            * Escriba correctamente su correo electrónico porque allí le enviaremos la confirmación de su cita.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Servicio Especializado Requerido *</label>
          <select required value={form.servicio_cita} onChange={(e) => handleChange('servicio_cita', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
            <option value="">-- Seleccionar Servicio --</option>
            {serviciosCita.map((s) => (<option key={s} value={s}>{s}</option>))}
          </select>
        </div>

        <SelectorUbicacionPublico onSeleccionarDistrito={setUbicacionId} />

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Referencia o Urbanización</label>
          <input type="text" placeholder="Ej. Urb. Valle Hermoso / Cerca a Av. Benavides" value={form.referencia_zona} onChange={(e) => handleChange('referencia_zona', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Fecha Preferida *</label>
            <input type="date" required value={form.fecha_preferida_cita} onChange={(e) => handleChange('fecha_preferida_cita', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Horario Preferido *</label>
            <select required value={form.horario_cita} onChange={(e) => handleChange('horario_cita', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
              <option value="">-- Seleccionar Horario --</option>
              {horariosCita.map((h) => (<option key={h} value={h}>{h}</option>))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Cuéntanos brevemente sobre tu propiedad o consulta</label>
          <textarea rows={3} value={form.motivo_detalles} onChange={(e) => handleChange('motivo_detalles', e.target.value)} className="w-full rounded-lg border border-slate-300 p-3" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">¿Ya realizaste el pago previo?</label>
            <select value={form.realizo_pago} onChange={(e) => handleChange('realizo_pago', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
              <option value="">-- Seleccionar --</option>
              {opcionesSiNo.map((op) => (<option key={op} value={op}>{op}</option>))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Adjuntar Voucher (Imagen o PDF)</label>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => setArchivoVoucher(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#002e50] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-slate-800"
            />
          </div>
          </div>

<button
  type="submit"
  disabled={enviando}
  className="w-full rounded-xl bg-[#006aff] py-3.5 text-sm font-extrabold text-white shadow-lg hover:bg-blue-700 disabled:opacity-50"
>
  {enviando ? 'Subiendo y registrando cita...' : 'Asegurar y Confirmar mi Cita'}
</button>
</form>
</div>
);
}
