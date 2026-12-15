'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { CONFIGURACION_TABLAS_CRUD, ROL_ID_ADMIN } from '@/lib/adminConfig';
import SelectorTerritorial from '@/components/admin/SelectorTerritorial';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://supabase.co';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_uNtOayIxxDaxozSL4uA7Qw_j8adfYS1';

export default function ModalGenericoCrud({
  tabla,
  registroEditar = null,
  usuarioActual,
  rolId,
  onCerrar,
  onGuardadoExitoso,
}) {
  const config = CONFIGURACION_TABLAS_CRUD[tabla];
  const esAdmin = Number(rolId) === ROL_ID_ADMIN;
  const esNuevo = !registroEditar;

  const [valores, setValores] = useState({});
  const [guardando, setGuardando] = useState(false);

  const [planes, setPlanes] = useState([]);
  const [categoriasArticulos, setCategoriasArticulos] = useState([]);
  const [opcionesSiNo, setOpcionesSiNo] = useState([]);
  const [estadosLead, setEstadosLead] = useState([]);
  const [tiposFinanciera, setTiposFinanciera] = useState([]);
  const [vouchers, setVouchers] = useState([]);



  const [nuevoVoucher, setNuevoVoucher] = useState({
    plan_id_fk: '',
    monto_pago: '',
    metodo_pago: 'Yape',
    numero_operacion: '',
    observaciones: '',
  });
  const [guardandoVoucher, setGuardandoVoucher] = useState(false);


  const [territorioColab, setTerritorioColab] = useState({
    pais: registroEditar?.pais || 'Perú',
    departamento: registroEditar?.departamento || 'Lima',
    provincia: registroEditar?.provincia || 'Lima',
    distrito: registroEditar?.distrito || '',
    codigo_ubigeo_id_fk: registroEditar?.codigo_ubigeo_id_fk || '',
  });

  useEffect(() => {
    const iniciales = {};
    (config?.campos || []).forEach((c) => {
      if (c.soloTabla) return;
      const rawVal = registroEditar?.[c.nombre];
      if (c.tipo === 'datetime-local' && rawVal) {
        const d = new Date(rawVal);
        if (!Number.isNaN(d.getTime())) {
          const localLima = new Date(d.getTime() - 5 * 60 * 60 * 1000);
          iniciales[c.nombre] = localLima.toISOString().slice(0, 16);
          return;
        }
      }
      iniciales[c.nombre] = rawVal ?? '';
    });
    setValores(iniciales);
  }, [config, registroEditar]);


  const cargarVouchersAnuncio = useCallback(async (anuncioId) => {
    if (!anuncioId) return;
    const { data } = await supabase
      .from('vouchers_pago')
      .select('*')
      .eq('anuncio_id_fk', anuncioId)
      .order('fecha_pago', { ascending: false });
    setVouchers(data || []);
  }, []);

  useEffect(() => {
    let activo = true;
    async function cargarExtras() {
      if (tabla === 'prestamista') {
        const { data: resFin } = await supabase
          .from('lov_tipo_financiera')
          .select('nombre')
          .order('nombre', { ascending: true });
        if (activo) {
          setTiposFinanciera((resFin || []).map((r) => r.nombre).filter(Boolean));
        }
      }

      if (tabla === 'contacte_agente') {
        const { data: resEstados, error: errEstados } = await supabase
          .from('lov_estado_lead')
          .select('estado_lead')
          .order('estado_lead', { ascending: true });
        if (errEstados) {
          console.error('Error leyendo lov_estado_lead:', errEstados.message);
        }
        if (activo) {
          setEstadosLead((resEstados || []).map((r) => r.estado_lead).filter(Boolean));
        }
      }



      if (tabla === 'articulos_guia' && esAdmin) {
        const [resCats, resSiNo] = await Promise.all([
          supabase.from('lov_categoria_articulos').select('nombre').order('nombre', { ascending: true }),
          supabase.from('lov_si_no').select('si_no'),
        ]);
        if (activo) {
          setCategoriasArticulos((resCats.data || []).map((c) => c.nombre));
          setOpcionesSiNo((resSiNo.data || []).map((s) => s.si_no));
        }
      }

      if (tabla === 'anuncio' && esAdmin) {

        const { data: rowsPlanes } = await supabase
          .from('lov_planes')
          .select('*')
          .order('precio_mensual', { ascending: true });
        if (activo) {
          setPlanes(rowsPlanes || []);
          if (rowsPlanes?.length > 0) {
            setNuevoVoucher((prev) => ({
              ...prev,
              plan_id_fk: prev.plan_id_fk || rowsPlanes[0].plan_id,
              monto_pago: prev.monto_pago || rowsPlanes[0].precio_mensual,
            }));
          }
        }
        if (!esNuevo && registroEditar?.anuncio_id) {
          await cargarVouchersAnuncio(registroEditar.anuncio_id);
        }
      }
    }
    cargarExtras();
    return () => {
      activo = false;
    };
  }, [tabla, esAdmin, esNuevo, registroEditar, cargarVouchersAnuncio]);


  const manejarCambio = (nombre, valor) => {
    setValores((prev) => {
      const siguiente = { ...prev, [nombre]: valor };
      if (tabla === 'anuncio' && nombre === 'plan_id_fk') {
        const planObj = planes.find((p) => p.plan_id === valor);
        if (planObj) siguiente.monto_plan = planObj.precio_mensual;
      }
      return siguiente;
    });
  };

  async function registrarVoucherPago() {
    if (!registroEditar?.anuncio_id) return;
    if (!nuevoVoucher.plan_id_fk || !nuevoVoucher.monto_pago) {
      alert('Selecciona el plan pagado e ingresa el monto.');
      return;
    }

    setGuardandoVoucher(true);
    try {
      const { error } = await supabase.from('vouchers_pago').insert([
        {
          anuncio_id_fk: registroEditar.anuncio_id,
          plan_id_fk: nuevoVoucher.plan_id_fk,
          monto_pago: Number(nuevoVoucher.monto_pago),
          metodo_pago: nuevoVoucher.metodo_pago,
          numero_operacion: nuevoVoucher.numero_operacion.trim() || null,
          observaciones: nuevoVoucher.observaciones.trim() || null,
          registrado_por: usuarioActual?.email || 'admin',
        },
      ]);

      if (error) throw error;

      alert('¡Voucher registrado! El anuncio fue renovado automáticamente y se generó la comisión si corresponde.');
      setNuevoVoucher((prev) => ({ ...prev, numero_operacion: '', observaciones: '' }));
      await cargarVouchersAnuncio(registroEditar.anuncio_id);
      onGuardadoExitoso(false);
    } catch (err) {
      alert('Error al registrar voucher: ' + err.message);
    } finally {
      setGuardandoVoucher(false);
    }
  }


  async function notificarActivacionCuenta(correoDestino, nombreCompleto, rolIdAsignado) {
    try {
      const nombresRoles = {
        3: 'Propietario',
        4: 'Agente Inmobiliario',
        5: 'Cerraduría',
        6: 'Arrendador',
        8: 'Administrador',
        9: 'Entidad Financiera',
        10: 'Anunciante',
        11: 'Administrador de Propiedades',
        12: 'Colaborador',
      };
      const nombreRol = nombresRoles[Number(rolIdAsignado)] || 'Socio Comercial';

      await fetch(`${SUPABASE_URL}/functions/v1/enviar-correo`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          apikey: SUPABASE_ANON_KEY,
        },
        body: JSON.stringify({
          destinatario: correoDestino,
          asunto: '¡Tu cuenta ha sido ACTIVADA! - Inmobiliaria Orlando Peña',
          mensaje:
            `Hola ${nombreCompleto},\n\n` +
            `Tu solicitud ha sido aprobada y tu cuenta ya se encuentra ACTIVA con el rol de ${nombreRol}.\n` +
            `Ya puedes ingresar al sistema desde la opción "Iniciar sesión" usando este mismo correo electrónico.\n\n` +
            `Atentamente,\nEquipo Inmobiliaria Orlando Peña`,
        }),
      });
    } catch (e) {
      console.warn('No se pudo enviar correo de activación:', e.message);
    }
  }

  async function manejarGuardar(e) {
    e.preventDefault();
    setGuardando(true);
    try {
      const tablaDestino = config.tablaDestino || tabla;
      const pk = config.pk;
      const hoyIso = new Date().toISOString().split('T')[0];
      const payload = {};

      config.campos.forEach((c) => {
        if (c.soloTabla) return;
        if (c.soloAdmin && !esAdmin) return;
        let val = valores[c.nombre];
        if (val === '' || val === undefined) {
          val = tabla === 'prestamista' && c.tipo === 'number' ? 0 : null;
        }
        if (c.tipo === 'number' && val !== null) val = Number(val);
        if (c.tipo === 'datetime-local' && val !== null) {
          val = new Date(`${val}:00-05:00`).toISOString();
        }
        payload[c.nombre] = val;
      });


      if (tabla === 'colaboradores') {
        if (!territorioColab.codigo_ubigeo_id_fk) {
          throw new Error('Selecciona la ubicación territorial del colaborador.');
        }
        payload.codigo_ubigeo_id_fk = territorioColab.codigo_ubigeo_id_fk;
        payload.rol_id_fk = 12;
      }

      const tablasSinAuditoriaClasica = [
        'prestamista',
        'asignacion_servicio_ejecucion',
        'asignacion_prestamista_hipoteca',
      ];

      if (tabla === 'articulos_guia') {
        payload.publicado = payload.publicado === 'Si' || payload.publicado === true;
        payload.updated_at = new Date().toISOString();
        if (esNuevo) {
          payload.autor_id = usuarioActual?.id || null;
        }
      } else if (tabla === 'configuracion_sistema') {
        payload.updated_at = new Date().toISOString();
        payload.updated_by = usuarioActual?.id || null;
      } else if (!tablasSinAuditoriaClasica.includes(tabla)) {
        payload.fecha_actualizacion = hoyIso;
        if (esNuevo) {
          payload.creado_por = usuarioActual?.email || 'admin';
          payload.fecha_creacion = hoyIso;
        }
      }


      if (esNuevo) {
        if (tabla === 'colaboradores' || tablaDestino === 'usuario_autenticado') {
          payload.usuario_id = crypto.randomUUID();
          payload.password_hash = 'Email-OTP-Flow';
          payload.verificado = payload.estado_cuenta === 'activo';
        } else if (tabla === 'agente_inmobiliario') {
          payload.agente_id = `AGT-${Math.floor(100 + Math.random() * 900)}`;
        } else if (tabla === 'anuncio') {
          payload.anuncio_id = `ANUN-${Math.floor(100 + Math.random() * 900)}`;
          payload.usuario_id_fk = payload.usuario_id_fk || usuarioActual?.id;
        }


        const { error } = await supabase.from(tablaDestino).insert([payload]);
        if (error) throw error;
      } else {
        const idValor = registroEditar[pk];
        const { error } = await supabase.from(tablaDestino).update(payload).eq(pk, idValor);
        if (error) throw error;
      }

      const seActivoAhora =
        (tablaDestino === 'usuario_autenticado') &&
        String(payload.estado_cuenta || '').toLowerCase() === 'activo' &&
        String(registroEditar?.estado_cuenta || '').toLowerCase() !== 'activo';

      if (seActivoAhora && payload.correo) {
        await notificarActivacionCuenta(
          payload.correo,
          `${payload.nombre || ''} ${payload.apellido || ''}`.trim(),
          payload.rol_id_fk || 12
        );
      }

      alert(esNuevo ? '¡Registro creado correctamente!' : '¡Registro actualizado correctamente!');
      onGuardadoExitoso(true);
    } catch (err) {
      alert('Error al guardar: ' + err.message);
    } finally {
      setGuardando(false);
    }
  }

  if (!config) return null;

  const camposVisibles = config.campos.filter((c) => {
    if (c.soloTabla) return false;
    if (c.soloAdmin && !esAdmin) return false;
    if (tabla === 'colaboradores' && c.nombre === 'codigo_ubigeo_id_fk') return false;
    return true;
  });

  return (
    <div className="fixed inset-0 bg-black/65 z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="bg-[#002e50] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <h3 className="font-extrabold text-base">
            {esNuevo ? `+ Nuevo en ${config.titulo}` : `Editar ${config.titulo}`}
          </h3>
          <button
            type="button"
            onClick={onCerrar}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 flex flex-col gap-5 text-sm">
          <form onSubmit={manejarGuardar} className="flex flex-col gap-3.5">
            {tabla === 'colaboradores' && (
              <SelectorTerritorial
                ubicacionInicial={registroEditar}
                incluirCodigoPostal={false}
                onCambioTerritorial={setTerritorioColab}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {camposVisibles.map((campo) => (
                <div key={campo.nombre}>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    {campo.label} {campo.requerido ? '*' : ''}
                  </label>

                  {tabla === 'prestamista' && campo.nombre === 'tipo_prestamista' ? (
                    <select
                      value={valores[campo.nombre] ?? ''}
                      required={campo.requerido}
                      onChange={(e) => manejarCambio(campo.nombre, e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
                    >
                      <option value="">-- Seleccionar Tipo Entidad --</option>
                      {tiposFinanciera.map((tf) => (
                        <option key={tf} value={tf}>
                          {tf}
                        </option>
                      ))}
                    </select>
                  ) : tabla === 'contacte_agente' && campo.nombre === 'estado_lead' ? (
                    <select
                      value={valores[campo.nombre] ?? ''}
                      required={campo.requerido}
                      onChange={(e) => manejarCambio(campo.nombre, e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
                    >
                      <option value="">-- Seleccionar Estado --</option>
                      {estadosLead.map((est) => (
                        <option key={est} value={est}>
                          {est}
                        </option>
                      ))}
                    </select>
                  ) : tabla === 'articulos_guia' && campo.nombre === 'categoria' ? (

                    <select
                      value={valores[campo.nombre] ?? ''}
                      required={campo.requerido}
                      onChange={(e) => manejarCambio(campo.nombre, e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
                    >
                      <option value="">-- Seleccionar Categoría --</option>
                      {categoriasArticulos.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                  ) : tabla === 'articulos_guia' && campo.nombre === 'publicado' ? (
                    <select
                      value={
                        valores.publicado === true
                          ? opcionesSiNo.find((o) => o.toLowerCase() === 'si') || 'Si'
                          : valores.publicado === false
                          ? opcionesSiNo.find((o) => o.toLowerCase() === 'no') || 'No'
                          : valores.publicado ?? ''
                      }
                      onChange={(e) => manejarCambio(campo.nombre, e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
                    >
                      <option value="">-- Seleccionar --</option>
                      {opcionesSiNo.map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  ) : tabla === 'anuncio' && campo.nombre === 'plan_id_fk' ? (
                    <select
                      value={valores[campo.nombre] ?? ''}
                      onChange={(e) => manejarCambio(campo.nombre, e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
                    >
                      <option value="">-- Seleccionar Plan --</option>
                      {planes.map((p) => (
                        <option key={p.plan_id} value={p.plan_id}>
                          {p.nombre_plan} (S/ {p.precio_mensual})
                        </option>
                      ))}
                    </select>
                  ) : campo.tipo === 'textarea' ? (
                    <textarea
                      rows={4}
                      required={campo.requerido}
                      value={valores[campo.nombre] ?? ''}
                      onChange={(e) => manejarCambio(campo.nombre, e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2.5"
                    />
                  ) : campo.tipo === 'select' ? (
                    <select
                      value={valores[campo.nombre] ?? ''}
                      required={campo.requerido}
                      onChange={(e) => manejarCambio(campo.nombre, e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-lg px-2.5 bg-white"
                    >
                      <option value="">-- Seleccionar --</option>
                      {(campo.opciones || []).map((op) => (
                        <option key={op} value={op}>
                          {op}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={campo.tipo || 'text'}
                      step={campo.tipo === 'number' ? 'any' : undefined}
                      required={campo.requerido}
                      value={valores[campo.nombre] ?? ''}
                      onChange={(e) => manejarCambio(campo.nombre, e.target.value)}
                      className="w-full h-10 border border-slate-300 rounded-lg px-3"
                    />
                  )}

                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onCerrar}
                className="px-4 py-2 rounded-lg border border-slate-300 font-bold text-xs text-slate-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardando}
                className="px-5 py-2 rounded-lg bg-[#006aff] hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
              >
                {guardando ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </form>


          {tabla === 'anuncio' && esAdmin && !esNuevo && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col gap-3">
              <h4 className="font-extrabold text-[#002e50] text-xs uppercase">
                💳 Control Financiero de Vouchers y Comisiones
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Plan Pagado</label>
                  <select
                    value={nuevoVoucher.plan_id_fk}
                    onChange={(e) => {
                      const pObj = planes.find((p) => p.plan_id === e.target.value);
                      setNuevoVoucher((prev) => ({
                        ...prev,
                        plan_id_fk: e.target.value,
                        monto_pago: pObj ? pObj.precio_mensual : prev.monto_pago,
                      }));
                    }}
                    className="w-full h-9 border border-slate-300 rounded-lg px-2 bg-white"
                  >
                    {planes.map((p) => (
                      <option key={p.plan_id} value={p.plan_id}>
                        {p.nombre_plan} (S/ {p.precio_mensual})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Monto Pagado (S/)</label>
                  <input
                    type="number"
                    step="any"
                    value={nuevoVoucher.monto_pago}
                    onChange={(e) => setNuevoVoucher((prev) => ({ ...prev, monto_pago: e.target.value }))}
                    className="w-full h-9 border border-slate-300 rounded-lg px-2.5 bg-white"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Medio de Pago</label>
                  <select
                    value={nuevoVoucher.metodo_pago}
                    onChange={(e) => setNuevoVoucher((prev) => ({ ...prev, metodo_pago: e.target.value }))}
                    className="w-full h-9 border border-slate-300 rounded-lg px-2 bg-white"
                  >
                    <option value="Yape">Yape</option>
                    <option value="Plin">Plin</option>
                    <option value="Transferencia BCP">Transferencia BCP</option>
                    <option value="Transferencia Interbank">Transferencia Interbank</option>
                    <option value="Tarjeta / Pasarela">Tarjeta / Pasarela</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">N.° Operación</label>
                  <input
                    type="text"
                    value={nuevoVoucher.numero_operacion}
                    onChange={(e) => setNuevoVoucher((prev) => ({ ...prev, numero_operacion: e.target.value }))}
                    placeholder="Ej. 00458921"
                    className="w-full h-9 border border-slate-300 rounded-lg px-2.5 bg-white"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={registrarVoucherPago}
                disabled={guardandoVoucher}
                className="self-start bg-[#10b981] hover:bg-emerald-600 text-white font-bold px-4 py-2 rounded-lg text-xs cursor-pointer"
              >
                {guardandoVoucher ? 'Procesando...' : '+ Registrar Voucher y Renovar 30 Días'}
              </button>


              {vouchers.length > 0 && (
                <div className="mt-2 border-t border-emerald-200 pt-2">
                  <span className="font-bold text-[11px] text-slate-700 block mb-1">
                    Historial de pagos registrados ({vouchers.length}):
                  </span>
                  <div className="flex flex-col gap-1 text-[11px]">
                    {vouchers.map((v) => (
                      <div key={v.id} className="bg-white border border-emerald-200 rounded px-2.5 py-1.5 flex justify-between">
                        <span>
                          <strong>{v.plan_id_fk}</strong> • {v.metodo_pago} {v.numero_operacion ? `(Op: ${v.numero_operacion})` : ''}
                        </span>
                        <span className="font-bold text-emerald-700">S/ {Number(v.monto_pago).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
