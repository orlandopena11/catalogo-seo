'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { supabase, crearSlug } from '@/lib/supabase';
import TarjetaPropiedad from '@/components/TarjetaPropiedad';
import MapaInteractivo from '@/components/MapaInteractivo';

const TIPOS_INMUEBLE = [
  { label: 'Casas', match: 'casa' },
  { label: 'Departamentos', match: 'departamento' },
  { label: 'Terrenos', match: 'terreno' },
  { label: 'Locales', match: 'local' },
  { label: 'Oficinas', match: 'oficina' },
  { label: 'Edificios', match: 'edificio' },
  { label: 'Lotes', match: 'lote' },
];

const TIPOS_LISTADO = [
  'Propietario publicado',
  'Agente listado',
  'Nueva construcción',
  'Pre-ejecución Hipotecaria',
  'Ejecución hipoteca',
  'Subastas',
  'Embargos',
];

export default function CatalogoCliente({ propiedades = [], distritos = [] }) {
  const [busqueda, setBusqueda] = useState('');
  const [filtroOperacion, setFiltroOperacion] = useState('venta');
  const [precioMin, setPrecioMin] = useState('');
  const [precioMax, setPrecioMax] = useState('');
  const [minDorms, setMinDorms] = useState(0);
  const [minBanos, setMinBanos] = useState(0);
  const [tiposSeleccionados, setTiposSeleccionados] = useState(TIPOS_INMUEBLE.map((t) => t.match));
  const [listadosSeleccionados, setListadosSeleccionados] = useState(TIPOS_LISTADO);
  const [minEstac, setMinEstac] = useState(0);
  const [soloTour3D, setSoloTour3D] = useState(false);
  const [panelAbierto, setPanelAbierto] = useState(null);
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

  async function cerrarSesionHeader() {
    await supabase.auth.signOut();
    setUsuarioSesion(null);
    setPermisosSesion(null);
  }


  const toggleTipo = (match) => {
    setTiposSeleccionados((prev) =>
      prev.includes(match) ? prev.filter((item) => item !== match) : [...prev, match]
    );
  };

  const toggleListado = (item) => {
    setListadosSeleccionados((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const filtradas = useMemo(() => {
    return propiedades.filter((prop) => {
      const tipo = String(prop.tipo_anuncio || '').toLowerCase();
      const estadoPub = String(prop.estado_publicacion || '').toLowerCase();
      const esVendida = estadoPub.includes('vendid');

      const cumpleOp =
        (filtroOperacion === 'vendidas' && esVendida) ||
        (filtroOperacion === 'venta' && !esVendida && tipo.includes('venta')) ||
        (filtroOperacion === 'alquiler' && !esVendida && tipo.includes('alquiler'));

      const textoBusq = busqueda.trim().toLowerCase();
      const cumpleTexto =
        !textoBusq ||
        String(prop.distrito || '').toLowerCase().includes(textoBusq) ||
        String(prop.direccion || '').toLowerCase().includes(textoBusq) ||
        String(prop.titulo || '').toLowerCase().includes(textoBusq);

      const precio = Number(prop.precio_base || 0);
      const cumplePrecioMin = !precioMin || precio >= Number(precioMin);
      const cumplePrecioMax = !precioMax || precio <= Number(precioMax);
      const cumpleDorms = Number(prop.habitaciones || 0) >= Number(minDorms);
      const cumpleBanos = Number(prop.banos || 0) >= Number(minBanos);

      const tipoPropNorm = String(prop.tipo_propiedad || '').toLowerCase();
      const cumpleTipo =
        tiposSeleccionados.length === TIPOS_INMUEBLE.length ||
        tiposSeleccionados.some((m) => tipoPropNorm.includes(m));

      const tipoListadoNorm = String(prop.tipo_listado || '').toLowerCase();
      const esPropietario = !prop.agente_id_fk;
      const cumpleListado =
        listadosSeleccionados.length === TIPOS_LISTADO.length ||
        listadosSeleccionados.some((l) => {
          const lNorm = l.toLowerCase();
          if (lNorm.includes('propietario') && esPropietario) return true;
          if (lNorm.includes('agente') && !esPropietario) return true;
          return tipoListadoNorm.includes(lNorm);
        });

      const cumpleEstac = Number(prop.estacionamientos || 0) >= Number(minEstac);
      const cumpleTour = !soloTour3D || Boolean(prop.url_recorrido);

      return (
        cumpleOp &&
        cumpleTexto &&
        cumplePrecioMin &&
        cumplePrecioMax &&
        cumpleDorms &&
        cumpleBanos &&
        cumpleTipo &&
        cumpleListado &&
        cumpleEstac &&
        cumpleTour
      );
    });
  }, [
    propiedades,
    filtroOperacion,
    busqueda,
    precioMin,
    precioMax,
    minDorms,
    minBanos,
    tiposSeleccionados,
    listadosSeleccionados,
    minEstac,
    soloTour3D,
  ]);

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroOperacion('venta');
    setPrecioMin('');
    setPrecioMax('');
    setMinDorms(0);
    setMinBanos(0);
    setTiposSeleccionados(TIPOS_INMUEBLE.map((t) => t.match));
    setListadosSeleccionados(TIPOS_LISTADO);
    setMinEstac(0);
    setSoloTour3D(false);
    setPanelAbierto(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <header className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 sticky top-0 z-30 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
        <Link href="/" className="flex items-center mr-1 shrink-0" title="Inicio - Inmobiliaria Orlando Peña">
          <img
            src="/logo.jpg"
            alt="Inmobiliaria Orlando Peña"
            className="h-10 w-10 object-contain rounded"
          />
        </Link>

          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Dirección, ciudad o distrito..."
            className="border border-slate-300 rounded-md px-3 h-9 text-xs w-48 sm:w-56 focus:outline-none focus:border-[#006aff]"
          />

          <div className="relative">
            <button
              type="button"
              onClick={() => setPanelAbierto(panelAbierto === 'op' ? null : 'op')}
              className={`border rounded-md px-3 h-9 text-xs font-bold flex items-center gap-1.5 transition ${
                filtroOperacion === 'vendidas'
                  ? 'border-amber-600 text-amber-700 bg-amber-50'
                  : filtroOperacion === 'alquiler'
                  ? 'border-orange-600 text-orange-600 bg-orange-50'
                  : 'border-[#006aff] text-[#006aff] bg-blue-50'
              }`}
            >
              <span>
                {filtroOperacion === 'venta'
                  ? 'En venta'
                  : filtroOperacion === 'alquiler'
                  ? 'Alquiler'
                  : 'Vendidas'}
              </span>

              <span>▾</span>
            </button>

            {panelAbierto === 'op' && (
              <div className="absolute left-0 mt-1.5 w-52 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-40 flex flex-col gap-2 text-xs font-semibold">
                <label className="flex items-center gap-2 cursor-pointer p-1.5 rounded hover:bg-slate-50">
                  <input
                    type="radio"
                    name="operacion"
                    checked={filtroOperacion === 'venta'}
                    onChange={() => {
                      setFiltroOperacion('venta');
                      setPanelAbierto(null);
                    }}
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#002e50]" />
                  <span>En venta</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer p-1.5 rounded hover:bg-slate-50">
                  <input
                    type="radio"
                    name="operacion"
                    checked={filtroOperacion === 'alquiler'}
                    onChange={() => {
                      setFiltroOperacion('alquiler');
                      setPanelAbierto(null);
                    }}
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-600" />
                  <span>Alquiler</span>

                </label>
                <label className="flex items-center gap-2 cursor-pointer p-1.5 rounded hover:bg-slate-50">
                  <input
                    type="radio"
                    name="operacion"
                    checked={filtroOperacion === 'vendidas'}
                    onChange={() => {
                      setFiltroOperacion('vendidas');
                      setPanelAbierto(null);
                    }}
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                  <span>Vendidas</span>
                </label>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setPanelAbierto(panelAbierto === 'precio' ? null : 'precio')}
              className={`border rounded-md px-3 h-9 text-xs font-semibold transition ${
                precioMin || precioMax
                  ? 'border-[#006aff] text-[#006aff] bg-blue-50'
                  : 'border-slate-300 hover:border-slate-500 text-slate-800 bg-white'
              }`}
            >
              {precioMin || precioMax
                ? `$${precioMin ? Number(precioMin).toLocaleString('en-US') : '0'} - ${
                    precioMax ? `$${Number(precioMax).toLocaleString('en-US')}` : 'Max'
                  }`
                : 'Precio'}
            </button>
            {panelAbierto === 'precio' && (
              <div className="absolute left-0 mt-1.5 w-72 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-40 text-xs">
                <span className="font-bold text-slate-800 text-sm block mb-3">Rango de precios</span>
                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  <div>
                    <label className="font-bold text-slate-500 text-[10px] block mb-1">MIN</label>
                    <input
                      type="number"
                      value={precioMin}
                      onChange={(e) => setPrecioMin(e.target.value)}
                      placeholder="No min"
                      className="w-full border border-slate-300 rounded-md px-2.5 h-9"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-500 text-[10px] block mb-1">MAX</label>
                    <input
                      type="number"
                      value={precioMax}
                      onChange={(e) => setPrecioMax(e.target.value)}
                      placeholder="No max"
                      className="w-full border border-slate-300 rounded-md px-2.5 h-9"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPanelAbierto(null)}
                  className="w-full bg-[#006aff] hover:bg-blue-700 text-white py-2 rounded-full font-bold"
                >
                  Aplicar
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setPanelAbierto(panelAbierto === 'hab' ? null : 'hab')}
              className={`border rounded-md px-3 h-9 text-xs font-semibold transition ${
                minDorms > 0 || minBanos > 0
                  ? 'border-[#006aff] text-[#006aff] bg-blue-50'
                  : 'border-slate-300 hover:border-slate-500 text-slate-800 bg-white'
              }`}
            >
              {minDorms > 0 || minBanos > 0 ? `${minDorms}+ Dorm, ${minBanos}+ Baños` : 'Habitaciones y baños'}
            </button>
            {panelAbierto === 'hab' && (
              <div className="absolute left-0 mt-1.5 w-72 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-40 text-xs flex flex-col gap-3.5">
                <div>
                  <span className="font-bold text-slate-800 block mb-1.5">Dormitorios</span>
                  <div className="flex gap-1">
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setMinDorms(n)}
                        className={`flex-1 py-1.5 rounded border font-bold ${
                          minDorms === n ? 'bg-[#006aff] text-white border-[#006aff]' : 'border-slate-300'
                        }`}
                      >
                        {n === 0 ? 'Cualq.' : `${n}+`}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-slate-800 block mb-1.5">Baños</span>
                  <div className="flex gap-1">
                    {[0, 1, 1.5, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setMinBanos(n)}
                        className={`flex-1 py-1.5 rounded border font-bold ${
                          minBanos === n ? 'bg-[#006aff] text-white border-[#006aff]' : 'border-slate-300'
                        }`}
                      >
                        {n === 0 ? 'Cualq.' : `${n}+`}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPanelAbierto(null)}
                  className="w-full bg-[#006aff] hover:bg-blue-700 text-white py-2 rounded-full font-bold"
                >
                  Aplicar
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setPanelAbierto(panelAbierto === 'tipo' ? null : 'tipo')}
              className={`border rounded-md px-3 h-9 text-xs font-semibold transition ${
                tiposSeleccionados.length < TIPOS_INMUEBLE.length
                  ? 'border-[#006aff] text-[#006aff] bg-blue-50'
                  : 'border-slate-300 hover:border-slate-500 text-slate-800 bg-white'
              }`}
            >
              Tipo de propiedad
            </button>
            {panelAbierto === 'tipo' && (
              <div className="absolute left-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-40 text-xs flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setTiposSeleccionados(
                      tiposSeleccionados.length === TIPOS_INMUEBLE.length
                        ? []
                        : TIPOS_INMUEBLE.map((t) => t.match)
                    )
                  }
                  className="text-left text-[#006aff] font-bold hover:underline mb-1"
                >
                  {tiposSeleccionados.length === TIPOS_INMUEBLE.length
                    ? 'Deseleccionar todo'
                    : 'Seleccionar todo'}
                </button>
                {TIPOS_INMUEBLE.map((t) => (
                  <label key={t.match} className="flex items-center gap-2.5 cursor-pointer font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={tiposSeleccionados.includes(t.match)}
                      onChange={() => toggleTipo(t.match)}
                      className="accent-[#006aff] w-4 h-4"
                    />
                    <span>{t.label}</span>
                  </label>
                ))}
                <button
                  type="button"
                  onClick={() => setPanelAbierto(null)}
                  className="w-full mt-2 bg-[#006aff] hover:bg-blue-700 text-white py-2 rounded-full font-bold"
                >
                  Aplicar
                </button>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setPanelAbierto(panelAbierto === 'mas' ? null : 'mas')}
              className={`border rounded-md px-3 h-9 text-xs font-semibold transition ${
                listadosSeleccionados.length < TIPOS_LISTADO.length || minEstac > 0 || soloTour3D
                  ? 'border-[#006aff] text-[#006aff] bg-blue-50'
                  : 'border-slate-300 hover:border-slate-500 text-slate-800 bg-white'
              }`}
            >
              Más Filtros
            </button>
            {panelAbierto === 'mas' && (
              <div className="absolute left-0 mt-1.5 w-72 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-40 text-xs flex flex-col gap-2.5 max-h-96 overflow-y-auto">
                <button
                  type="button"
                  onClick={() =>
                    setListadosSeleccionados(
                      listadosSeleccionados.length === TIPOS_LISTADO.length ? [] : TIPOS_LISTADO
                    )
                  }
                  className="text-left text-[#006aff] font-bold hover:underline"
                >
                  {listadosSeleccionados.length === TIPOS_LISTADO.length
                    ? 'Deseleccionar todo'
                    : 'Seleccionar todo'}
                </button>
                <span className="font-bold text-slate-800 text-sm">Tipo de listado</span>
                {TIPOS_LISTADO.map((item) => (
                  <label key={item} className="flex items-center gap-2.5 cursor-pointer font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={listadosSeleccionados.includes(item)}
                      onChange={() => toggleListado(item)}
                      className="accent-[#006aff] w-4 h-4"
                    />
                    <span>{item}</span>
                  </label>
                ))}

                <div className="pt-2 border-t border-slate-100">
                  <label className="font-bold text-slate-700 block mb-1">Estacionamientos mínimos:</label>
                  <select
                    value={minEstac}
                    onChange={(e) => setMinEstac(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-md h-8 px-2"
                  >
                    <option value={0}>Cualquiera</option>
                    <option value={1}>1+ cochera</option>
                    <option value={2}>2+ cocheras</option>
                    <option value={3}>3+ cocheras</option>
                  </select>
                </div>

                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={soloTour3D}
                    onChange={(e) => setSoloTour3D(e.target.checked)}
                    className="accent-[#006aff]"
                  />
                  <span>Solo con Tour Virtual 3D 🎥</span>
                </label>

                <button
                  type="button"
                  onClick={() => setPanelAbierto(null)}
                  className="w-full mt-1 bg-[#006aff] hover:bg-blue-700 text-white py-2 rounded-full font-bold"
                >
                  Aplicar
                </button>
                <button
                  type="button"
                  onClick={limpiarFiltros}
                  className="text-center text-red-600 font-semibold hover:underline"
                >
                  Resetear filtros
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="https://sites.google.com/view/inmobiliariaensurco/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xl:flex border border-slate-400 hover:border-[#006aff] hover:text-[#006aff] bg-white text-slate-900 text-xs font-bold px-3.5 h-9 rounded-lg items-center transition"
          >
            Nosotros
          </a>

          <Link
            href="/socios"
            className="border border-slate-400 hover:border-[#006aff] hover:text-[#006aff] bg-white text-slate-900 text-xs font-bold px-3.5 h-9 rounded-lg flex items-center transition"
          >
            Anunciar
          </Link>


          {!usuarioSesion ? (
            <Link
              href="/login"
              className="bg-[#006aff] hover:bg-blue-700 text-white text-xs font-bold px-4 h-9 rounded-lg flex items-center transition"
            >
              Iniciar sesión
            </Link>
          ) : (
            <div className="bg-[#002e50] text-white h-9 px-3 rounded-lg flex items-center gap-2 text-xs font-semibold">
              <span title={usuarioSesion.email} className="truncate max-w-[120px]">
                {usuarioSesion.email.split('@')[0]}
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
                onClick={cerrarSesionHeader}
                title="Cerrar sesión"
                className="text-slate-300 hover:text-white font-bold ml-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      </header>

      <nav className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs">
        <span className="text-slate-500 font-semibold shrink-0">Explorar distritos:</span>
        {distritos.map((distrito) => (
          <Link
            key={distrito}
            href={`/distrito/${crearSlug(distrito)}`}
            className="whitespace-nowrap bg-white border border-slate-300 hover:border-[#006aff] hover:text-[#006aff] text-slate-700 font-medium px-2.5 py-1 rounded-full transition"
          >
            {distrito}
          </Link>
        ))}
      </nav>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 xl:col-span-6 h-80 lg:h-[calc(100vh-101px)] lg:sticky lg:top-[101px] border-r border-slate-200 bg-slate-100">
          <MapaInteractivo propiedades={filtradas} />
        </div>

        <section className="lg:col-span-7 xl:col-span-6 p-5 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h1 className="text-xl font-extrabold text-slate-900">
              {filtradas.length} resultados disponibles
            </h1>
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#002e50] inline-block" /> En venta
              </span>

              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-600 inline-block" /> Alquiler
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Vendido
              </span>
            </div>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filtradas.map((prop) => (
              <TarjetaPropiedad key={prop.propiedad_id} prop={prop} />
            ))}
          </div>

          <footer className="mt-12 pt-8 pb-4 border-t border-slate-200 text-xs text-slate-600">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="font-extrabold text-slate-900 uppercase tracking-wider mb-3">
                  Inmobiliaria Orlando Peña
                </h3>
                <ul className="space-y-2">
                  <li>
                    <a
                      href="https://sites.google.com/view/inmobiliariaensurco/quienes-somos"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#006aff] hover:underline"
                    >
                      Quiénes Somos
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://sites.google.com/view/inmobiliariaensurco/servicios"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#006aff] hover:underline"
                    >
                      Nuestros Servicios
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://casasenventasurco.blogspot.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#006aff] hover:underline"
                    >
                      Artículos y Guías Inmobiliarias
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-extrabold text-slate-900 uppercase tracking-wider mb-3">
                  Servicios Especializados
                </h3>
                <ul className="space-y-2">
                  <li>
                    <a
                      href="https://sites.google.com/view/inmobiliariaensurco/servicios/valorizacion-comercial"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#006aff] hover:underline"
                    >
                      Valorización Comercial
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://sites.google.com/view/inmobiliariaensurco/servicios/proyectos-de-estreno-y-casas-a-la-medida"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#006aff] hover:underline"
                    >
                      Proyectos de Estreno y Casas a la Medida
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://sites.google.com/view/inmobiliariaensurco/servicios/venta-de-inmuebles-de-segundo-uso"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#006aff] hover:underline"
                    >
                      Venta de Inmuebles de Segundo Uso
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://sites.google.com/view/inmobiliariaensurco/servicios/impuestos-de-compra-y-venta"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#006aff] hover:underline"
                    >
                      Impuestos de Compra y Venta
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://sites.google.com/view/inmobiliariaensurco/servicios/agenda-tu-cita-inmobiliaria"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#006aff] hover:underline font-semibold text-[#006aff]"
                    >
                      Agenda tu Cita Inmobiliaria →
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap justify-between items-center gap-2 text-[11px] text-slate-500">
              <span>© {new Date().getFullYear()} Inmobiliaria Orlando Peña & Partners.</span>
              <span>Agente Inmobiliario Certificado MVCS: 16180-PN-MVCS</span>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );
}
