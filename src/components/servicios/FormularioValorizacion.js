'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import SelectorUbicacionPublico from '@/components/servicios/SelectorUbicacionPublico';
import LogoFormulario from '@/components/ui/LogoFormulario';



export default function FormularioValorizacion() {
  const [tiposPropiedad, setTiposPropiedad] = useState([]);
  const [opcionesSiNo, setOpcionesSiNo] = useState([]);
  const [plazosVenta, setPlazosVenta] = useState([]);
  const [ubicacionId, setUbicacionId] = useState('');

  const [form, setForm] = useState({
    nombre_completo: '',
    numero_whatsapp: '',
    correo_electronico: '',
    tipo_propiedad: '',
    area_m2: '',
    antiguedad_anios: '',
    tiene_cochera: '',
    frente_a_parque: '',
    cerca_avenida_principal: '',
    documentos_en_regla: '',
    quiero_vender_en: '',
  });

  const [enviando, setEnviando] = useState(false);
  const [enviadoOk, setEnviadoOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    cargarCatalogos();
  }, []);

  const cargarCatalogos = async () => {
    const [resTipos, resSiNo, resPlazos] = await Promise.all([
      supabase.from('lov_tipo_propiedad').select('tipo_propiedad').eq('aplica_valorizacion', 'Si'),
      supabase.from('lov_si_no').select('si_no'),
      supabase.from('lov_quiero_vender_en').select('nombre'),
    ]);

    if (resTipos.data) setTiposPropiedad(resTipos.data.map((t) => t.tipo_propiedad));
    if (resSiNo.data) setOpcionesSiNo(resSiNo.data.map((s) => s.si_no));
    if (resPlazos.data) setPlazosVenta(resPlazos.data.map((p) => p.nombre));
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

    const payload = {
      tipo_servicio: 'valorizacion',
      nombre_completo: form.nombre_completo.trim(),
      numero_whatsapp: form.numero_whatsapp.trim(),
      correo_electronico: form.correo_electronico.trim(),
      ubicacion_territorial_id: Number(ubicacionId),
      tipo_propiedad: form.tipo_propiedad,
      area_m2: Number(form.area_m2),
      antiguedad_anios: Number(form.antiguedad_anios || 0),
      tiene_cochera: form.tiene_cochera,
      frente_a_parque: form.frente_a_parque,
      cerca_avenida_principal: form.cerca_avenida_principal,
      documentos_en_regla: form.documentos_en_regla,
      quiero_vender_en: form.quiero_vender_en,
    };

    const { error } = await supabase.from('solicitud_servicio_web').insert([payload]);

    if (error) {
      setErrorMsg('No se pudo procesar tu solicitud: ' + error.message);
    } else {
      setEnviadoOk(true);
    }
    setEnviando(false);
  };

  if (enviadoOk) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center shadow-sm">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-xl font-bold text-white">
          ✓
        </div>
        <h3 className="text-xl font-extrabold text-[#002e50]">
          ¡Informe enviado a tu correo electrónico!
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-700">
          Hemos enviado el resultado detallado de la valorización de tu propiedad a{' '}
          <strong>{form.correo_electronico}</strong>. Si no lo ves en tu bandeja principal en los
          próximos 2 minutos, por favor <strong>revisa tu carpeta de Spam o Correo no deseado</strong>.
        </p>
        <Link
          href="/agendar-cita"
          className="mt-6 inline-block rounded-xl bg-[#006aff] px-6 py-3 text-xs font-extrabold text-white shadow hover:bg-blue-700"
        >
          Agendar una Cita con un Especialista →
        </Link>

      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-md">
      <LogoFormulario />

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
            * Escriba correctamente su correo electrónico porque allí le enviaremos el informe de valorización.
          </p>
        </div>

        <SelectorUbicacionPublico onSeleccionarDistrito={setUbicacionId} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Tipo de Propiedad *</label>
            <select required value={form.tipo_propiedad} onChange={(e) => handleChange('tipo_propiedad', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
              <option value="">-- Seleccionar --</option>
              {tiposPropiedad.map((tp) => (<option key={tp} value={tp}>{tp}</option>))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Área Total (m²) *</label>
            <input type="number" step="any" min="1" required value={form.area_m2} onChange={(e) => handleChange('area_m2', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Antigüedad (años) *</label>
            <input type="number" min="0" required value={form.antiguedad_anios} onChange={(e) => handleChange('antiguedad_anios', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">¿Tiene cochera? *</label>
            <select required value={form.tiene_cochera} onChange={(e) => handleChange('tiene_cochera', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
              <option value="">-- Seleccionar --</option>
              {opcionesSiNo.map((op) => (<option key={op} value={op}>{op}</option>))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">¿Está frente a parque? *</label>
            <select required value={form.frente_a_parque} onChange={(e) => handleChange('frente_a_parque', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
              <option value="">-- Seleccionar --</option>
              {opcionesSiNo.map((op) => (<option key={op} value={op}>{op}</option>))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">¿Cerca a avenida principal? *</label>
            <select required value={form.cerca_avenida_principal} onChange={(e) => handleChange('cerca_avenida_principal', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
              <option value="">-- Seleccionar --</option>
              {opcionesSiNo.map((op) => (<option key={op} value={op}>{op}</option>))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">¿Documentos en regla? *</label>
            <select required value={form.documentos_en_regla} onChange={(e) => handleChange('documentos_en_regla', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
              <option value="">-- Seleccionar --</option>
              {opcionesSiNo.map((op) => (<option key={op} value={op}>{op}</option>))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">¿Cuándo quieres vender? *</label>
          <select required value={form.quiero_vender_en} onChange={(e) => handleChange('quiero_vender_en', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
            <option value="">-- Seleccionar Plazo --</option>
            {plazosVenta.map((plazo) => (<option key={plazo} value={plazo}>{plazo}</option>))}
          </select>
        </div>

        <button type="submit" disabled={enviando} className="w-full rounded-xl bg-[#006aff] py-3.5 text-sm font-extrabold text-white shadow-lg hover:bg-blue-700 disabled:opacity-50">
          {enviando ? 'Procesando solicitud...' : 'Recibir mi Valorización Gratis por Correo'}
        </button>
      </form>
    </div>
  );
}
