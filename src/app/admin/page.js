'use client';

import ModalValidacionTipoCambio from '@/components/admin/ModalValidacionTipoCambio';
import PanelSeguimientoCRM from '@/components/admin/PanelSeguimientoCRM';
import PanelEjecucionIngresos from '@/components/admin/PanelEjecucionIngresos';




import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { CONFIGURACION_TABLAS_CRUD, MODULOS_ADMIN, ROL_ID_ADMIN } from '@/lib/adminConfig';
import ModalPropiedad from '@/components/admin/ModalPropiedad';
import ModalGenericoCrud from '@/components/admin/ModalGenericoCrud';
import GraficoEvolucionM2 from '@/components/admin/GraficoEvolucionM2';
import GraficoProductividad from '@/components/admin/GraficoProductividad';
import GraficoAnaliticaInventario from '@/components/admin/GraficoAnaliticaInventario';


function obtenerEstiloFilaPorEtapa(tabla, fila) {
  if (tabla !== 'contacte_agente' && tabla !== 'visita') {
    return { claseFila: 'hover:bg-slate-50', badgeClase: null };
  }
  const estado = String(fila?.estado_lead || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (estado.includes('nuevo') || estado.includes('pendiente')) {
    return {
      claseFila: 'bg-sky-50/70 hover:bg-sky-100/80 border-l-4 border-l-sky-500',
      badgeClase: 'bg-sky-100 text-sky-800 border border-sky-300',
    };
  }
  if (estado.includes('proceso') || estado.includes('contact')) {
    return {
      claseFila: 'bg-amber-50/70 hover:bg-amber-100/80 border-l-4 border-l-amber-500',
      badgeClase: 'bg-amber-100 text-amber-900 border border-amber-300',
    };
  }
  if (estado.includes('calific')) {
    return {
      claseFila: 'bg-emerald-50/70 hover:bg-emerald-100/80 border-l-4 border-l-emerald-500',
      badgeClase: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
    };
  }
  if (estado.includes('cerrad') || estado.includes('ganad')) {
    return {
      claseFila: 'bg-indigo-50/70 hover:bg-indigo-100/80 border-l-4 border-l-indigo-500',
      badgeClase: 'bg-indigo-100 text-indigo-800 border border-indigo-300',
    };
  }
  if (estado.includes('perdid') || estado.includes('cancel')) {
    return {
      claseFila: 'bg-rose-50/70 hover:bg-rose-100/80 border-l-4 border-l-rose-500',
      badgeClase: 'bg-rose-100 text-rose-800 border border-rose-300',
    };
  }
  return { claseFila: 'hover:bg-slate-50', badgeClase: null };
}

function formatearCeldaAdmin(colNombre, valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  const esFechaIso =
    (colNombre.includes('fecha') || colNombre.includes('created_at')) &&
    typeof valor === 'string' &&
    /^\d{4}-\d{2}-\d{2}T/.test(valor);

  if (esFechaIso) {
    const d = new Date(valor);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleString('es-PE', { timeZone: 'America/Lima' });
    }
  }
  return String(valor);
}

export default function AdminPanelPage() {

  const router = useRouter();
  const [usuario, setUsuario] = useState(null);
  const [permisos, setPermisos] = useState(null);
  const [verificando, setVerificando] = useState(true);

  const [moduloActivo, setModuloActivo] = useState('inventario_ventas');
  const [tablaActiva, setTablaActiva] = useState('propiedad');

  const [filas, setFilas] = useState([]);
  const [cargandoTabla, setCargandoTabla] = useState(false);
  const [filtroTexto, setFiltroTexto] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [registroEditar, setRegistroEditar] = useState(null);

  const rolId = Number(permisos?.rol_id || 0);
  const esAdmin = rolId === ROL_ID_ADMIN;

  useEffect(() => {
    let activo = true;

    async function iniciarAdmin() {
      const { data } = await supabase.auth.getSession();
      const user = data?.session?.user || null;

      if (!user) {
        router.replace('/login');
        return;
      }

      const { data: permData } = await supabase.rpc('obtener_permisos_usuario', {
        p_usuario_id: user.id,
      });
      const filaPerm = Array.isArray(permData) ? permData[0] : permData;

      if (!activo) return;

      if (!filaPerm || String(filaPerm.estado_cuenta || '').toLowerCase() !== 'activo') {
        alert('Acceso restringido: tu cuenta no se encuentra en estado ACTIVO.');
        router.replace('/');
        return;
      }

      setUsuario(user);
      setPermisos(filaPerm);
      setVerificando(false);
    }

    iniciarAdmin();
    return () => {
      activo = false;
    };
  }, [router]);

  const esTablaPermitida = useCallback(
    (cfg) => {
      if (!cfg) return false;
      if (cfg.soloAdmin && !esAdmin) return false;
      if (Array.isArray(cfg.rolesPermitidos) && !cfg.rolesPermitidos.includes(rolId)) return false;
      return true;
    },
    [esAdmin, rolId]
  );

  const modulosDisponibles = useMemo(() => {
    if (!permisos) return new Array();
    return MODULOS_ADMIN.filter((mod) => {
      if (mod.soloAdmin && !esAdmin) return false;
      if (Array.isArray(mod.rolesPermitidos) && !mod.rolesPermitidos.includes(rolId)) return false;
      return mod.tablas.some((tKey) => esTablaPermitida(CONFIGURACION_TABLAS_CRUD[tKey]));
    });
  }, [permisos, esAdmin, rolId, esTablaPermitida]);

  useEffect(() => {
    if (modulosDisponibles.length === 0) return;
    const existeModulo = modulosDisponibles.some((m) => m.id === moduloActivo);
    const modActual = existeModulo
      ? modulosDisponibles.find((m) => m.id === moduloActivo)
      : modulosDisponibles[0];

    if (!existeModulo) {
      setModuloActivo(modActual.id);
    }

    const tablasValidas = modActual.tablas.filter((tKey) => esTablaPermitida(CONFIGURACION_TABLAS_CRUD[tKey]));
    if (tablasValidas.length > 0 && !tablasValidas.includes(tablaActiva)) {
      setTablaActiva(tablasValidas[0]);
    }
  }, [modulosDisponibles, moduloActivo, tablaActiva, esTablaPermitida]);

  const pestanasDisponibles = useMemo(() => {
    if (!permisos) return new Array();
    const modActual = modulosDisponibles.find((m) => m.id === moduloActivo) || modulosDisponibles[0];
    if (!modActual) return new Array();
    return modActual.tablas
      .filter((tKey) => esTablaPermitida(CONFIGURACION_TABLAS_CRUD[tKey]))
      .map((tKey) => new Array(tKey, CONFIGURACION_TABLAS_CRUD[tKey]));
  }, [permisos, modulosDisponibles, moduloActivo, esTablaPermitida]);


  const cargarDatosTabla = useCallback(async () => {
    if (!usuario || !permisos) return;
    const cfg = CONFIGURACION_TABLAS_CRUD[tablaActiva];
    if (!cfg || cfg.esVistaPersonalizada) return;

    setCargandoTabla(true);
    try {
      const tablaConsulta = cfg.tablaOrigen || tablaActiva;
      let query = supabase.from(tablaConsulta).select('*');

      if (!esAdmin) {
        if (tablaActiva === 'propiedad' || tablaActiva === 'anuncio') {
          query = query.eq('usuario_id_fk', usuario.id);
        } else if (tablaActiva === 'liquidacion_colaborador') {
          query = query.eq('colaborador_id_fk', usuario.id);
        } else if (tablaActiva === 'asignacion_servicio_ejecucion') {
          query = query.eq('prestador_usuario_id', usuario.id);
        } else if (tablaActiva === 'contacte_agente') {

          const { data: miAgente } = await supabase
            .from('agente_inmobiliario')
            .select('agente_id')
            .eq('usuario_id_fk', usuario.id)
            .maybeSingle();
          if (!miAgente?.agente_id) {
            setFilas([]);
            setCargandoTabla(false);
            return;
          }
          query = query.eq('agente_id_fk', miAgente.agente_id);
        } else if (


          tablaActiva === 'caracteristica_propiedad' ||
          tablaActiva === 'visita' ||
          tablaActiva === 'simulacion_hipotecaria'
        ) {
          const { data: misProps } = await supabase
            .from('propiedad')
            .select('propiedad_id')
            .eq('usuario_id_fk', usuario.id);
          const ids = (misProps || []).map((p) => p.propiedad_id);
          if (ids.length === 0) {
            setFilas([]);
            setCargandoTabla(false);
            return;
          }
          query = query.in('propiedad_id_fk', ids);
        }
      }

      const { data, error } = await query.limit(200);
      if (error) throw error;
      setFilas(data || []);
    } catch (err) {
      alert('Error cargando registros: ' + err.message);
      setFilas([]);
    } finally {
      setCargandoTabla(false);
    }
  }, [usuario, permisos, tablaActiva, esAdmin]);

  useEffect(() => {
    if (!verificando) {
      cargarDatosTabla();
    }
  }, [verificando, cargarDatosTabla]);

  async function manejarEliminar(fila) {
    const cfg = CONFIGURACION_TABLAS_CRUD[tablaActiva];
    if (!cfg) return;
    const tablaDestino = cfg.tablaDestino || tablaActiva;
    const idValor = fila[cfg.pk];

    if (!window.confirm(`¿Estás seguro de eliminar el registro ${idValor}? Esta acción no se puede deshacer.`)) {
      return;
    }

    try {
      const { error } = await supabase.from(tablaDestino).delete().eq(cfg.pk, idValor);
      if (error) throw error;
      alert('Registro eliminado correctamente.');
      await cargarDatosTabla();
    } catch (err) {
      alert('No se pudo eliminar: ' + err.message);
    }
  }

  async function cerrarSesion() {
    await supabase.auth.signOut();
    router.replace('/');
  }

  const filasFiltradas = useMemo(() => {
    const q = filtroTexto.trim().toLowerCase();
    if (!q) return filas;
    return filas.filter((row) =>
      Object.values(row).some((val) => String(val ?? '').toLowerCase().includes(q))
    );
  }, [filas, filtroTexto]);

  if (verificando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm font-semibold">
        Validando credenciales y permisos de rol...
      </div>
    );
  }

  const configActual = CONFIGURACION_TABLAS_CRUD[tablaActiva] || {};
  const columnasVisibles = (configActual.campos || []).filter((c) => {
    if (c.soloFormulario) return false;
    if (c.soloAdmin && !esAdmin) return false;
    return true;
  });

  const puedeCrear =
    !configActual.esVistaPersonalizada &&
    !(configActual.soloLecturaNoAdmin && !esAdmin) &&
    Boolean(permisos?.permiso_insertar);

  const puedeEditar =
    !(configActual.soloLecturaNoAdmin && !esAdmin) &&
    Boolean(permisos?.permiso_modificar);

  const puedeEliminar =
    !(configActual.soloLecturaNoAdmin && !esAdmin) &&
    Boolean(permisos?.permiso_eliminar);

    return (
      <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
        <ModalValidacionTipoCambio
          onActualizado={() => {
            if (tablaActiva === 'configuracion_sistema') {
              cargarDatosTabla();
            }
          }}
        />
        <header className="bg-[#002e50] text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30 shadow-md">



            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-2 rounded-lg transition"
              >
                ← Volver al Mapa
              </Link>
              <div>
                <h1 className="font-extrabold text-sm sm:text-base leading-tight">
                  Panel de Mantenimiento CRUD
                </h1>
                <span className="inline-block bg-[#ffb91d] text-[#002e50] text-[10px] font-extrabold px-2 py-0.5 rounded uppercase mt-0.5">
                  Rol: {permisos?.nombres_rol || 'Usuario'}
                </span>
              </div>
            </div>
    
            <div className="flex items-center gap-3 text-xs">
              <span className="hidden sm:inline text-slate-200 font-medium">{usuario?.email}</span>
              <button
                type="button"
                onClick={cerrarSesion}
                className="bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-lg cursor-pointer"
              >
                Cerrar sesión
              </button>
            </div>
          </header>
    
          {/* NIVEL 1: UNIDADES DE NEGOCIO (MÓDULOS PRINCIPALES) */}
          <nav className="bg-[#001f38] text-white px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto border-b border-slate-700">
            {modulosDisponibles.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  setModuloActivo(mod.id);
                  const primeraTabla = mod.tablas.find((tKey) => esTablaPermitida(CONFIGURACION_TABLAS_CRUD[tKey]));
                  if (primeraTabla) setTablaActiva(primeraTabla);
                  setFiltroTexto('');
                }}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  moduloActivo === mod.id
                    ? 'bg-[#ffb91d] text-[#002e50] shadow-xs'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {mod.titulo}
              </button>
            ))}
          </nav>

          {/* NIVEL 2: SUB-TABS DEL MÓDULO SELECCIONADO */}
          <nav className="bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
            {pestanasDisponibles.map(([key, cfg]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTablaActiva(key);
                  setFiltroTexto('');
                }}
                className={`whitespace-nowrap px-4 py-3 text-sm font-bold border-b-2 transition cursor-pointer ${
                  tablaActiva === key
                    ? 'border-[#006aff] text-[#006aff]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.titulo}
              </button>
            ))}
          </nav>

          <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto flex-1 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg sm:text-xl font-extrabold text-[#002e50]">
            {configActual.titulo} {!configActual.esVistaPersonalizada ? `(${filasFiltradas.length})` : ''}
          </h2>


          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {!configActual.esVistaPersonalizada && (
              <input
                type="text"
                value={filtroTexto}
                onChange={(e) => setFiltroTexto(e.target.value)}
                placeholder="Buscar en tabla..."
                className="h-9 border border-slate-300 rounded-lg px-3 text-xs bg-white flex-1 sm:w-56"
              />
            )}

            {puedeCrear && (
              <button
                type="button"
                onClick={() => {
                  setRegistroEditar(null);
                  setModalAbierto(true);
                }}
                className="bg-[#10b981] hover:bg-emerald-600 text-white font-bold text-xs px-4 h-9 rounded-lg transition cursor-pointer"
              >
                + Nuevo Registro
              </button>
            )}
          </div>
        </div>

        {configActual.esVistaPersonalizada ? (
          configActual.enPreparacion ? (
            <div className="bg-white border border-amber-200 rounded-xl p-8 text-center flex flex-col items-center gap-3 shadow-xs">
              <span className="bg-amber-100 text-amber-800 text-xs font-extrabold px-3 py-1 rounded-full uppercase">
                Arquitectura Lista · En Preparación
              </span>
              <h3 className="text-lg font-extrabold text-[#002e50]">{configActual.titulo}</h3>
              <p className="text-sm text-slate-600 max-w-2xl">{configActual.descripcionPreparacion}</p>
            </div>
          ) : tablaActiva === 'crm_seguimiento' ? (
            <PanelSeguimientoCRM />
          ) : tablaActiva === 'seguimiento_ejecucion_ingresos' ? (
            <PanelEjecucionIngresos usuarioActual={usuario} rolId={rolId} />
          ) : tablaActiva === 'productividad_colaboradores' ? (


            <GraficoProductividad usuarioActual={usuario} rolId={rolId} modoVista="colaboradores" />
          ) : tablaActiva === 'panel_ejecutivo_productividad' ? (
            <GraficoProductividad usuarioActual={usuario} rolId={rolId} modoVista="ejecutivo" />
          ) : tablaActiva === 'analitica_inventario' ? (
            <GraficoAnaliticaInventario usuarioActual={usuario} rolId={rolId} />
          ) : (
            <GraficoEvolucionM2 />
          )

        ) : cargandoTabla ? (




          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            Cargando datos...
          </div>
        ) : filasFiltradas.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No hay registros disponibles para mostrar en esta sección.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs max-h-[65vh] overflow-x-auto overflow-y-auto">
            <table className="w-full text-left border-collapse text-sm">
            <thead className="sticky top-0 z-10">
                <tr className="bg-[#002e50] text-white">
                  {columnasVisibles.slice(0, 10).map((col) => (
                    <th key={col.nombre} className="py-3.5 px-3.5 whitespace-nowrap font-bold">
                      {col.label}
                    </th>
                  ))}
                  {(puedeEditar || puedeEliminar) && (
                    <th className="py-3.5 px-3.5 text-right whitespace-nowrap font-bold">Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody>
                    {filasFiltradas.map((fila, idx) => {
                      const estiloEtapa = obtenerEstiloFilaPorEtapa(tablaActiva, fila);
                      return (
                      <tr
                        key={`${fila[configActual.pk] ?? 'row'}-${idx}`}
                        className={`border-b border-slate-200 transition-colors ${estiloEtapa.claseFila}`}
                      >

{columnasVisibles.slice(0, 10).map((col) => (
                      <td
                        key={col.nombre}
                        title={fila[col.nombre] != null ? String(fila[col.nombre]) : ''}
                        className={`py-3 px-3.5 ${
                          col.nombre === 'usuario_id'
                            ? 'whitespace-nowrap font-mono text-xs text-slate-700'
                            : 'max-w-[240px] truncate'
                        }`}
                      >
                        {col.nombre === 'usuario_id' && fila[col.nombre] ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span>{String(fila[col.nombre])}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(String(fila[col.nombre]));
                                alert('ID de usuario copiado al portapapeles.');
                              }}
                              title="Copiar UUID completo"
                              className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-sans font-bold px-1.5 py-0.5 rounded text-[10px] cursor-pointer"
                            >
                              Copiar
                            </button>
                          </div>
                        ) : col.nombre === 'estado_lead' && estiloEtapa.badgeClase && fila[col.nombre] ? (
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold capitalize ${estiloEtapa.badgeClase}`}
                          >
                            {String(fila[col.nombre])}
                          </span>
                        ) : (
                          formatearCeldaAdmin(col.nombre, fila[col.nombre])
                        )}
                      </td>
                    ))}



                    {(puedeEditar || puedeEliminar) && (
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {puedeEditar && (
                            <button
                              type="button"
                              onClick={() => {
                                setRegistroEditar(fila);
                                setModalAbierto(true);
                              }}
                              className="bg-[#006aff] hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded text-xs cursor-pointer"
                            >
                              Editar
                            </button>
                          )}
                          {puedeEliminar && (
                            <button
                              type="button"
                              onClick={() => manejarEliminar(fila)}
                              className="bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded text-xs cursor-pointer"
                            >
                              Eliminar
                            </button>
                          )}
                        </div>
                        </td>
                    )}
                  </tr>
                      );
                    })}
              </tbody>

            </table>
          </div>

        )}
      </main>

      {modalAbierto && tablaActiva === 'propiedad' && (
        <ModalPropiedad
          propiedadEditar={registroEditar}
          usuarioActual={usuario}
          rolId={rolId}
          onCerrar={() => setModalAbierto(false)}
          onGuardadoExitoso={() => {
            setModalAbierto(false);
            cargarDatosTabla();
          }}
        />
      )}

      {modalAbierto && tablaActiva !== 'propiedad' && (
        <ModalGenericoCrud
          tabla={tablaActiva}
          registroEditar={registroEditar}
          usuarioActual={usuario}
          rolId={rolId}
          onCerrar={() => setModalAbierto(false)}
          onGuardadoExitoso={(cerrar) => {
            if (cerrar) setModalAbierto(false);
            cargarDatosTabla();
          }}
        />
      )}
    </div>
  );
}
