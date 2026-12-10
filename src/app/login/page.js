'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [cargando, setCargando] = useState(false);
  const [verificandoSesion, setVerificandoSesion] = useState(true);

  useEffect(() => {
    let activo = true;

    async function validarYRedirigir(session) {
      const user = session?.user || null;
      if (!user) {
        if (activo) setVerificandoSesion(false);
        return;
      }

      const correo = String(user.email || '').trim().toLowerCase();
      const hoyIso = new Date().toISOString().split('T')[0];

      const { data: perfilBD } = await supabase
        .from('usuario_autenticado')
        .select('usuario_id, estado_cuenta, rol_id_fk')
        .eq('correo', correo)
        .maybeSingle();

      if (!perfilBD) {
        await supabase.auth.signOut();
        if (activo) setVerificandoSesion(false);
        alert('Acceso denegado: este correo no tiene una cuenta con rol asignado. Postula primero desde "Anunciar".');
        return;
      }

      const estado = String(perfilBD.estado_cuenta || '').toLowerCase().trim();
      if (estado === 'suspendido') {
        await supabase.auth.signOut();
        if (activo) setVerificandoSesion(false);
        alert('Acceso restringido: tu cuenta se encuentra SUSPENDIDA.');
        return;
      }

      const cambios = { usuario_id: user.id, ultimo_acceso: hoyIso, fecha_actualizacion: hoyIso };
      if (estado === 'pendiente') cambios.verificado = true;
      await supabase.from('usuario_autenticado').update(cambios).eq('correo', correo);

      const { data: permData } = await supabase.rpc('obtener_permisos_usuario', { p_usuario_id: user.id });
      const pRow = Array.isArray(permData) ? permData[0] : permData;

      if (pRow && (pRow.permiso_insertar || pRow.permiso_modificar || pRow.permiso_eliminar || pRow.permiso_aprobar)) {
        router.replace('/admin');
      } else {
        router.replace('/');
      }
    }

    supabase.auth.getSession().then(({ data }) => validarYRedirigir(data?.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) validarYRedirigir(session);
    });

    return () => {
      activo = false;
      listener?.subscription?.unsubscribe();
    };
  }, [router]);

  async function manejarLoginEmail(e) {
    e.preventDefault();
    const correoLimpio = email.trim().toLowerCase();
    if (!correoLimpio) return;

    setCargando(true);
    try {
      const { data: usuarioBD, error: errBd } = await supabase
        .from('usuario_autenticado')
        .select('usuario_id, estado_cuenta, rol_id_fk')
        .eq('correo', correoLimpio)
        .maybeSingle();

      if (errBd) throw errBd;

      if (!usuarioBD) {
        alert('Acceso restringido: el correo ingresado no figura con usuario y rol asignado. Si deseas unirte, postula en "Anunciar".');
        return;
      }

      const estado = String(usuarioBD.estado_cuenta || '').toLowerCase().trim();
      if (estado !== 'activo' && estado !== 'pendiente') {
        alert(`Acceso restringido: tu cuenta se encuentra en estado ${estado.toUpperCase()}.`);
        return;
      }

      const { error: errOtp } = await supabase.auth.signInWithOtp({
        email: correoLimpio,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (errOtp) throw errOtp;

      alert('¡Enlace de acceso enviado! Revisa tu bandeja de entrada para ingresar.');
      setEmail('');
    } catch (err) {
      alert('Error al iniciar sesión: ' + err.message);
    } finally {
      setCargando(false);
    }
  }

  async function manejarOAuth(provider) {
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/login`,
      },
    });
  }

  if (verificandoSesion) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm font-semibold">
        Verificando credenciales de acceso...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full p-8 relative">
        <Link
          href="/"
          title="Cerrar y volver al catálogo"
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-800 text-lg font-bold"
        >
          ✕
        </Link>

        <div className="flex flex-col items-center text-center mb-6">
          <Link href="/">
            <img src="/logo.jpg" alt="Inmobiliaria Orlando Peña" className="h-16 w-16 object-contain rounded mb-3" />
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900">Inicia sesión</h1>
          <p className="text-xs text-slate-500 mt-1">
            Exclusivo para administradores, colaboradores y socios registrados
          </p>
        </div>

        <form onSubmit={manejarLoginEmail} className="flex flex-col gap-4 text-sm">
          <div>
            <label className="font-bold text-slate-800 text-xs block mb-1.5">
              Dirección de correo electrónico *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@empresa.com"
              className="w-full h-11 border border-slate-300 rounded-lg px-3.5 focus:outline-none focus:border-[#006aff]"
            />
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-[#006aff] hover:bg-blue-700 text-white font-bold py-3 rounded-full text-sm transition cursor-pointer shadow-xs"
          >
            {cargando ? 'Verificando usuario...' : 'Continuar'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px bg-slate-200 flex-1" />
          <span>o</span>
          <div className="h-px bg-slate-200 flex-1" />
        </div>

        <div className="flex flex-col gap-3 text-sm font-semibold text-slate-800">
          <button
            type="button"
            onClick={() => manejarOAuth('google')}
            className="w-full h-11 border border-slate-300 hover:bg-slate-50 rounded-lg flex items-center justify-center gap-3 transition cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
              <path fill="#34A853" d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.2 7.24 24 12 24Z" />
              <path fill="#FBBC05" d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.02C.37 7.47 0 8.94 0 10.5s.37 3.03 1.02 4.32l4.01-3.14Z" />
              <path fill="#EA4335" d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.02 6.82l4.01 3.14c.98-2.94 3.73-5.21 6.97-5.21Z" />
            </svg>
            <span>Continuar con Google</span>
          </button>

          <button
            type="button"
            onClick={() => manejarOAuth('facebook')}
            className="w-full h-11 border border-slate-300 hover:bg-slate-50 rounded-lg flex items-center justify-center gap-3 transition cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#1877F2" d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
            </svg>
            <span>Continuar con Facebook</span>
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
          ¿Quieres postular como socio comercial?{' '}
          <Link href="/socios" className="text-[#006aff] font-bold hover:underline">
            Ingresa aquí a Anunciar
          </Link>
        </div>
      </div>
    </div>
  );
}
