'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export default function SelectorTerritorial({
  ubicacionInicial = null,
  codigoPostalInicial = '',
  incluirCodigoPostal = true,
  onCambioTerritorial,
}) {
  const [paises, setPaises] = useState(new Array());
  const [paisIso, setPaisIso] = useState('');
  const [paisNombre, setPaisNombre] = useState('');
  const [etiquetas, setEtiquetas] = useState({
    n1: 'Departamento',
    n2: 'Provincia',
    n3: 'Distrito',
  });

  const [listaN1, setListaN1] = useState(new Array());
  const [listaN2, setListaN2] = useState(new Array());
  const [listaN3, setListaN3] = useState(new Array());

  const [n1Id, setN1Id] = useState('');
  const [n1Nombre, setN1Nombre] = useState('');
  const [n2Id, setN2Id] = useState('');
  const [n2Nombre, setN2Nombre] = useState('');
  const [n3Id, setN3Id] = useState('');
  const [ubigeoCodigo, setUbigeoCodigo] = useState('');
  const [n3Nombre, setN3Nombre] = useState('');

  const [codigosPostales, setCodigosPostales] = useState(new Array());
  const [codigoPostal, setCodigoPostal] = useState(codigoPostalInicial || '');

  const aplicarEtiquetasPais = (paisObj) => {
    const etq = paisObj?.etiquetas_niveles || {};
    setEtiquetas({
      n1: etq['1'] || 'Departamento',
      n2: etq['2'] || 'Provincia',
      n3: etq['3'] || 'Distrito',
    });
  };

  const cargarCodigosPostales = useCallback(
    async (codigoUbigeo, distritoNombre, postalPreseleccionado = '') => {
      if (!incluirCodigoPostal) return;
      if (!codigoUbigeo && !distritoNombre) {
        setCodigosPostales(new Array());
        setCodigoPostal('');
        return;
      }

      let lista = new Array();

      if (codigoUbigeo) {
        const { data: dataLov } = await supabase
          .from('lov_codigo_postal')
          .select('codigo_postal, centro_poblado')
          .eq('codigo_ubigeo_id', String(codigoUbigeo))
          .order('codigo_postal', { ascending: true });
        lista = dataLov || new Array();
      }

      if (lista.length === 0 && distritoNombre) {
        const { data: dataStg } = await supabase
          .from('staging_codigos_postales')
          .select('codigo_postal, centro_poblado')
          .ilike('distrito', distritoNombre.trim())
          .order('codigo_postal', { ascending: true });
        lista = dataStg || new Array();
      }

      setCodigosPostales(lista);

      if (postalPreseleccionado) {
        setCodigoPostal(postalPreseleccionado);
      } else if (lista.length > 0) {
        setCodigoPostal(lista[0].codigo_postal);
      } else {
        setCodigoPostal('');
      }
    },
    [incluirCodigoPostal]
  );

  useEffect(() => {
    let activo = true;

    async function inicializar() {
      const { data: rowsPaises } = await supabase
        .from('paises_configuracion')
        .select('pais_iso, nombre_pais, niveles_totales, etiquetas_niveles')
        .order('nombre_pais', { ascending: true });

      if (!activo) return;
      const listaPaises = rowsPaises || new Array();
      setPaises(listaPaises);

      if (listaPaises.length === 0) return;

      const paisBuscado = String(ubicacionInicial?.pais || 'Perú').trim().toLowerCase();
      const paisObj =
        listaPaises.find(
          (p) =>
            String(p.nombre_pais || '').toLowerCase() === paisBuscado ||
            String(p.pais_iso || '').toLowerCase() === paisBuscado
        ) ||
        listaPaises.find((p) => p.pais_iso === 'PE') ||
        listaPaises[0];

      setPaisIso(paisObj.pais_iso);
      setPaisNombre(paisObj.nombre_pais);
      aplicarEtiquetasPais(paisObj);

      const { data: rowsN1 } = await supabase
        .from('ubicaciones_territoriales')
        .select('id, nombre, codigo_oficial')
        .eq('pais_iso', paisObj.pais_iso)
        .eq('nivel_jerarquia', 1)
        .order('nombre', { ascending: true });

      if (!activo) return;
      const listaNivel1 = rowsN1 || new Array();
      setListaN1(listaNivel1);

      const depInicial = ubicacionInicial?.departamento || (!ubicacionInicial ? 'Lima' : '');
      if (depInicial) {
        const encN1 = listaNivel1.find(
          (r) => String(r.nombre || '').toLowerCase() === String(depInicial).trim().toLowerCase()
        );
        if (encN1) {
          setN1Id(String(encN1.id));
          setN1Nombre(encN1.nombre);

          const { data: rowsN2 } = await supabase
            .from('ubicaciones_territoriales')
            .select('id, nombre, codigo_oficial')
            .eq('pais_iso', paisObj.pais_iso)
            .eq('nivel_jerarquia', 2)
            .eq('parent_id', encN1.id)
            .order('nombre', { ascending: true });

          if (!activo) return;
          const listaNivel2 = rowsN2 || new Array();
          setListaN2(listaNivel2);

          const provInicial =
            ubicacionInicial?.provincia || (!ubicacionInicial && encN1.nombre === 'Lima' ? 'Lima' : '');
          if (provInicial) {
            const encN2 = listaNivel2.find(
              (r) => String(r.nombre || '').toLowerCase() === String(provInicial).trim().toLowerCase()
            );
            if (encN2) {
              setN2Id(String(encN2.id));
              setN2Nombre(encN2.nombre);

              const { data: rowsN3 } = await supabase
                .from('ubicaciones_territoriales')
                .select('id, nombre, codigo_oficial')
                .eq('pais_iso', paisObj.pais_iso)
                .eq('nivel_jerarquia', 3)
                .eq('parent_id', encN2.id)
                .order('nombre', { ascending: true });

              if (!activo) return;
              const listaNivel3 = rowsN3 || new Array();
              setListaN3(listaNivel3);

              if (ubicacionInicial?.codigo_ubigeo_id_fk || ubicacionInicial?.distrito) {
                const encN3 = listaNivel3.find(
                  (r) =>
                    String(r.codigo_oficial || '') === String(ubicacionInicial.codigo_ubigeo_id_fk || '') ||
                    String(r.nombre || '').toLowerCase() ===
                      String(ubicacionInicial.distrito || '').trim().toLowerCase()
                );
                if (encN3) {
                  setN3Id(String(encN3.id));
                  setN3Nombre(encN3.nombre);
                  const codFinal = encN3.codigo_oficial || String(encN3.id);
                  setUbigeoCodigo(codFinal);
                  await cargarCodigosPostales(codFinal, encN3.nombre, codigoPostalInicial);
                }
              }
            }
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
        pais: paisNombre,
        pais_iso: paisIso,
        departamento: n1Nombre,
        provincia: n2Nombre,
        distrito: n3Nombre,
        codigo_ubigeo_id_fk: ubigeoCodigo,
        codigo_postal: codigoPostal,
      });
    }
  }, [paisNombre, paisIso, n1Nombre, n2Nombre, n3Nombre, ubigeoCodigo, codigoPostal, onCambioTerritorial]);

  async function manejarCambioPais(nuevoIso) {
    setPaisIso(nuevoIso);
    setN1Id('');
    setN1Nombre('');
    setN2Id('');
    setN2Nombre('');
    setN3Id('');
    setN3Nombre('');
    setUbigeoCodigo('');
    setListaN1(new Array());
    setListaN2(new Array());
    setListaN3(new Array());
    setCodigosPostales(new Array());
    setCodigoPostal('');

    if (!nuevoIso) {
      setPaisNombre('');
      return;
    }

    const paisObj = paises.find((p) => p.pais_iso === nuevoIso);
    setPaisNombre(paisObj?.nombre_pais || nuevoIso);
    aplicarEtiquetasPais(paisObj);

    const { data: rowsN1 } = await supabase
      .from('ubicaciones_territoriales')
      .select('id, nombre, codigo_oficial')
      .eq('pais_iso', nuevoIso)
      .eq('nivel_jerarquia', 1)
      .order('nombre', { ascending: true });

    setListaN1(rowsN1 || new Array());
  }

  async function manejarCambioN1(nuevoIdN1) {
    setN1Id(nuevoIdN1);
    setN2Id('');
    setN2Nombre('');
    setN3Id('');
    setN3Nombre('');
    setUbigeoCodigo('');
    setListaN2(new Array());
    setListaN3(new Array());
    setCodigosPostales(new Array());
    setCodigoPostal('');

    if (!nuevoIdN1) {
      setN1Nombre('');
      return;
    }

    const itemN1 = listaN1.find((r) => String(r.id) === String(nuevoIdN1));
    setN1Nombre(itemN1?.nombre || '');

    const { data: rowsN2 } = await supabase
      .from('ubicaciones_territoriales')
      .select('id, nombre, codigo_oficial')
      .eq('pais_iso', paisIso)
      .eq('nivel_jerarquia', 2)
      .eq('parent_id', Number(nuevoIdN1))
      .order('nombre', { ascending: true });

    setListaN2(rowsN2 || new Array());
  }

  async function manejarCambioN2(nuevoIdN2) {
    setN2Id(nuevoIdN2);
    setN3Id('');
    setN3Nombre('');
    setUbigeoCodigo('');
    setListaN3(new Array());
    setCodigosPostales(new Array());
    setCodigoPostal('');

    if (!nuevoIdN2) {
      setN2Nombre('');
      return;
    }

    const itemN2 = listaN2.find((r) => String(r.id) === String(nuevoIdN2));
    setN2Nombre(itemN2?.nombre || '');

    const { data: rowsN3 } = await supabase
      .from('ubicaciones_territoriales')
      .select('id, nombre, codigo_oficial')
      .eq('pais_iso', paisIso)
      .eq('nivel_jerarquia', 3)
      .eq('parent_id', Number(nuevoIdN2))
      .order('nombre', { ascending: true });

    setListaN3(rowsN3 || new Array());
  }

  async function manejarCambioN3(nuevoIdN3) {
    setN3Id(nuevoIdN3);
    if (!nuevoIdN3) {
      setN3Nombre('');
      setUbigeoCodigo('');
      setCodigosPostales(new Array());
      setCodigoPostal('');
      return;
    }

    const itemN3 = listaN3.find((r) => String(r.id) === String(nuevoIdN3));
    const nombreDistrito = itemN3?.nombre || '';
    const codFinal = itemN3?.codigo_oficial || String(itemN3?.id || '');
    setN3Nombre(nombreDistrito);
    setUbigeoCodigo(codFinal);
    await cargarCodigosPostales(codFinal, nombreDistrito, '');
  }

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">País *</label>
          <select
            value={paisIso}
            onChange={(e) => manejarCambioPais(e.target.value)}
            required
            className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm bg-white"
          >
            <option value="">-- Seleccionar País --</option>
            {paises.map((p) => (
              <option key={p.pais_iso} value={p.pais_iso}>
                {p.nombre_pais}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">{etiquetas.n1} *</label>
          <select
            value={n1Id}
            onChange={(e) => manejarCambioN1(e.target.value)}
            required
            disabled={listaN1.length === 0}
            className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm bg-white disabled:bg-slate-100"
          >
            <option value="">-- Seleccionar {etiquetas.n1} --</option>
            {listaN1.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">{etiquetas.n2} *</label>
          <select
            value={n2Id}
            onChange={(e) => manejarCambioN2(e.target.value)}
            required
            disabled={listaN2.length === 0}
            className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm bg-white disabled:bg-slate-100"
          >
            <option value="">-- Seleccionar {etiquetas.n2} --</option>
            {listaN2.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">{etiquetas.n3} *</label>
          <select
            value={n3Id}
            onChange={(e) => manejarCambioN3(e.target.value)}
            required
            disabled={listaN3.length === 0}
            className="w-full h-10 border border-slate-300 rounded-lg px-2.5 text-sm bg-white disabled:bg-slate-100"
          >
            <option value="">-- Seleccionar {etiquetas.n3} --</option>
            {listaN3.map((item) => (
              <option key={item.id} value={item.id}>
                {item.nombre} {item.codigo_oficial ? `(${item.codigo_oficial})` : ''}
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

