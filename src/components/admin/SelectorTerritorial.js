'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export default function SelectorTerritorial({
  ubicacionInicial = null,
  codigoPostalInicial = '',
  incluirCodigoPostal = true,
  onCambioTerritorial,
}) {
  const [paises, setPaises] = useState([]);
  const [paisSeleccionado, setPaisSeleccionado] = useState('');
  const [etiquetas, setEtiquetas] = useState({ n1: 'Departamento', n2: 'Provincia', n3: 'Distrito' });

  const [listaN1, setListaN1] = useState([]);
  const [listaN2, setListaN2] = useState([]);
  const [listaN3, setListaN3] = useState([]);

  const [n1, setN1] = useState('');
  const [n2, setN2] = useState('');
  const [ubigeoId, setUbigeoId] = useState('');
  const [n3Nombre, setN3Nombre] = useState('');

  const [codigosPostales, setCodigosPostales] = useState([]);
  const [codigoPostal, setCodigoPostal] = useState(codigoPostalInicial || '');

  const cargarCodigosPostales = useCallback(async (pais, distrito, postalPreseleccionado = '') => {
    if (!incluirCodigoPostal) return;
    if (!pais || !distrito) {
      setCodigosPostales([]);
      setCodigoPostal('');
      return;
    }

    const { data } = await supabase
      .from('staging_codigos_postales')
      .select('codigo_postal, centro_poblado')
      .eq('pais', pais)
      .ilike('distrito', distrito.trim())
      .order('codigo_postal', { ascending: true });

    const lista = data || [];
    setCodigosPostales(lista);

    if (postalPreseleccionado) {
      setCodigoPostal(postalPreseleccionado);
    } else if (lista.length > 0) {
      setCodigoPostal(lista[0].codigo_postal);
    } else {
      setCodigoPostal('');
    }
  }, [incluirCodigoPostal]);

  useEffect(() => {
    let activo = true;

    async function inicializar() {
      const { data: rowsPaises } = await supabase
        .from('ubicaciones_territoriales')
        .select('pais, etiqueta_nivel_1, etiqueta_nivel_2, etiqueta_nivel_3')
        .eq('activo', true)
        .order('pais', { ascending: true });

      if (!activo) return;
      const mapaPaises = new Map();
      (rowsPaises || []).forEach((r) => {
        if (r.pais && !mapaPaises.has(r.pais)) mapaPaises.set(r.pais, r);
      });
      const listaUnica = Array.from(mapaPaises.values());
      setPaises(listaUnica);

      let paisInit = ubicacionInicial?.pais || 'Perú';
      if (!mapaPaises.has(paisInit) && listaUnica.length > 0) {
        paisInit = listaUnica[0].pais;
      }

      const infoPais = mapaPaises.get(paisInit);
      if (infoPais) {
        setEtiquetas({
          n1: infoPais.etiqueta_nivel_1 || 'Departamento',
          n2: infoPais.etiqueta_nivel_2 || 'Provincia',
          n3: infoPais.etiqueta_nivel_3 || 'Distrito',
        });
      }
      setPaisSeleccionado(paisInit);

      const { data: rowsN1 } = await supabase
        .from('ubicaciones_territoriales')
        .select('nivel_1')
        .eq('pais', paisInit)
        .eq('activo', true)
        .order('nivel_1', { ascending: true });

      if (!activo) return;
      const unicosN1 = [...new Set((rowsN1 || []).map((r) => r.nivel_1).filter(Boolean))];
      setListaN1(unicosN1);

      if (ubicacionInicial?.departamento) {
        const valN1 = ubicacionInicial.departamento;
        setN1(valN1);

        const { data: rowsN2 } = await supabase
          .from('ubicaciones_territoriales')
          .select('nivel_2')
          .eq('pais', paisInit)
          .eq('nivel_1', valN1)
          .eq('activo', true)
          .order('nivel_2', { ascending: true });

        if (!activo) return;
        const unicosN2 = [...new Set((rowsN2 || []).map((r) => r.nivel_2).filter(Boolean))];
        setListaN2(unicosN2);

        if (ubicacionInicial?.provincia) {
          const valN2 = ubicacionInicial.provincia;
          setN2(valN2);

          const { data: rowsN3 } = await supabase
            .from('ubicaciones_territoriales')
            .select('ubigeo_id, nivel_3')
            .eq('pais', paisInit)
            .eq('nivel_1', valN1)
            .eq('nivel_2', valN2)
            .eq('activo', true)
            .order('nivel_3', { ascending: true });

          if (!activo) return;
          setListaN3(rowsN3 || []);

          const encontrado = (rowsN3 || []).find(
            (r) =>
              r.ubigeo_id === ubicacionInicial.codigo_ubigeo_id_fk ||
              String(r.nivel_3 || '').toLowerCase() === String(ubicacionInicial.distrito || '').toLowerCase()
          );

          if (encontrado) {
            setUbigeoId(encontrado.ubigeo_id);
            setN3Nombre(encontrado.nivel_3);
            await cargarCodigosPostales(paisInit, encontrado.nivel_3, codigoPostalInicial);
          }
        }
      }
    }

    inicializar();
    return () => {
      activo = false;
    };
  }, [ubicacionInicial, codigoPostalInicial, cargarCodigosPostales]);

  useEffect(() => {
    if (onCambioTerritorial) {
      onCambioTerritorial({
        pais: paisSeleccionado,
        departamento: n1,
        provincia: n2,
        distrito: n3Nombre,
        codigo_ubigeo_id_fk: ubigeoId,
        codigo_postal: codigoPostal,
      });
    }
  }, [paisSeleccionado, n1, n2, n3Nombre, ubigeoId, codigoPostal, onCambioTerritorial]);

  async function manejarCambioPais(nuevoPais) {
    setPaisSeleccionado(nuevoPais);
    setN1('');
    setN2('');
    setUbigeoId('');
    setN3Nombre('');
    setListaN2([]);
    setListaN3([]);
    setCodigosPostales([]);
    setCodigoPostal('');

    const infoPais = paises.find((p) => p.pais === nuevoPais);
    if (infoPais) {
      setEtiquetas({
        n1: infoPais.etiqueta_nivel_1 || 'Departamento',
        n2: infoPais.etiqueta_nivel_2 || 'Provincia',
        n3: infoPais.etiqueta_nivel_3 || 'Distrito',
      });
    }

    const { data: rowsN1 } = await supabase
      .from('ubicaciones_territoriales')
      .select('nivel_1')
      .eq('pais', nuevoPais)
      .eq('activo', true)
      .order('nivel_1', { ascending: true });

    setListaN1([...new Set((rowsN1 || []).map((r) => r.nivel_1).filter(Boolean))]);
  }

  async function manejarCambioN1(nuevoN1) {
    setN1(nuevoN1);
    setN2('');
    setUbigeoId('');
    setN3Nombre('');
    setListaN3([]);
    setCodigosPostales([]);
    setCodigoPostal('');

    if (!nuevoN1) {
      setListaN2([]);
      return;
    }

    const { data: rowsN2 } = await supabase
      .from('ubicaciones_territoriales')
      .select('nivel_2')
      .eq('pais', paisSeleccionado)
      .eq('nivel_1', nuevoN1)
      .eq('activo', true)
      .order('nivel_2', { ascending: true });

    setListaN2([...new Set((rowsN2 || []).map((r) => r.nivel_2).filter(Boolean))]);
  }

  async function manejarCambioN2(nuevoN2) {
    setN2(nuevoN2);
    setUbigeoId('');
    setN3Nombre('');
    setCodigosPostales([]);
    setCodigoPostal('');

    if (!nuevoN2) {
      setListaN3([]);
      return;
    }

    const { data: rowsN3 } = await supabase
      .from('ubicaciones_territoriales')
      .select('ubigeo_id, nivel_3')
      .eq('pais', paisSeleccionado)
      .eq('nivel_1', n1)
      .eq('nivel_2', nuevoN2)
      .eq('activo', true)
      .order('nivel_3', { ascending: true });

    setListaN3(rowsN3 || []);
  }

  async function manejarCambioN3(nuevoUbigeo) {
    setUbigeoId(nuevoUbigeo);
    const item = listaN3.find((r) => r.ubigeo_id === nuevoUbigeo);
    const nombreDistrito = item?.nivel_3 || '';
    setN3Nombre(nombreDistrito);
    await cargarCodigosPostales(paisSeleccionado, nombreDistrito, '');
  }

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">País *</label>
          <select
            value={paisSeleccionado}
            onChange={(e) => manejarCambioPais(e.target.value)}
            required
            className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm bg-white"
          >
            <option value="">-- Seleccionar País --</option>
            {paises.map((p) => (
              <option key={p.pais} value={p.pais}>
                {p.pais}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">{etiquetas.n1} *</label>
          <select
            value={n1}
            onChange={(e) => manejarCambioN1(e.target.value)}
            required
            disabled={listaN1.length === 0}
            className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm bg-white disabled:bg-slate-100"
          >
            <option value="">-- Seleccionar {etiquetas.n1} --</option>
            {listaN1.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">{etiquetas.n2} *</label>
          <select
            value={n2}
            onChange={(e) => manejarCambioN2(e.target.value)}
            required
            disabled={listaN2.length === 0}
            className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm bg-white disabled:bg-slate-100"
          >
            <option value="">-- Seleccionar {etiquetas.n2} --</option>
            {listaN2.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">{etiquetas.n3} *</label>
          <select
            value={ubigeoId}
            onChange={(e) => manejarCambioN3(e.target.value)}
            required
            disabled={listaN3.length === 0}
            className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm bg-white disabled:bg-slate-100"
          >
            <option value="">-- Seleccionar {etiquetas.n3} --</option>
            {listaN3.map((item) => (
              <option key={item.ubigeo_id} value={item.ubigeo_id}>
                {item.nivel_3} ({item.ubigeo_id})
              </option>
            ))}
          </select>
        </div>
      </div>

      {incluirCodigoPostal && (
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">
            Código Postal y Centro Poblado *
          </label>
          {codigosPostales.length > 0 ? (
            <select
              value={codigoPostal}
              onChange={(e) => setCodigoPostal(e.target.value)}
              required
              className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm bg-white"
            >
              {codigosPostales.map((cp, idx) => (
                <option key={`${cp.codigo_postal}-${idx}`} value={cp.codigo_postal}>
                  {cp.codigo_postal} — {cp.centro_poblado || n3Nombre}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={codigoPostal}
              onChange={(e) => setCodigoPostal(e.target.value)}
              required
              placeholder="Ej. 15038"
              className="w-full h-10 border border-slate-300 rounded-lg px-3 text-sm bg-white"
            />
          )}
        </div>
      )}
    </div>
  );
}
