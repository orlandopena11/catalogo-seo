'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

export default function HeaderPrincipal() {
  const [usuarioSesion, setUsuarioSesion] = useState(null);
  const [permisosSesion, setPermisosSesion] = useState(null);

  useEffect(() => {
    let activo = true;

    async function cargarSesionYPermisos(session) {
      const user = session?.user || null;
      if (!activo) return;
      setUsuarioSesion(user);

      if (!user) {
        setPermisosSesion(null);
        return;
      }

      const { data: permData } = await supabase.rpc('obtener_permisos_usuario', {
        p_usuario_id: user.id,
      });
      const filaPerm = Array.isArray(permData) ? permData[0] : permData;
      if (activo) setPermisosSesion(filaPerm || null);
    }

    supabase.auth.getSession().then(({ data }) => cargarSesionYPermisos(data?.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      cargarSesionYPermisos(session);
    });

    return () => {
      activo = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  async function cerrarSesion() {
    await supabase.auth.signOut();
    setUsuarioSesion(null);
    setPermisosSesion(null);
  }

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
      <nav className="hidden lg:flex items-center gap-6 text-base font-semibold text-slate-800">

          <Link href="/buscar?operacion=venta" className="hover:text-[#006aff] transition">
            Comprar
          </Link>
          <Link href="/buscar?operacion=alquiler" className="hover:text-[#006aff] transition">
            Alquiler
          </Link>
          <Link href="/vende" className="hover:text-[#006aff] transition">
            Vende
          </Link>

          <Link href="/hipoteca" className="hover:text-[#006aff] transition">
            Hipoteca
          </Link>
          <Link href="/agentes" className="hover:text-[#006aff] transition">
            Agente
          </Link>


        </nav>

        <Link
          href="/"
          className="flex items-center gap-2 shrink-0"
          title="Inicio - Inmobiliaria Orlando Peña"
        >
          <img
            src="/logo.jpg"
            alt="Inmobiliaria Orlando Peña"
            className="h-9 w-9 object-contain rounded"
          />
          <span className="font-extrabold text-[#006aff] text-lg tracking-tight hidden sm:inline">
            Orlando Peña
          </span>
        </Link>

        <div className="flex items-center gap-5 text-base font-semibold text-slate-800">

        <Link href="/guias" className="hidden md:inline hover:text-[#006aff] transition">
            Guías
          </Link>
          <Link href="/colaboradores" className="hidden sm:inline hover:text-[#006aff] transition">
            Colaboradores
          </Link>
          <Link href="/socios" className="hidden sm:inline hover:text-[#006aff] transition">
            Anunciar
          </Link>
          <Link href="/servicios" className="hidden xl:inline hover:text-[#006aff] transition">
            Servicios
          </Link>


          {!usuarioSesion ? (
            <Link
              href="/login"
              className="bg-[#006aff] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold px-4 h-9 rounded-lg flex items-center transition"
            >
              Inicia sesión
            </Link>
          ) : (
            <div className="bg-[#002e50] text-white h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold">
              <span title={usuarioSesion.email}>
                {usuarioSesion.email.split('@')[0].slice(0, 7)}
              </span>
              <span className="bg-[#ffb91d] text-[#002e50] px-2 py-0.5 rounded text-[10px] font-extrabold uppercase">
                {permisosSesion?.nombres_rol || 'Usuario'}
              </span>
              {(permisosSesion?.permiso_insertar || permisosSesion?.permiso_modificar) && (
                <Link
                  href="/admin"
                  className="bg-[#006aff] hover:bg-blue-600 text-white px-2.5 py-1 rounded font-bold text-[11px] transition"
                >
                  Mantenimiento
                </Link>
              )}
              <button
                type="button"
                onClick={cerrarSesion}
                title="Cerrar sesión"
                className="text-slate-300 hover:text-white font-bold ml-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
