'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function SelectorUbicacionPublico({ onSeleccionarDistrito }) {
  const [paisNombre, setPaisNombre] = useState('');
  const [etiquetas, setEtiquetas] = useState({ '1': '', '2': '', '3': '' });

  const [departamentos, setDepartamentos] = useState([]);
  const [provincias, setProvincias] = useState([]);
  const [distritos, setDistritos] = useState([]);

  const [deptoId, setDeptoId] = useState('');
  const [provId, setProvId] = useState('');
  const [distritoId, setDistritoId] = useState('');

  useEffect(() => {
    inicializarUbicacion();
  }, []);

  const inicializarUbicacion = async () => {
    const [resPais, resDeptos] = await Promise.all([
      supabase
        .from('paises_configuracion')
        .select('pais_iso, nombre_pais, etiquetas_niveles')
        .eq('pais_iso', 'PE')
        .single(),
      supabase
        .from('ubicaciones_territoriales')
        .select('id, nombre')
        .eq('pais_iso', 'PE')
        .eq('nivel_jerarquia', 1)
        .order('nombre', { ascending: true }),
    ]);

    if (resPais.data) {
      setPaisNombre(resPais.data.nombre_pais || '');
      if (resPais.data.etiquetas_niveles) {
        setEtiquetas(resPais.data.etiquetas_niveles);
      }
    }
    if (resDeptos.data) {
      setDepartamentos(resDeptos.data);
    }
  };

  const manejarCambioDepto = async (nuevoDeptoId) => {
    setDeptoId(nuevoDeptoId);
    setProvId('');
    setDistritoId('');
    setProvincias([]);
    setDistritos([]);
    if (onSeleccionarDistrito) onSeleccionarDistrito('');

    if (!nuevoDeptoId) return;

    const { data } = await supabase
      .from('ubicaciones_territoriales')
      .select('id, nombre')
      .eq('parent_id', Number(nuevoDeptoId))
      .order('nombre', { ascending: true });

    if (data) setProvincias(data);
  };

  const manejarCambioProv = async (nuevoProvId) => {
    setProvId(nuevoProvId);
    setDistritoId('');
    setDistritos([]);
    if (onSeleccionarDistrito) onSeleccionarDistrito('');

    if (!nuevoProvId) return;

    const { data } = await supabase
      .from('ubicaciones_territoriales')
      .select('id, nombre')
      .eq('parent_id', Number(nuevoProvId))
      .order('nombre', { ascending: true });

    if (data) setDistritos(data);
  };

  const manejarCambioDistrito = (nuevoDistritoId) => {
    setDistritoId(nuevoDistritoId);
    if (onSeleccionarDistrito) {
      onSeleccionarDistrito(nuevoDistritoId ? Number(nuevoDistritoId) : '');
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">País</label>
          <input
            type="text"
            readOnly
            value={paisNombre}
            className="h-10 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 text-sm font-semibold text-slate-600"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">
            {etiquetas['1'] || 'Nivel 1'} *
          </label>
          <select
            required
            value={deptoId}
            onChange={(e) => manejarCambioDepto(e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
          >
            <option value="">-- Seleccionar --</option>
            {departamentos.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">
            {etiquetas['2'] || 'Nivel 2'} *
          </label>
          <select
            required
            value={provId}
            disabled={provincias.length === 0}
            onChange={(e) => manejarCambioProv(e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm disabled:bg-slate-100"
          >
            <option value="">-- Seleccionar --</option>
            {provincias.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">
            {etiquetas['3'] || 'Nivel 3'} *
          </label>
          <select
            required
            value={distritoId}
            disabled={distritos.length === 0}
            onChange={(e) => manejarCambioDistrito(e.target.value)}
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm disabled:bg-slate-100"
          >
            <option value="">-- Seleccionar --</option>
            {distritos.map((dist) => (
              <option key={dist.id} value={dist.id}>
                {dist.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
