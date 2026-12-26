'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase'; // Verifica si tu ruta es @/lib/supabase o @/utils/supabase

export default function ModalValidacionTipoCambio({ onActualizado }) {
  const [mostrarModal, setMostrarModal] = useState(false);
  const [tipoCambio, setTipoCambio] = useState('');
  const [ultimaFecha, setUltimaFecha] = useState('');
  const [guardando, setGuardando] = useState(false);


  useEffect(() => {
    verificarTipoCambioDiario();
  }, []);

  const verificarTipoCambioDiario = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // 1. Verificar si es Administrador (rol_id_fk = 8)
    const { data: perfil } = await supabase
      .from('usuario_autenticado')
      .select('rol_id_fk')
      .eq('usuario_id', user.id)
      .single();

    if (perfil?.rol_id_fk !== 8) return;

    // 2. Consultar el último valor vigente de tipo_cambio_usd en configuracion_sistema
    const { data: config, error: configError } = await supabase
      .from('configuracion_sistema')
      .select('valor, updated_at')
      .eq('clave', 'tipo_cambio_usd')
      .maybeSingle();

    if (configError || !config) return;

    setTipoCambio(config.valor !== null && config.valor !== undefined ? String(config.valor) : '');
    setUltimaFecha(config.updated_at);

    // 3. Comparar fecha actual (Lima) vs última confirmación
    const hoyLima = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
    const fechaConfigLima = new Date(config.updated_at).toLocaleDateString('en-CA', {
      timeZone: 'America/Lima',
    });

    if (hoyLima !== fechaConfigLima) {
      setMostrarModal(true);
    }
  };

  const confirmarOActualizar = async (e) => {
    e.preventDefault();
    const valorNormalizado = String(tipoCambio).replace(',', '.').trim();
    const valorNumerico = parseFloat(valorNormalizado);
    if (isNaN(valorNumerico) || valorNumerico <= 0) {
      alert('Ingresa un tipo de cambio válido mayor a 0.');
      return;
    }

    setGuardando(true);
    const { data: { user } } = await supabase.auth.getUser();

    const { data: filasActualizadas, error } = await supabase
      .from('configuracion_sistema')
      .update({
        valor: valorNumerico,
        updated_by: user?.id ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('clave', 'tipo_cambio_usd')
      .select('valor');

    if (error) {
      setGuardando(false);
      alert(`No se pudo actualizar el Tipo de Cambio: ${error.message}`);
      return;
    }

    if (!filasActualizadas || filasActualizadas.length === 0) {
      setGuardando(false);
      alert('No se modificó ninguna fila en configuracion_sistema. Verifica el rol del usuario.');
      return;
    }

    await supabase.from('sistema_log').insert({
      fecha_hora: new Date().toISOString(),
      tabla: 'configuracion_sistema',
      estado: 'OK',
      mensaje_detalle: `Admin confirmó/actualizó tipo_cambio_usd a ${valorNumerico}`,
    });

    setMostrarModal(false);
    setGuardando(false);
    if (onActualizado) onActualizado();
  };


  if (!mostrarModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          Validación Diaria de Parámetros
        </span>
        <h3 className="mt-2 text-lg font-bold text-slate-900">
          Confirmar Tipo de Cambio del Día (PEN / USD)
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Última confirmación:{' '}
          <strong>
            {ultimaFecha
              ? new Date(ultimaFecha).toLocaleString('es-PE', { timeZone: 'America/Lima' })
              : 'Pendiente'}
          </strong>
          . Este valor se usa en los cálculos automáticos de Valorización e Impuestos.
        </p>

        <form onSubmit={confirmarOActualizar} className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Tipo de Cambio Actual (Soles por $1 USD)
            </label>
            <input
              type="number"
              step="0.0001"
              value={tipoCambio}
              onChange={(e) => setTipoCambio(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-lg font-semibold focus:border-[#006aff] focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={guardando}
            className="w-full rounded-lg bg-[#006aff] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {guardando ? 'Guardando...' : `Confirmar S/ ${tipoCambio} para hoy`}
          </button>
        </form>
      </div>
    </div>
  );
}
