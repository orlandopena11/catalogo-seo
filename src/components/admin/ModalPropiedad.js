'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase, obtenerUrlFoto } from '@/lib/supabase';
import { ROL_ID_ADMIN } from '@/lib/adminConfig';
import SelectorTerritorial from '@/components/admin/SelectorTerritorial';

export default function ModalPropiedad({
  propiedadEditar = null,
  usuarioActual,
  rolId,
  onCerrar,
  onGuardadoExitoso,
}) {
  const esAdmin = Number(rolId) === ROL_ID_ADMIN;
  const esNuevo = !propiedadEditar;

  const [guardando, setGuardando] = useState(false);
  const [geocodificando, setGeocodificando] = useState(false);
  const [listaUsuarios, setListaUsuarios] = useState([]);

  const [form, setForm] = useState({
    propiedad_id: propiedadEditar?.propiedad_id || '',
    usuario_id_fk: propiedadEditar?.usuario_id_fk || usuarioActual?.id || '',
    tipo_propiedad: propiedadEditar?.tipo_propiedad || 'Casa',
    subtipo_propiedad: propiedadEditar?.subtipo_propiedad || '',
    titulo: propiedadEditar?.titulo || '',
    tipo_anuncio: 'Venta',
    estado_anuncio: 'pausado',
    estado_publicacion: propiedadEditar?.estado_publicacion || 'disponible',
    estado_propiedad: propiedadEditar?.estado_propiedad || 'usada',
    precio_base: propiedadEditar?.precio_base || '',
    moneda: propiedadEditar?.moneda || 'USD',
    cuota_mantenimiento: propiedadEditar?.cuota_mantenimiento || '',
    area_terreno: propiedadEditar?.area_terreno || '',
    area_construida: propiedadEditar?.area_construida || '',
    habitaciones: propiedadEditar?.habitaciones ?? 3,
    banos: propiedadEditar?.banos ?? 2,
    estacionamientos: propiedadEditar?.estacionamientos ?? 1,
    ano_construccion: propiedadEditar?.ano_construccion || '',
    situacion_propiedad: propiedadEditar?.situacion_propiedad || 'Propietario publicado',
    sotano: propiedadEditar?.sotano || 'No',
    almacen: propiedadEditar?.almacen || 'No',
    vista: propiedadEditar?.vista || 'Exterior',
    direccion: propiedadEditar?.direccion || '',
    referencia_mapa: propiedadEditar?.referencia_mapa || '',
    enlace_mapa: propiedadEditar?.enlace_mapa || '',
    latitud: propiedadEditar?.latitud || '',
    longitud: propiedadEditar?.longitud || '',
    geocode_precision: propiedadEditar?.geocode_precision || 'manual',
    descripcion: propiedadEditar?.descripcion || '',
    foto_principal: propiedadEditar?.foto_principal || '',
  });

  const [territorio, setTerritorio] = useState({
    pais: propiedadEditar?.pais || 'Perú',
    departamento: propiedadEditar?.departamento || 'Lima',
    provincia: propiedadEditar?.provincia || 'Lima',
    distrito: propiedadEditar?.distrito || '',
    codigo_ubigeo_id_fk: propiedadEditar?.codigo_ubigeo_id_fk || '',
    codigo_postal: propiedadEditar?.codigo_postal || '',
  });

  const [caracteristicas, setCaracteristicas] = useState([]);
  const [fotos, setFotos] = useState([]);
  const [promociones, setPromociones] = useState([]);
  const [recorridos3d, setRecorridos3d] = useState([]);

  useEffect(() => {
    let activo = true;

    async function cargarDetalles() {
      if (esAdmin) {
        const { data: usrs } = await supabase
          .from('usuario_autenticado')
          .select('usuario_id, nombre, apellido, correo')
          .order('nombre');
        if (activo) setListaUsuarios(usrs || []);
      }

      if (!esNuevo && propiedadEditar?.propiedad_id) {
        const pid = propiedadEditar.propiedad_id;
        const [{ data: anun }, { data: caracs }, { data: imgs }] = await Promise.all([
          supabase.from('anuncio').select('*').eq('propiedad_id_fk', pid).limit(1).maybeSingle(),
          supabase.from('caracteristica_propiedad').select('*').eq('propiedad_id_fk', pid),
          supabase.from('imagen_propiedad').select('*').eq('propiedad_id_fk', pid).order('orden', { ascending: true }),
        ]);

        if (!activo) return;

        if (anun) {
          setForm((prev) => ({
            ...prev,
            tipo_anuncio: anun.tipo_anuncio || 'Venta',
            estado_anuncio: anun.estado_anuncio || 'pausado',
          }));

          const [{ data: proms }, { data: recs }] = await Promise.all([
            supabase.from('promocion').select('*').eq('anuncio_id_fk', anun.anuncio_id),
            supabase.from('recorrido_3d').select('*').eq('anuncio_id', anun.anuncio_id),
          ]);
          if (activo) {
            setPromociones(proms || []);
            setRecorridos3d(recs || []);
          }
        }

        setCaracteristicas(
          (caracs || []).map((c) => ({
            nombre: c.nombre_caracteristica,
            valor: c.valor_caracteristica || 'Sí',
          }))
        );

        setFotos(
          (imgs || []).map((img) => ({
            ruta: img.ruta_imagen,
            tipo: img.tipo_imagen || 'interior',
          }))
        );
      }
    }

    cargarDetalles();
    return () => {
      activo = false;
    };
  }, [esAdmin, esNuevo, propiedadEditar]);

  const manejarCambio = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  };

  const manejarTerritorio = useCallback((nuevoTerr) => {
    setTerritorio(nuevoTerr);
  }, []);

  async function geocodificarDireccion() {
    const q = [form.direccion, territorio.distrito, territorio.provincia, territorio.pais]
      .filter(Boolean)
      .join(', ');
    if (!q.trim()) {
      alert('Ingresa primero el distrito o la dirección para ubicar las coordenadas.');
      return;
    }

    setGeocodificando(true);
    try {
      const res = await fetch(
        `https://openstreetmap.org{encodeURIComponent(q)}`
      );
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setForm((prev) => ({
          ...prev,
          latitud: Number(data[0].lat).toFixed(6),
          longitud: Number(data[0].lon).toFixed(6),
          geocode_precision: form.direccion ? 'direccion' : 'distrito',
        }));
      } else {
        alert('No se encontraron coordenadas exactas para esa dirección. Puedes ingresarlas manualmente.');
      }
    } catch {
      alert('Error consultando el servicio de geocodificación.');
    } finally {
      setGeocodificando(false);
    }
  }

  async function manejarGuardar(e) {
    e.preventDefault();
    if (!territorio.codigo_ubigeo_id_fk) {
      alert('Selecciona País, Departamento, Provincia y Distrito.');
      return;
    }

    setGuardando(true);
    try {
      const fotosValidas = fotos.filter((f) => String(f.ruta || '').trim() !== '');
      const fotoPrincipalFinal =
        String(form.foto_principal || '').trim() ||
        (fotosValidas[0]?.ruta ? fotosValidas[0].ruta.trim() : '');

      const payload = {
        es_nuevo: esNuevo,
        propiedad_id: form.propiedad_id,
        usuario_id_fk: form.usuario_id_fk || usuarioActual?.id,
        tipo_propiedad: form.tipo_propiedad,
        subtipo_propiedad: form.subtipo_propiedad,
        titulo: form.titulo.trim(),
        tipo_anuncio: form.tipo_anuncio,
        estado_anuncio: esAdmin ? form.estado_anuncio : 'pausado',
        estado_publicacion: form.estado_publicacion,
        estado_propiedad: form.estado_propiedad,
        codigo_ubigeo_id_fk: territorio.codigo_ubigeo_id_fk,
        pais: territorio.pais,
        departamento: territorio.departamento,
        provincia: territorio.provincia,
        distrito: territorio.distrito,
        codigo_postal: territorio.codigo_postal,
        latitud: String(form.latitud || ''),
        longitud: String(form.longitud || ''),
        geocode_precision: form.geocode_precision,
        referencia_mapa: form.referencia_mapa,
        enlace_mapa: form.enlace_mapa,
        direccion: form.direccion,
        descripcion: form.descripcion,
        area_terreno: String(form.area_terreno || ''),
        area_construida: String(form.area_construida || ''),
        habitaciones: String(form.habitaciones ?? ''),
        banos: String(form.banos ?? ''),
        estacionamientos: String(form.estacionamientos ?? ''),
        ano_construccion: String(form.ano_construccion || ''),
        precio_base: String(form.precio_base || ''),
        moneda: form.moneda,
        foto_principal: fotoPrincipalFinal,
        cuota_mantenimiento: String(form.cuota_mantenimiento || ''),
        situacion_propiedad: form.situacion_propiedad,
        sotano: form.sotano,
        almacen: form.almacen,
        vista: form.vista,
        caracteristicas: caracteristicas.filter((c) => String(c.nombre || '').trim() !== ''),
        fotos: esAdmin ? fotosValidas : [],
        promociones: esAdmin ? promociones : [],
        recorridos_3d: esAdmin ? recorridos3d : [],
      };

      const { data, error } = await supabase.rpc('guardar_propiedad_completa', {
        p_payload: payload,
      });

      if (error) throw new Error(error.message);
      if (!data?.ok) throw new Error('La base de datos no confirmó el guardado.');

      alert(
        esNuevo
          ? `¡Propiedad ${data.propiedad_id} registrada con éxito! Estado del anuncio: ${data.estado_anuncio.toUpperCase()}.`
          : `¡Propiedad ${data.propiedad_id} actualizada correctamente!`
      );
      onGuardadoExitoso();
    } catch (err) {
      alert('Error al guardar propiedad: ' + err.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/65 z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[94vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-[#002e50] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <div>
            <h3 className="font-extrabold text-base sm:text-lg">
              {esNuevo ? '+ Registrar Nueva Propiedad' : `Editar Propiedad (${form.propiedad_id})`}
            </h3>
            <p className="text-xs text-slate-300">
              {esAdmin ? 'Control Total de Administrador' : 'Registro rápido desde móvil o escritorio'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={manejarGuardar} className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-5 text-sm">
          {esAdmin && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">Propietario / Colaborador Asignado</label>
                <select
                  value={form.usuario_id_fk}
                  onChange={(e) => manejarCambio('usuario_id_fk', e.target.value)}
                  className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white text-xs"
                >
                  {listaUsuarios.map((u) => (
                    <option key={u.usuario_id} value={u.usuario_id}>
                      {u.nombre} {u.apellido} ({u.correo})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">Estado del Anuncio</label>
                <select
                  value={form.estado_anuncio}
                  onChange={(e) => manejarCambio('estado_anuncio', e.target.value)}
                  className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white text-xs font-bold"
                >
                  <option value="pausado">Pausado (En revisión)</option>
                  <option value="activo">Activo (Visible en mapa)</option>
                  <option value="disponible">Disponible</option>
                  <option value="cerrado">Cerrado</option>
                  <option value="expirado">Expirado</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">Estado Comercial</label>
                <select
                  value={form.estado_publicacion}
                  onChange={(e) => manejarCambio('estado_publicacion', e.target.value)}
                  className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white text-xs"
                >
                  <option value="disponible">Disponible</option>
                  <option value="reservada">Reservada</option>
                  <option value="vendida">Vendida</option>
                  <option value="alquilada">Alquilada</option>
                </select>
              </div>
            </div>
          )}

<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-700 block mb-1">Título del Anuncio *</label>
              <input
                type="text"
                required
                value={form.titulo}
                onChange={(e) => manejarCambio('titulo', e.target.value)}
                placeholder="Ej. Casa amplia frente a parque en Surco"
                className="w-full h-10 border border-slate-300 rounded-lg px-3"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Operación *</label>
              <select
                value={form.tipo_anuncio}
                onChange={(e) => manejarCambio('tipo_anuncio', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
              >
                <option value="Venta">Venta</option>
                <option value="Alquiler">Alquiler</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Tipo de Inmueble *</label>
              <select
                value={form.tipo_propiedad}
                onChange={(e) => manejarCambio('tipo_propiedad', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
              >
                {['Casa', 'Departamento', 'Terreno', 'Local', 'Oficina', 'Edificio', 'Lote'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Subtipo</label>
              <input
                type="text"
                value={form.subtipo_propiedad}
                onChange={(e) => manejarCambio('subtipo_propiedad', e.target.value)}
                placeholder="Ej. Dúplex, Residencial"
                className="w-full h-10 border border-slate-300 rounded-lg px-3"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Moneda</label>
              <select
                value={form.moneda}
                onChange={(e) => manejarCambio('moneda', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
              >
                <option value="USD">USD ($)</option>
                <option value="PEN">PEN (S/)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Precio Base *</label>
              <input
                type="number"
                required
                step="any"
                value={form.precio_base}
                onChange={(e) => manejarCambio('precio_base', e.target.value)}
                placeholder="Ej. 285000"
                className="w-full h-10 border border-slate-300 rounded-lg px-3"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Estado Físico</label>
              <select
                value={form.estado_propiedad}
                onChange={(e) => manejarCambio('estado_propiedad', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
              >
                <option value="usada">Usada</option>
                <option value="nueva">Nueva / Estreno</option>
                <option value="en_construccion">En construcción</option>
                <option value="remodelada">Remodelada</option>
              </select>
            </div>
          </div>

          <SelectorTerritorial
            ubicacionInicial={propiedadEditar}
            codigoPostalInicial={propiedadEditar?.codigo_postal || ''}
            incluirCodigoPostal={true}
            onCambioTerritorial={manejarTerritorio}
          />

<div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-6">
              <label className="text-xs font-bold text-slate-700 block mb-1">Dirección Exacta *</label>
              <input
                type="text"
                required
                value={form.direccion}
                onChange={(e) => manejarCambio('direccion', e.target.value)}
                placeholder="Ej. Av. Caminos del Inca 1450"
                className="w-full h-10 border border-slate-300 rounded-lg px-3"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-700 block mb-1">Latitud</label>
              <input
                type="number"
                step="any"
                value={form.latitud}
                onChange={(e) => manejarCambio('latitud', e.target.value)}
                placeholder="-12.1234"
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-slate-700 block mb-1">Longitud</label>
              <input
                type="number"
                step="any"
                value={form.longitud}
                onChange={(e) => manejarCambio('longitud', e.target.value)}
                placeholder="-76.9876"
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={geocodificarDireccion}
                disabled={geocodificando}
                className="w-full h-10 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg text-xs cursor-pointer"
              >
                {geocodificando ? 'Buscando...' : '📍 Ubicar GPS'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Área Terreno m²</label>
              <input type="number" step="any" value={form.area_terreno} onChange={(e) => manejarCambio('area_terreno', e.target.value)} className="w-full h-10 border border-slate-300 rounded-lg px-2.5" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Área Const. m²</label>
              <input type="number" step="any" value={form.area_construida} onChange={(e) => manejarCambio('area_construida', e.target.value)} className="w-full h-10 border border-slate-300 rounded-lg px-2.5" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Dormitorios</label>
              <input type="number" value={form.habitaciones} onChange={(e) => manejarCambio('habitaciones', e.target.value)} className="w-full h-10 border border-slate-300 rounded-lg px-2.5" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Baños</label>
              <input type="number" step="0.5" value={form.banos} onChange={(e) => manejarCambio('banos', e.target.value)} className="w-full h-10 border border-slate-300 rounded-lg px-2.5" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Cocheras</label>
              <input type="number" value={form.estacionamientos} onChange={(e) => manejarCambio('estacionamientos', e.target.value)} className="w-full h-10 border border-slate-300 rounded-lg px-2.5" />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Año Const.</label>
              <input type="number" value={form.ano_construccion} onChange={(e) => manejarCambio('ano_construccion', e.target.value)} className="w-full h-10 border border-slate-300 rounded-lg px-2.5" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Situación Propiedad</label>
              <select value={form.situacion_propiedad} onChange={(e) => manejarCambio('situacion_propiedad', e.target.value)} className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white text-xs">
                <option value="Propietario publicado">Propietario publicado</option>
                <option value="Agente listado">Agente listado</option>
                <option value="Nueva construcción">Nueva construcción</option>
                <option value="Pre-ejecución Hipotecaria">Pre-ejecución Hipotecaria</option>
                <option value="Ejecución hipoteca">Ejecución hipoteca</option>
                <option value="Subastas">Subastas</option>
                <option value="Embargos">Embargos</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Sótano</label>
              <select value={form.sotano} onChange={(e) => manejarCambio('sotano', e.target.value)} className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white">
                <option value="No">No</option>
                <option value="Sí">Sí</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Almacén / Depósito</label>
              <select value={form.almacen} onChange={(e) => manejarCambio('almacen', e.target.value)} className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white">
                <option value="No">No</option>
                <option value="Sí">Sí</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Vista</label>
              <input type="text" value={form.vista} onChange={(e) => manejarCambio('vista', e.target.value)} placeholder="Exterior, Parque, Interior" className="w-full h-10 border border-slate-300 rounded-lg px-3" />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Descripción detallada *</label>
            <textarea
              rows={3}
              required
              value={form.descripcion}
              onChange={(e) => manejarCambio('descripcion', e.target.value)}
              placeholder="Describe distribución, acabados, cercanía a parques o avenidas..."
              className="w-full border border-slate-300 rounded-lg p-3"
            />
          </div>

          <div className="border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800">Características adicionales</span>
              <button
                type="button"
                onClick={() => setCaracteristicas([...caracteristicas, { nombre: '', valor: 'Sí' }])}
                className="text-xs font-bold text-[#006aff] hover:underline cursor-pointer"
              >
                + Añadir característica
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {caracteristicas.map((c, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={c.nombre}
                    onChange={(e) => {
                      const copia = [...caracteristicas];
                      copia[idx].nombre = e.target.value;
                      setCaracteristicas(copia);
                    }}
                    placeholder="Ej. Piscina, Parrilla, Vigilancia 24h"
                    className="flex-1 h-9 border border-slate-300 rounded-lg px-2.5 text-xs"
                  />
                  <input
                    type="text"
                    value={c.valor}
                    onChange={(e) => {
                      const copia = [...caracteristicas];
                      copia[idx].valor = e.target.value;
                      setCaracteristicas(copia);
                    }}
                    placeholder="Valor (Sí)"
                    className="w-28 h-9 border border-slate-300 rounded-lg px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setCaracteristicas(caracteristicas.filter((_, i) => i !== idx))}
                    className="text-red-600 font-bold px-2 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {!esAdmin ? (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-slate-700 leading-relaxed">
              <strong className="text-[#002e50] block mb-1">📸 Reporte Fotográfico (Móvil / WhatsApp)</strong>
              Tras guardar los datos técnicos de la propiedad, envía por WhatsApp al administrador las fotos horizontales
              (Fachada, Sala/Comedor, Cocina, Dormitorios, Baños y Terraza/Cochera) indicando el código generado.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-800">Galería de Fotos Cloudinary ({fotos.length}/30)</span>
                {fotos.length < 30 && (
                  <button
                    type="button"
                    onClick={() => setFotos([...fotos, { ruta: '', tipo: 'interior' }])}
                    className="text-xs font-bold text-[#006aff] hover:underline cursor-pointer"
                  >
                    + Agregar foto
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-2">
                {fotos.map((f, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    {f.ruta && (
                      <img
                        src={obtenerUrlFoto(f.ruta)}
                        alt={`Foto ${idx + 1}`}
                        className="w-10 h-10 rounded object-cover border border-slate-300 shrink-0"
                      />
                    )}
                    <input
                      type="text"
                      value={f.ruta}
                      onChange={(e) => {
                        const copia = [...fotos];
                        copia[idx].ruta = e.target.value;
                        setFotos(copia);
                      }}
                      placeholder="Nombre archivo Cloudinary (ej. Foto15_havrr3.webp) o URL"
                      className="flex-1 h-9 border border-slate-300 rounded-lg px-2.5 text-xs"
                    />
                    <select
                      value={f.tipo}
                      onChange={(e) => {
                        const copia = [...fotos];
                        copia[idx].tipo = e.target.value;
                        setFotos(copia);
                      }}
                      className="w-28 h-9 border border-slate-300 rounded-lg px-2 text-xs bg-white"
                    >
                      <option value="fachada">Fachada</option>
                      <option value="interior">Interior</option>
                      <option value="plano">Plano</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setFotos(fotos.filter((_, i) => i !== idx))}
                      className="text-red-600 font-bold px-2 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onCerrar}
              className="border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold px-4 py-2.5 rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="bg-[#006aff] hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-lg transition cursor-pointer"
            >
              {guardando ? 'Guardando...' : esNuevo ? 'Guardar Propiedad' : 'Actualizar Propiedad'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
