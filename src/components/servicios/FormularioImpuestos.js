'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import LogoFormulario from '@/components/ui/LogoFormulario';



export default function FormularioImpuestos() {
  const [operaciones, setOperaciones] = useState([]);
  const [tiposPropiedad, setTiposPropiedad] = useState([]);
  const [uitVigente, setUitVigente] = useState('');

  const [form, setForm] = useState({
    nombre_completo: '',
    numero_whatsapp: '',
    correo_electronico: '',
    operacion_impuesto: '',
    tipo_propiedad: '',
    valor_inmueble_soles: '',
  });

  const [enviando, setEnviando] = useState(false);
  const [enviadoOk, setEnviadoOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    cargarCatalogos();
  }, []);

  const cargarCatalogos = async () => {
    const [resOps, resTipos, resUit] = await Promise.all([
      supabase.from('lov_operacion_impuesto').select('nombre'),
      supabase.from('lov_tipo_propiedad').select('tipo_propiedad').eq('aplica_valorizacion', 'Si'),
      supabase.from('configuracion_sistema').select('valor').eq('clave', 'uit_actual').single(),
    ]);

    if (resOps.data) setOperaciones(resOps.data.map((o) => o.nombre));
    if (resTipos.data) setTiposPropiedad(resTipos.data.map((t) => t.tipo_propiedad));
    if (resUit.data) setUitVigente(String(resUit.data.valor));
  };

  const handleChange = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setErrorMsg('');

    const payload = {
      tipo_servicio: 'impuestos',
      nombre_completo: form.nombre_completo.trim(),
      numero_whatsapp: form.numero_whatsapp.trim(),
      correo_electronico: form.correo_electronico.trim(),
      operacion_impuesto: form.operacion_impuesto,
      tipo_propiedad: form.tipo_propiedad,
      valor_inmueble_soles: Number(form.valor_inmueble_soles),
    };

    const { error } = await supabase.from('solicitud_servicio_web').insert([payload]);

    if (error) {
      setErrorMsg('Error al procesar el cálculo: ' + error.message);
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
          ¡Cálculo de impuestos enviado a tu correo!
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-700">
          Hemos enviado la liquidación referencial completa (Alcabala e Impuesto a la Renta) a{' '}
          <strong>{form.correo_electronico}</strong>. Si no lo ves en tu bandeja principal, por favor{' '}
          <strong>revisa tu carpeta de Spam o Correo no deseado</strong>.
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
            * Escriba correctamente su correo electrónico porque allí le enviaremos el detalle de impuestos.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">¿Qué operación vas a realizar? *</label>
            <select required value={form.operacion_impuesto} onChange={(e) => handleChange('operacion_impuesto', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
              <option value="">-- Seleccionar Operación --</option>
              {operaciones.map((op) => (<option key={op} value={op}>{op}</option>))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Tipo de Propiedad *</label>
            <select required value={form.tipo_propiedad} onChange={(e) => handleChange('tipo_propiedad', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3">
              <option value="">-- Seleccionar Tipo --</option>
              {tiposPropiedad.map((tp) => (<option key={tp} value={tp}>{tp}</option>))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Valor de la Propiedad en Soles (S/) *
            </label>
            <input type="number" step="any" min="1" required placeholder="Ej. 1200000" value={form.valor_inmueble_soles} onChange={(e) => handleChange('valor_inmueble_soles', e.target.value)} className="h-10 w-full rounded-lg border border-slate-300 px-3 font-semibold" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-500">
              UIT Vigente Aplicada (Solo Lectura)
            </label>
            <input
              type="text"
              readOnly
              value={uitVigente ? `S/ ${Number(uitVigente).toLocaleString('es-PE')}` : 'Cargando...'}
              className="h-10 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 font-semibold text-slate-600"
            />
          </div>
        </div>

        <button type="submit" disabled={enviando} className="w-full rounded-xl bg-[#006aff] py-3.5 text-sm font-extrabold text-white shadow-lg hover:bg-blue-700 disabled:opacity-50">
          {enviando ? 'Procesando cálculo...' : 'Recibir Cálculo de Impuestos Gratis por Correo'}
        </button>
      </form>
    </div>
  );
}
