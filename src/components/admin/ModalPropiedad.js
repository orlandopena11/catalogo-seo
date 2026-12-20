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
  const [listaUsuarios, setListaUsuarios] = useState(new Array());
  const [perfilRegistrador, setPerfilRegistrador] = useState(null);


  const [lovs, setLovs] = useState({
    tiposPropiedad: new Array(),
    subtiposPropiedad: new Array(),
    monedas: new Array(),
    estadosAnuncio: new Array(),
    estadosPublicacion: new Array(),
    estadosPropiedad: new Array(),
    situacionesPropiedad: new Array(),
    siNo: new Array(),
    vistas: new Array(),
    caracteristicas: new Array(),
    tiposImagen: new Array(),
  });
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
    precio_sin_valorizacion: propiedadEditar?.precio_sin_valorizacion || '',
    fecha_valorizacion: propiedadEditar?.fecha_valorizacion || '',
    moneda: propiedadEditar?.moneda || 'USD',
    cuota_mantenimiento: propiedadEditar?.cuota_mantenimiento || '',

    area_terreno: propiedadEditar?.area_terreno || '',
    area_construida: propiedadEditar?.area_construida || '',
    habitaciones: propiedadEditar?.habitaciones ?? 3,
    banos: propiedadEditar?.banos ?? 2,
    estacionamientos: propiedadEditar?.estacionamientos ?? 1,
    ano_construccion: propiedadEditar?.ano_construccion || '',
    situacion_propiedad: propiedadEditar?.situacion_propiedad || '',
    sotano: propiedadEditar?.sotano || 'No',
    almacen: propiedadEditar?.almacen || 'No',
    vista: propiedadEditar?.vista || '',
    direccion: propiedadEditar?.direccion || '',
    referencia_mapa: propiedadEditar?.referencia_mapa || '',
    enlace_mapa: propiedadEditar?.enlace_mapa || '',
    latitud: propiedadEditar?.latitud || '',
    longitud: propiedadEditar?.longitud || '',
    geocode_precision: propiedadEditar?.geocode_precision || 'manual',
    descripcion: propiedadEditar?.descripcion || '',
    foto_principal: propiedadEditar?.foto_principal || '',
    propietario_nombre: propiedadEditar?.propietario_nombre || '',
    propietario_correo: propiedadEditar?.propietario_correo || '',
    propietario_telefono: propiedadEditar?.propietario_telefono || '',
  });

  const [valorTasadoInput, setValorTasadoInput] = useState('');
  const [fechaTasadoInput, setFechaTasadoInput] = useState(
    () => new Date().toISOString().split('T')[0]
  );

  function aplicarValorizacionAceptada() {
    const nuevoValor = Number(valorTasadoInput);
    if (!nuevoValor || nuevoValor <= 0) {
      alert('Ingresa el monto válido del Valor de Mercado aprobado por el propietario.');
      return;
    }
    if (!fechaTasadoInput) {
      alert('Selecciona la fecha de valorización.');
      return;
    }
    const precioAnterior =
      form.precio_sin_valorizacion || form.precio_base || '';

    setForm((prev) => ({
      ...prev,
      precio_sin_valorizacion: precioAnterior,
      precio_base: String(nuevoValor),
      fecha_valorizacion: fechaTasadoInput,
    }));
    setValorTasadoInput('');
    alert(
      `✓ Valorización aplicada en el formulario:\n• Precio anterior respaldado internamente: ${form.moneda} ${Number(precioAnterior || 0).toLocaleString('en-US')}\n• Nuevo Precio Base (Valor de Mercado): ${form.moneda} ${nuevoValor.toLocaleString('en-US')}\n\nHaz clic en "Actualizar Propiedad" al final para guardar en la base de datos.`
    );
  }



  const [territorio, setTerritorio] = useState({
    pais: propiedadEditar?.pais || 'Perú',
    departamento: propiedadEditar?.departamento || 'Lima',
    provincia: propiedadEditar?.provincia || 'Lima',
    distrito: propiedadEditar?.distrito || '',
    codigo_ubigeo_id_fk: propiedadEditar?.codigo_ubigeo_id_fk || '',
    codigo_postal: propiedadEditar?.codigo_postal || '',
  });

  const [caracteristicas, setCaracteristicas] = useState(new Array());
  const [fotos, setFotos] = useState(new Array());
  const [promociones, setPromociones] = useState(new Array());
  const [recorridos3d, setRecorridos3d] = useState(new Array());
  useEffect(() => {
    let activo = true;

    async function cargarCatalogosYDetalles() {
      const [
        resTipoProp,
        resSubtipoProp,
        resMoneda,
        resEstAnuncio,
        resEstPub,
        resEstProp,
        resSituacion,
        resSiNo,
        resVista,
        resCaract,
        resTipoImg,
      ] = await Promise.all([
        supabase.from('lov_tipo_propiedad').select('tipo_propiedad').order('tipo_propiedad', { ascending: true }),
        supabase.from('lov_subtipo_propiedad').select('subtipo_propiedad').order('subtipo_propiedad', { ascending: true }),
        supabase.from('lov_moneda').select('moneda').order('moneda', { ascending: true }),
        supabase.from('lov_estado_anuncio').select('estado_anuncio').order('estado_anuncio', { ascending: true }),
        supabase.from('lov_estado_publicacion').select('estado_publicacion').order('estado_publicacion', { ascending: true }),
        supabase.from('lov_estado_propiedad').select('estado_propiedad').order('estado_propiedad', { ascending: true }),
        supabase.from('lov_situacion_propiedad').select('situacion_propiedad').order('situacion_propiedad', { ascending: true }),
        supabase.from('lov_si_no').select('si_no'),
        supabase.from('lov_vista').select('vista').order('vista', { ascending: true }),
        supabase.from('lov_caracteristica').select('codigo, tipo, caracteristica').order('caracteristica', { ascending: true }),
        supabase.from('lov_tipo_imagen').select('tipo_imagen').order('tipo_imagen', { ascending: true }),
      ]);

      if (!activo) return;

      const catalogos = {
        tiposPropiedad: (resTipoProp.data || new Array()).map((r) => r.tipo_propiedad).filter(Boolean),
        subtiposPropiedad: (resSubtipoProp.data || new Array()).map((r) => r.subtipo_propiedad).filter(Boolean),
        monedas: (resMoneda.data || new Array()).map((r) => r.moneda).filter(Boolean),
        estadosAnuncio: (resEstAnuncio.data || new Array()).map((r) => r.estado_anuncio).filter(Boolean),
        estadosPublicacion: (resEstPub.data || new Array()).map((r) => r.estado_publicacion).filter(Boolean),
        estadosPropiedad: (resEstProp.data || new Array()).map((r) => r.estado_propiedad).filter(Boolean),
        situacionesPropiedad: (resSituacion.data || new Array()).map((r) => r.situacion_propiedad).filter(Boolean),
        siNo: (resSiNo.data || new Array()).map((r) => r.si_no).filter(Boolean),
        vistas: (resVista.data || new Array()).map((r) => r.vista).filter(Boolean),
        caracteristicas: (resCaract.data || new Array()).filter((r) => r.caracteristica),
        tiposImagen: (resTipoImg.data || new Array()).map((r) => r.tipo_imagen).filter(Boolean),
      };

      setLovs(catalogos);

      const situacionInicial =
        Number(rolId) === 4
          ? 'agente'
          : Number(rolId) === 3
          ? 'propietario'
          : catalogos.situacionesPropiedad[0] || '';

      setForm((prev) => ({
        ...prev,
        tipo_propiedad: prev.tipo_propiedad || catalogos.tiposPropiedad[0] || '',
        moneda: prev.moneda || catalogos.monedas[0] || 'USD',
        estado_anuncio: prev.estado_anuncio || catalogos.estadosAnuncio[0] || 'pausado',
        estado_publicacion: prev.estado_publicacion || catalogos.estadosPublicacion[0] || 'disponible',
        estado_propiedad: prev.estado_propiedad || catalogos.estadosPropiedad[0] || 'usada',
        situacion_propiedad: prev.situacion_propiedad || situacionInicial,
        vista: prev.vista || catalogos.vistas[0] || '',
      }));

      if (esAdmin) {
        const { data: usrs } = await supabase
          .from('usuario_autenticado')
          .select('usuario_id, rol_id_fk, nombre, apellido, correo, telefono')
          .order('nombre');
        if (activo) {
          const lista = usrs || new Array();
          setListaUsuarios(lista);
          const idObj = propiedadEditar?.usuario_id_fk || usuarioActual?.id;
          const encontrado = lista.find((u) => u.usuario_id === idObj);
          if (encontrado) setPerfilRegistrador(encontrado);
        }
      } else if (usuarioActual?.id) {
        const { data: usr } = await supabase
          .from('usuario_autenticado')
          .select('usuario_id, rol_id_fk, nombre, apellido, correo, telefono')
          .eq('usuario_id', usuarioActual.id)
          .maybeSingle();
        if (activo && usr) setPerfilRegistrador(usr);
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
            setPromociones(proms || new Array());
            setRecorridos3d(recs || new Array());
          }
        }

        setCaracteristicas(
          (caracs || new Array()).map((c) => ({
            nombre: c.nombre_caracteristica,
            valor: c.valor_caracteristica || 'Sí',
          }))
        );

        setFotos(
          (imgs || new Array()).map((img) => ({
            ruta: img.ruta_imagen,
            tipo: img.tipo_imagen || catalogos.tiposImagen[0] || '',
          }))
        );
      }
    }

    cargarCatalogosYDetalles();
    return () => {
      activo = false;
    };
  }, [esAdmin, esNuevo, propiedadEditar]);
  const esDuenoDirecto =
    Number(perfilRegistrador?.rol_id_fk ?? rolId) === 3 ||
    String(form.situacion_propiedad || '').trim().toLowerCase() === 'propietario';

  useEffect(() => {
    if (!esDuenoDirecto || !perfilRegistrador) return;
    const nombreCompleto = [perfilRegistrador.nombre, perfilRegistrador.apellido]
      .filter(Boolean)
      .join(' ')
      .trim();

    setForm((prev) => ({
      ...prev,
      propietario_nombre: nombreCompleto || prev.propietario_nombre,
      propietario_correo: perfilRegistrador.correo || prev.propietario_correo,
      propietario_telefono: perfilRegistrador.telefono || prev.propietario_telefono,
    }));
  }, [esDuenoDirecto, perfilRegistrador]);

  const manejarCambio = (campo, valor) => {
    setForm((prev) => {
      const siguiente = { ...prev, [campo]: valor };
      if (campo === 'usuario_id_fk' && esAdmin) {
        const usrSel = listaUsuarios.find((u) => u.usuario_id === valor);
        if (usrSel) setPerfilRegistrador(usrSel);
      }
      if (campo === 'situacion_propiedad') {
        const esProp = String(valor || '').trim().toLowerCase() === 'propietario';
        if (!esProp && esNuevo && Number(rolId) !== 3) {
          siguiente.propietario_nombre = '';
          siguiente.propietario_correo = '';
          siguiente.propietario_telefono = '';
        }
      }
      return siguiente;
    });
  };

  const manejarTerritorio = useCallback((nuevoTerr) => {
    setTerritorio(nuevoTerr);
  }, new Array());

  const generarEnlaceMapa = (lat, lon) => {
    if (lat === '' || lon === '' || lat === null || lon === null) return '';
    return 'https://google.com/maps?q= ' + Number(lat).toFixed(6) + ',' + Number(lon).toFixed(6);
  };


  async function geocodificarDireccion() {
    const calleLimpia = String(form.direccion || '').split(',')[0].trim();
    const consultas = [
      [calleLimpia, territorio.distrito, territorio.provincia, territorio.pais].filter(Boolean).join(', '),
      [territorio.distrito, territorio.provincia, territorio.pais].filter(Boolean).join(', '),
    ].filter(Boolean);

    if (consultas.length === 0) {
      alert('Ingresa primero el distrito o la dirección para ubicar las coordenadas.');
      return;
    }

    setGeocodificando(true);
    try {
      let encontrado = null;
      let esExacto = false;

      for (let i = 0; i < consultas.length; i += 1) {

        const url = 'https://' + 'nominatim.' + 'openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(consultas[i]);

        const res = await fetch(url, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) continue;
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          encontrado = data[0];
          esExacto = i === 0 && Boolean(calleLimpia);
          break;
        }
      }

      if (encontrado) {
        const latStr = Number(encontrado.lat).toFixed(6);
        const lonStr = Number(encontrado.lon).toFixed(6);
        const refAuto = String(encontrado.display_name || '')
          .split(',')
          .slice(0, 3)
          .map((s) => s.trim())
          .filter(Boolean)
          .join(', ');

        setForm((prev) => ({
          ...prev,
          latitud: latStr,
          longitud: lonStr,
          geocode_precision: esExacto ? 'direccion' : 'distrito',
          referencia_mapa:
            refAuto || [prev.direccion, territorio.distrito, territorio.provincia].filter(Boolean).join(', '),
          enlace_mapa: generarEnlaceMapa(latStr, lonStr),
        }));
      }
 else {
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
        estado_anuncio: esNuevo ? 'pausado' : esAdmin ? form.estado_anuncio : 'pausado',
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
        referencia_mapa:
          String(form.referencia_mapa || '').trim() ||
          [form.direccion, territorio.distrito, territorio.provincia, territorio.pais].filter(Boolean).join(', '),
        enlace_mapa: generarEnlaceMapa(form.latitud, form.longitud) || form.enlace_mapa,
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
        propietario_nombre: String(form.propietario_nombre || '').trim(),
        propietario_correo: String(form.propietario_correo || '').trim(),
        propietario_telefono: String(form.propietario_telefono || '').trim(),
        caracteristicas: caracteristicas.filter((c) => String(c.nombre || '').trim() !== ''),

        fotos: esAdmin ? fotosValidas : new Array(),
        promociones: esAdmin ? promociones : new Array(),
        recorridos_3d: esAdmin ? recorridos3d : new Array(),
      };

      const { data, error } = await supabase.rpc('guardar_propiedad_completa', {
        p_payload: payload,
      });

      if (error) throw new Error(error.message);
      if (!data?.ok) throw new Error('La base de datos no confirmó el guardado.');

      if (esAdmin && data.propiedad_id) {
        const { error: errorVal } = await supabase
          .from('propiedad')
          .update({
            fecha_valorizacion: form.fecha_valorizacion || null,
            precio_sin_valorizacion:
              form.precio_sin_valorizacion !== '' && form.precio_sin_valorizacion !== null
                ? Number(form.precio_sin_valorizacion)
                : null,
          })
          .eq('propiedad_id', data.propiedad_id);
        if (errorVal) throw new Error(errorVal.message);
      }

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
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Propietario / Colaborador Asignado
                </label>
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
                  {lovs.estadosAnuncio.map((est) => (
                    <option key={est} value={est}>
                      {est}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">Estado Comercial</label>
                <select
                  value={form.estado_publicacion}
                  onChange={(e) => manejarCambio('estado_publicacion', e.target.value)}
                  className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white text-xs"
                >
                  {lovs.estadosPublicacion.map((est) => (
                    <option key={est} value={est}>
                      {est}
                    </option>
                  ))}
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
                required
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
              >
                <option value="">-- Seleccionar Tipo --</option>
                {lovs.tiposPropiedad.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Subtipo *</label>
              <select
                value={form.subtipo_propiedad}
                onChange={(e) => manejarCambio('subtipo_propiedad', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
              >
                <option value="">-- Seleccionar Subtipo --</option>
                {lovs.subtiposPropiedad.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Moneda *</label>
              <select
                value={form.moneda}
                onChange={(e) => manejarCambio('moneda', e.target.value)}
                required
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
              >
                {lovs.monedas.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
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
              <label className="text-xs font-bold text-slate-700 block mb-1">Cuota Mantenimiento</label>
              <input
                type="number"
                step="any"
                min="0"
                value={form.cuota_mantenimiento}
                onChange={(e) => manejarCambio('cuota_mantenimiento', e.target.value)}
                placeholder="Ej. 450"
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
                <option value="">-- Seleccionar Estado --</option>
                {lovs.estadosPropiedad.map((ep) => (
                  <option key={ep} value={ep}>
                    {ep}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {esAdmin && (
            <div className="bg-blue-50/70 border-2 border-[#002e50] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/escudo-valor-mercado.png"
                    alt="Escudo Valor de Mercado"
                    className="w-9 h-9 object-contain"
                  />
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#002e50] block">
                      Certificación Valor de Mercado (Servicio de Valorización)
                    </span>
                    <span className="text-[11px] text-slate-600">
                      Activa el escudo en el catálogo cuando el propietario acepte el Justiprecio calculado.
                    </span>
                  </div>
                </div>
                {form.fecha_valorizacion && (
                  <span className="bg-emerald-600 text-white text-[11px] font-extrabold px-3 py-1 rounded-full">
                    ✓ CERTIFICADA ({form.fecha_valorizacion})
                  </span>
                )}
              </div>

              {form.fecha_valorizacion ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white border border-slate-200 rounded-lg p-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Precio Anterior (Solo Admin):</span>
                    <strong className="text-slate-800">
                      {form.precio_sin_valorizacion
                        ? `${form.moneda} ${Number(form.precio_sin_valorizacion).toLocaleString('en-US')}`
                        : 'Sin registro previo'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Fecha de Valorización:</span>
                    <input
                      type="date"
                      value={form.fecha_valorizacion}
                      onChange={(e) => manejarCambio('fecha_valorizacion', e.target.value)}
                      className="mt-0.5 h-8 border border-slate-300 rounded px-2 text-xs font-bold"
                    />
                  </div>
                  <div className="flex items-end justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('¿Deseas quitar la certificación de Valor de Mercado de esta propiedad?')) {
                          manejarCambio('fecha_valorizacion', '');
                        }
                      }}
                      className="text-red-600 hover:underline font-bold text-xs cursor-pointer"
                    >
                      Quitar escudo
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-white border border-slate-200 rounded-lg p-3">
                  <div className="sm:col-span-5">
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Nuevo Precio Valor de Mercado ({form.moneda})
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={valorTasadoInput}
                      onChange={(e) => setValorTasadoInput(e.target.value)}
                      placeholder="Ej. 265000"
                      className="w-full h-9 border border-slate-300 rounded-lg px-3 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Fecha de Valorización
                    </label>
                    <input
                      type="date"
                      value={fechaTasadoInput}
                      onChange={(e) => setFechaTasadoInput(e.target.value)}
                      className="w-full h-9 border border-slate-300 rounded-lg px-2.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <button
                      type="button"
                      onClick={aplicarValorizacionAceptada}
                      className="w-full h-9 bg-[#002e50] hover:bg-blue-950 text-[#ffb91d] font-extrabold rounded-lg text-xs transition cursor-pointer"
                    >
                      Aplicar Valorización
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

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
              <input
                type="number"
                step="any"
                value={form.area_terreno}
                onChange={(e) => manejarCambio('area_terreno', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Área Const. m²</label>
              <input
                type="number"
                step="any"
                value={form.area_construida}
                onChange={(e) => manejarCambio('area_construida', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Dormitorios</label>
              <input
                type="number"
                value={form.habitaciones}
                onChange={(e) => manejarCambio('habitaciones', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Baños</label>
              <input
                type="number"
                step="0.5"
                value={form.banos}
                onChange={(e) => manejarCambio('banos', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Cocheras</label>
              <input
                type="number"
                value={form.estacionamientos}
                onChange={(e) => manejarCambio('estacionamientos', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Año Const.</label>
              <input
                type="number"
                value={form.ano_construccion}
                onChange={(e) => manejarCambio('ano_construccion', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Situación Propiedad</label>
              <select
                value={form.situacion_propiedad}
                onChange={(e) => manejarCambio('situacion_propiedad', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white text-xs"
              >
                <option value="">-- Seleccionar Situación --</option>
                {lovs.situacionesPropiedad.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Sótano</label>
              <select
                value={form.sotano}
                onChange={(e) => manejarCambio('sotano', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
              >
                <option value="">-- Seleccionar --</option>
                {lovs.siNo.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Almacén / Depósito</label>
              <select
                value={form.almacen}
                onChange={(e) => manejarCambio('almacen', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
              >
                <option value="">-- Seleccionar --</option>
                {lovs.siNo.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Vista</label>
              <select
                value={form.vista}
                onChange={(e) => manejarCambio('vista', e.target.value)}
                className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
              >
                <option value="">-- Seleccionar Vista --</option>
                {lovs.vistas.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(form.referencia_mapa || form.enlace_mapa) && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-emerald-800">Referencia mapa:</strong> {form.referencia_mapa}
              </span>
              {form.enlace_mapa && (
                <a href={form.enlace_mapa} target="_blank" rel="noopener noreferrer" className="font-bold text-[#006aff] hover:underline">
                  Ver enlace generado ↗
                </a>
              )}
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3 flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#002e50] uppercase tracking-wide">
                Datos del Propietario del Inmueble
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                {esDuenoDirecto
                  ? '✓ Autocompletado desde usuario propietario'
                  : 'Complete los datos del propietario captado'}
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Nombre del Propietario *</label>
              <input
                type="text"
                required
                readOnly={esDuenoDirecto}
                value={form.propietario_nombre}
                onChange={(e) => manejarCambio('propietario_nombre', e.target.value)}
                placeholder="Nombre completo del dueño"
                className={`w-full h-10 border border-slate-300 rounded-lg px-3 ${esDuenoDirecto ? 'bg-slate-100 text-slate-600' : 'bg-white'}`}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Correo del Propietario *</label>
              <input
                type="email"
                required
                readOnly={esDuenoDirecto}
                value={form.propietario_correo}
                onChange={(e) => manejarCambio('propietario_correo', e.target.value)}
                placeholder="correo@propietario.com"
                className={`w-full h-10 border border-slate-300 rounded-lg px-3 ${esDuenoDirecto ? 'bg-slate-100 text-slate-600' : 'bg-white'}`}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Teléfono del Propietario *</label>
              <input
                type="text"
                required
                readOnly={esDuenoDirecto}
                value={form.propietario_telefono}
                onChange={(e) => manejarCambio('propietario_telefono', e.target.value)}
                placeholder="Ej. +51 999 888 777"
                className={`w-full h-10 border border-slate-300 rounded-lg px-3 ${esDuenoDirecto ? 'bg-slate-100 text-slate-600' : 'bg-white'}`}
              />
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
                onClick={() =>
                  setCaracteristicas([
                    ...caracteristicas,
                    { nombre: lovs.caracteristicas[0]?.caracteristica || '', valor: 'Sí' },
                  ])
                }
                className="text-xs font-bold text-[#006aff] hover:underline cursor-pointer"
              >
                + Añadir característica
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {caracteristicas.map((c, idx) => (
                <div key={idx} className="flex gap-2">
                  <select
                    value={c.nombre}
                    onChange={(e) => {
                      const copia = [...caracteristicas];
                      copia[idx].nombre = e.target.value;
                      setCaracteristicas(copia);
                    }}
                    className="flex-1 h-9 border border-slate-300 rounded-lg px-2.5 text-xs bg-white"
                  >
                    <option value="">-- Seleccionar Característica --</option>
                    {lovs.caracteristicas.map((item) => (
                      <option key={item.codigo || item.caracteristica} value={item.caracteristica}>
                        {item.caracteristica} {item.tipo ? `(${item.tipo})` : ''}
                      </option>
                    ))}
                  </select>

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
                <span className="text-xs font-bold text-slate-800">
                  Galería de Fotos Cloudinary ({fotos.length}/30)
                </span>
                {fotos.length < 30 && (
                  <button
                    type="button"
                    onClick={() =>
                      setFotos([...fotos, { ruta: '', tipo: lovs.tiposImagen[0] || '' }])
                    }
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
                      className="w-40 h-9 border border-slate-300 rounded-lg px-2 text-xs bg-white"
                    >
                      <option value="">-- Tipo Imagen --</option>
                      {lovs.tiposImagen.map((ti) => (
                        <option key={ti} value={ti}>
                          {ti}
                        </option>
                      ))}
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
