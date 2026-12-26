export const ROL_ID_ADMIN = 8;

export const MODULOS_ADMIN = [
  {
    id: 'inventario_ventas',
    titulo: '1. Inventario, Proyectos y Ventas',
    tablas: ['propiedad', 'proyectos_desarrolladores', 'analitica_inventario', 'anuncio', 'tasacion_distrital_grafico'],
  },


  {
    id: 'corretaje_agentes',
    titulo: '2. Corretaje y CRM',
    tablas: ['crm_seguimiento', 'seguimiento_ejecucion_ingresos', 'agente_inmobiliario', 'contacte_agente', 'visita'],
  },


  {
    id: 'servicios_inmobiliarios',
    titulo: '3. Servicios Inmobiliarios',
    tablas: ['asignacion_servicio_ejecucion'],
  },
  {
    id: 'financiamiento_hipotecas',
    titulo: '4. Financiamiento e Hipotecas',
    tablas: ['asignacion_prestamista_hipoteca', 'prestamista', 'simulacion_hipotecaria'],
  },
  {
    id: 'colaboradores_planes',
    titulo: '5. Colaboradores y Planes',
    tablas: ['productividad_colaboradores', 'colaboradores', 'liquidacion_colaborador'],
  },
  {
    id: 'alquileres_contratos',
    titulo: '6. Alquileres y Contratos',
    rolesPermitidos: new Array(8, 6),
    tablas: ['gestion_alquileres_contratos'],
  },
  {
    id: 'administracion_control',
    titulo: '7. Administración y Control',
    soloAdmin: true,
    tablas: ['panel_ejecutivo_productividad', 'usuario_autenticado', 'cerraduria', 'articulos_guia', 'lov_servicios_profesionales', 'lov_servicios_terceros', 'configuracion_sistema'],
  },


];

export const CONFIGURACION_TABLAS_CRUD = {
  propiedad: {
    titulo: 'Propiedades (Esquema Completo)',
    pk: 'propiedad_id',
    campos: [
      { nombre: 'propiedad_id', label: 'ID Propiedad', tipo: 'text', requerido: true },
      { nombre: 'usuario_id_fk', label: 'ID Usuario Registrador FK', tipo: 'text' },
      { nombre: 'propietario_nombre', label: 'Nombre Propietario Real (si captó Colab)', tipo: 'text' },
      { nombre: 'propietario_correo', label: 'Correo Propietario Real (Leads)', tipo: 'email' },
      { nombre: 'propietario_telefono', label: 'WhatsApp Propietario Real', tipo: 'text' },

      { nombre: 'tipo_propiedad', label: 'Tipo Propiedad', tipo: 'select', opciones: ['Casa', 'Departamento', 'Terreno', 'Local', 'Oficina', 'Edificio', 'Lote'] },
      { nombre: 'subtipo_propiedad', label: 'Subtipo Propiedad', tipo: 'text' },
      { nombre: 'titulo', label: 'Título de Anuncio', tipo: 'text', requerido: true },
      { nombre: 'codigo_ubigeo_id_fk', label: 'Ubicación Territorial', tipo: 'text' },
      { nombre: 'pais', label: 'País', tipo: 'text' },
      { nombre: 'departamento', label: 'Departamento', tipo: 'text' },
      { nombre: 'provincia', label: 'Provincia', tipo: 'text' },
      { nombre: 'distrito', label: 'Distrito', tipo: 'text' },
      { nombre: 'codigo_postal', label: 'Código Postal y Centro Poblado', tipo: 'select', requerido: true },
      { nombre: 'latitud', label: 'Latitud', tipo: 'number' },
      { nombre: 'longitud', label: 'Longitud', tipo: 'number' },
      { nombre: 'geocode_precision', label: 'Precisión Geocode', tipo: 'text' },
      { nombre: 'referencia_mapa', label: 'Referencia Mapa', tipo: 'text' },
      { nombre: 'enlace_mapa', label: 'Enlace Mapa', tipo: 'text' },
      { nombre: 'direccion', label: 'Dirección', tipo: 'text' },
      { nombre: 'descripcion', label: 'Descripción', tipo: 'text' },
      { nombre: 'area_terreno', label: 'Área Terreno (m²)', tipo: 'number' },
      { nombre: 'area_construida', label: 'Área Construida (m²)', tipo: 'number' },
      { nombre: 'habitaciones', label: 'Habitaciones', tipo: 'number' },
      { nombre: 'banos', label: 'Baños', tipo: 'number' },
      { nombre: 'estacionamientos', label: 'Estacionamientos', tipo: 'number' },
      { nombre: 'ano_construccion', label: 'Año Construcción', tipo: 'number' },
      { nombre: 'estado_propiedad', label: 'Estado Propiedad', tipo: 'select', opciones: ['nueva', 'usada', 'en_construccion', 'remodelada'] },
      { nombre: 'precio_base', label: 'Precio Base ($)', tipo: 'number', requerido: true },
      { nombre: 'moneda', label: 'Moneda', tipo: 'select', opciones: ['USD', 'PEN'] },
      { nombre: 'foto_principal', label: 'Foto Principal', tipo: 'text' },
      { nombre: 'estado_publicacion', label: 'Estado Publicación', tipo: 'select', opciones: ['disponible', 'vendida', 'alquilada', 'reservada'] },
      { nombre: 'cuota_mantenimiento', label: 'Cuota Mantenimiento', tipo: 'number' },
      { nombre: 'situacion_propiedad', label: 'Situación Propiedad', tipo: 'text' },
      { nombre: 'sotano', label: 'Sótano', tipo: 'select', opciones: ['Sí', 'No'] },
      { nombre: 'almacen', label: 'Almacén', tipo: 'select', opciones: ['Sí', 'No'] },
      { nombre: 'vista', label: 'Vista', tipo: 'text' },
    ],
  },
  proyectos_desarrolladores: {
    titulo: 'Proyectos / Desarrolladores',
    soloAdmin: true,
    esVistaPersonalizada: true,
    enPreparacion: true,
    descripcionPreparacion: 'Módulo preparado según estándar PropTech internacional para gestionar constructoras, proyectos en planos/estreno, torres y unidades hijas vinculadas al inventario de ventas.',
    campos: [],
  },
  analitica_inventario: {
    titulo: 'Distribución de Propiedades',
    esVistaPersonalizada: true,
    campos: [],
  },

  anuncio: {
    titulo: 'Anuncios',
    pk: 'anuncio_id',
    campos: [
      { nombre: 'propiedad_id_fk', label: 'ID Propiedad FK', tipo: 'text', requerido: true },
      { nombre: 'tipo_anuncio', label: 'Tipo de Anuncio', tipo: 'select', opciones: ['Venta', 'Alquiler'], requerido: true },
      { nombre: 'usuario_id_fk', label: 'ID Usuario FK', tipo: 'text' },
      { nombre: 'agente_id_fk', label: 'ID Agente FK', tipo: 'text' },
      { nombre: 'plan_id_fk', label: 'Plan Asignado (LOV)', tipo: 'select', soloAdmin: true },
      { nombre: 'monto_plan', label: 'Monto Plan (S/)', tipo: 'number', soloAdmin: true },
      { nombre: 'fecha_publicacion', label: 'Fecha Publicación', tipo: 'date' },
      { nombre: 'fecha_vencimiento', label: 'Fecha Vencimiento', tipo: 'date', soloAdmin: true },
      { nombre: 'estado_pago', label: 'Estado Pago', tipo: 'select', opciones: ['periodo_gratis', 'por_vencer', 'pagado', 'vencido'], soloAdmin: true },
      { nombre: 'estado_anuncio', label: 'Estado Anuncio', tipo: 'select', lovTabla: 'lov_estado_anuncio', lovColumna: 'estado_anuncio' },

    ],
  },
  liquidacion_colaborador: {
    titulo: 'Liquidación Colaboradores',
    pk: 'liquidacion_id',
    rolesPermitidos: new Array(8, 12),
    soloLecturaNoAdmin: true,
    campos: [
      { nombre: 'nombre_colaborador', label: 'Colaborador', tipo: 'text', soloAdmin: true },
      { nombre: 'propiedad_id_fk', label: 'ID Propiedad', tipo: 'text' },
      { nombre: 'anuncio_id_fk', label: 'ID Anuncio', tipo: 'text' },
      { nombre: 'oportunidad_id_fk', label: 'ID Oportunidad CRM', tipo: 'text', soloAdmin: true },
      { nombre: 'plan_id_fk', label: 'Plan Origen', tipo: 'text', soloAdmin: true },

      { nombre: 'concepto_comision', label: 'Concepto de Comisión', tipo: 'text' },
      { nombre: 'monto_base_operacion', label: 'Monto Cobrado (S/)', tipo: 'number', soloAdmin: true },
      { nombre: 'porcentaje_aplicado', label: '% Comisión', tipo: 'number', soloAdmin: true },
      { nombre: 'monto_a_pagar', label: 'Comisión a Pagar (S/)', tipo: 'number' },
      { nombre: 'estado_liquidacion', label: 'Estado Liquidación', tipo: 'select', opciones: ['pendiente_rhe', 'programado', 'pagado', 'anulado'] },
      { nombre: 'numero_rhe', label: 'N.° Recibo por Honorarios (RHE)', tipo: 'text' },
      { nombre: 'medio_pago', label: 'Medio de Pago al Colaborador', tipo: 'select', opciones: ['Yape', 'Plin', 'Transferencia Bancaria'] },
      { nombre: 'voucher_pago_url', label: 'Enlace Voucher de Transferencia', tipo: 'text' },
    ],
  },
  agente_inmobiliario: {
    titulo: 'Agentes Inmobiliarios',
    pk: 'agente_id',
    soloAdmin: true,
    campos: [
      { nombre: 'tipo_agente', label: 'Tipo Agente (LOV)', tipo: 'select', lovTabla: 'lov_tipo_agente', lovColumna: 'tipo_agente', requerido: true },
      { nombre: 'cerraduria_id_fk', label: 'ID Empresa / Constructora FK', tipo: 'text' },
      { nombre: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { nombre: 'apellido', label: 'Apellido', tipo: 'text', requerido: true },
      { nombre: 'correo', label: 'Correo Electrónico', tipo: 'email', requerido: true },
      { nombre: 'telefono', label: 'Teléfono Agente', tipo: 'text' },
      { nombre: 'licencia', label: 'Licencia MVCS', tipo: 'text' },
      { nombre: 'ubicacion_id', label: 'ID Distrito (Ubicación)', tipo: 'number' },
      { nombre: 'zona_servicio', label: 'Distrito Servicio', tipo: 'text', soloTabla: true },
      { nombre: 'zona_inmobiliaria', label: 'Zona Inmobiliaria', tipo: 'text', soloTabla: true },
      { nombre: 'foto', label: 'Foto (archivo)', tipo: 'text' },
      { nombre: 'descripcion', label: 'Descripción / Experiencia', tipo: 'text' },
      { nombre: 'prioridad', label: 'Prioridad Plan Socio (LOV)', tipo: 'select', lovTabla: 'lov_prioridad_agente', lovColumna: 'prioridad' },
      { nombre: 'monto_inversion', label: 'Inversión Plan (S/)', tipo: 'number', soloTabla: true },
      { nombre: 'leads', label: 'Máximo Leads', tipo: 'number', soloTabla: true },
      { nombre: 'leads_recibidos', label: 'Leads Recibidos', tipo: 'number' },
    ],
  },

  contacte_agente: {
    titulo: 'Solicitudes a Agentes',
    pk: 'contacte_id',
    campos: [
      { nombre: 'agente_id_fk', label: 'Agente ID', tipo: 'text' },
      { nombre: 'nombre', label: 'Nombre Interesado', tipo: 'text', requerido: true },
      { nombre: 'apellidos', label: 'Apellidos', tipo: 'text' },
      { nombre: 'email_interesado', label: 'Correo Interesado', tipo: 'email', requerido: true },
      { nombre: 'telefono', label: 'Teléfono', tipo: 'text' },
      { nombre: 'estado_lead', label: 'Estado Lead', tipo: 'text' },
      { nombre: 'estado_visita', label: 'Estado Visita', tipo: 'text' },
      { nombre: 'tipo_visita', label: 'Tipo Visita', tipo: 'text' },
      { nombre: 'fecha_contacte', label: 'Fecha Contacto', tipo: 'datetime-local' },
    ],
  },


  colaboradores: {
    titulo: 'Colaboradores',
    tablaOrigen: 'vw_colaboradores_detalle',
    tablaDestino: 'usuario_autenticado',
    pk: 'usuario_id',
    soloAdmin: true,
    campos: [
      { nombre: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { nombre: 'apellido', label: 'Apellido', tipo: 'text', requerido: true },
      { nombre: 'correo', label: 'Correo Electrónico', tipo: 'email', requerido: true },
      { nombre: 'telefono', label: 'Teléfono / WhatsApp', tipo: 'text', requerido: true },
      { nombre: 'pais', label: 'País', tipo: 'text', soloTabla: true },
      { nombre: 'departamento', label: 'Departamento', tipo: 'text', soloTabla: true },
      { nombre: 'provincia', label: 'Provincia', tipo: 'text', soloTabla: true },
      { nombre: 'distrito', label: 'Distrito', tipo: 'text', soloTabla: true },
      { nombre: 'codigo_ubigeo_id_fk', label: 'Ubicación Territorial (País y Distrito)', tipo: 'text', soloFormulario: true, requerido: true },
      { nombre: 'direccion', label: 'Dirección', tipo: 'text', requerido: true },
      { nombre: 'referencia', label: 'Referencia', tipo: 'text', requerido: true },
      { nombre: 'estado_cuenta', label: 'Estado Cuenta', tipo: 'select', lovTabla: 'lov_estado_cuenta', lovColumna: 'estado_cuenta', requerido: true },

    ],
  },
  prestamista: {
    titulo: 'Socios Prestamistas (Bancos / Cajas)',
    pk: 'prestamista_id',
    soloAdmin: true,
    campos: [
      { nombre: 'prestamista_id', label: 'ID Prestamista', tipo: 'text', soloTabla: true },
      { nombre: 'nombre', label: 'Nombre Entidad / Ejecutivo', tipo: 'text', requerido: true },
      { nombre: 'tipo_prestamista', label: 'Tipo Entidad Financiera', tipo: 'select', requerido: true },
      { nombre: 'correo', label: 'Correo Ejecutivo (Recibe derivaciones)', tipo: 'email', requerido: true },
      { nombre: 'telefono', label: 'Teléfono / WhatsApp', tipo: 'text' },
      { nombre: 'sitio_web', label: 'Sitio Web', tipo: 'text' },
      { nombre: 'porcentaje_comision', label: '% Comisión (Decimal, ej: 0.015 = 1.5%)', tipo: 'number' },
      { nombre: 'monto_fijo_comision_usd', label: 'Bono Fijo Comisión (USD)', tipo: 'number' },
    ],
  },

  cerraduria: {
    titulo: 'Empresas y Constructoras',
    pk: 'cerraduria_id',
    soloAdmin: true,
    campos: [
      { nombre: 'cerraduria_id', label: 'ID Empresa', tipo: 'text', soloTabla: true },
      { nombre: 'tipo_empresa', label: 'Tipo Empresa (LOV)', tipo: 'select', lovTabla: 'lov_tipo_empresa', lovColumna: 'tipo_empresa', requerido: true },
      { nombre: 'nombre', label: 'Razón Social / Nombre Empresa', tipo: 'text', requerido: true },
      { nombre: 'correo', label: 'Correo Corporativo', tipo: 'email', requerido: true },
      { nombre: 'telefono', label: 'Teléfono / WhatsApp', tipo: 'text' },
      { nombre: 'sitio_web', label: 'Sitio Web', tipo: 'text' },
      { nombre: 'ubicacion_id', label: 'ID Distrito (Ubicación)', tipo: 'number' },
      { nombre: 'distrito', label: 'Distrito', tipo: 'text', soloTabla: true },
      { nombre: 'direccion', label: 'Dirección', tipo: 'text' },
      { nombre: 'pais', label: 'País', tipo: 'text' },
      { nombre: 'usuario_id_fk', label: 'ID Usuario Representante FK', tipo: 'text' },
    ],
  },

  usuario_autenticado: {
    titulo: 'Usuarios y Socios',
    pk: 'usuario_id',
    soloAdmin: true,
    campos: [
      { nombre: 'usuario_id', label: 'ID Usuario (UUID)', tipo: 'text', soloLecturaEdicion: true },
      { nombre: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { nombre: 'apellido', label: 'Apellido', tipo: 'text', requerido: true },
      { nombre: 'correo', label: 'Correo Electrónico', tipo: 'email', requerido: true },
      { nombre: 'telefono', label: 'Teléfono', tipo: 'text' },
      { nombre: 'rol_id_fk', label: 'Rol ID (3:Prop, 4:Agente, 5:Cerr, 6:Arrend, 8:Admin, 9:Financ, 10:Anunc, 12:Colab, 13:Prestador)', tipo: 'number', requerido: true },
      { nombre: 'estado_cuenta', label: 'Estado Cuenta', tipo: 'select', lovTabla: 'lov_estado_cuenta', lovColumna: 'estado_cuenta' },
      { nombre: 'ubicacion_id', label: 'ID Distrito (Ubicación)', tipo: 'number' },
      { nombre: 'direccion', label: 'Dirección', tipo: 'text' },
      { nombre: 'referencia', label: 'Referencia', tipo: 'text' },
    ],
  },



  visita: {
    titulo: 'Solicitudes de Tours / Visitas',
    pk: 'visita_id',
    campos: [
      { nombre: 'propiedad_id_fk', label: 'ID Propiedad FK', tipo: 'text', requerido: true },
      { nombre: 'nombre_visita', label: 'Nombre Interesado', tipo: 'text', requerido: true },
      { nombre: 'telefono', label: 'Teléfono', tipo: 'text' },
      { nombre: 'fecha_visita', label: 'Fecha/Hora Visita', tipo: 'datetime-local' },
      { nombre: 'estado_visita', label: 'Estado Visita', tipo: 'select', opciones: ['pendiente', 'confirmada', 'cancelada', 'completada'] },

      { nombre: 'estado_lead', label: 'Estado Lead', tipo: 'select', lovTabla: 'lov_estado_lead', lovColumna: 'estado_lead' },

    ],
  },
  simulacion_hipotecaria: {
    titulo: 'Simulaciones Hipotecarias',
    pk: 'simulacion_id',
    campos: [
      { nombre: 'propiedad_id_fk', label: 'ID Propiedad FK', tipo: 'text', requerido: true },
      { nombre: 'precio_propiedad', label: 'Precio Propiedad ($)', tipo: 'number' },
      { nombre: 'monto_prestamo', label: 'Monto Préstamo ($)', tipo: 'number' },
      { nombre: 'pago_mensual_estimado', label: 'Cuota Estimada ($)', tipo: 'number' },
      { nombre: 'plazo_meses', label: 'Plazo Meses', tipo: 'number' },
      { nombre: 'tasa_tea', label: 'Tasa TEA', tipo: 'number' },
    ],
  },
  tasacion_distrital_grafico: {
    titulo: 'Evolución m² y Proyección',
    soloAdmin: true,
    esVistaPersonalizada: true,
    campos: [],
  },
  crm_seguimiento: {
    titulo: 'Seguimiento y Agenda CRM',
    soloAdmin: true,
    esVistaPersonalizada: true,
    campos: [],
  },
  seguimiento_ejecucion_ingresos: {
    titulo: 'Control de Ejecución e Ingresos',
    rolesPermitidos: new Array(8, 9, 13),
    esVistaPersonalizada: true,
    campos: [],
  },


  productividad_colaboradores: {
    titulo: 'Productividad y KPIs',
    rolesPermitidos: new Array(8, 12),
    esVistaPersonalizada: true,
    campos: [],
  },
  gestion_alquileres_contratos: {
    titulo: 'Contratos, Arrendatarios y Cobranzas',
    rolesPermitidos: new Array(8, 6),
    esVistaPersonalizada: true,
    enPreparacion: true,
    descripcionPreparacion: 'Módulo independiente de Property Management (Rol 6: Arrend y Admin) para administración recurrente: contratos de arrendamiento, cronogramas mensuales de renta, garantías, alertas de renovación y liquidación a propietarios.',
    campos: [],
  },
  panel_ejecutivo_productividad: {
    titulo: 'Panel Ejecutivo (Productividad y Cuotas)',
    soloAdmin: true,
    esVistaPersonalizada: true,
    campos: [],
  },
  asignacion_servicio_ejecucion: {
    titulo: 'Servicios Asignados',
    pk: 'id',
    rolesPermitidos: new Array(8, 13),
    campos: [
      { nombre: 'oportunidad_id', label: 'ID Oportunidad CRM', tipo: 'text', requerido: true },
      { nombre: 'prestador_usuario_id', label: 'ID Prestador Asignado', tipo: 'text', requerido: true },
      { nombre: 'tipo_servicio', label: 'Tipo de Servicio', tipo: 'select', lovTabla: 'lov_tipo_servicio', lovColumna: 'nombre' },
      { nombre: 'valor_venta_propiedad', label: 'Valor Venta Propiedad (Solo Corretaje)', tipo: 'number' },
      { nombre: 'monto_servicio', label: 'Monto Servicio / Comisión', tipo: 'number' },
      { nombre: 'moneda', label: 'Moneda', tipo: 'select', lovTabla: 'lov_moneda', lovColumna: 'moneda' },
      { nombre: 'fecha_asignacion', label: 'Fecha Asignación', tipo: 'datetime-local' },
      { nombre: 'fecha_compromiso_entrega', label: 'Fecha Compromiso', tipo: 'datetime-local' },
      { nombre: 'fecha_entrega_real', label: 'Fecha Entrega Real', tipo: 'datetime-local' },
      { nombre: 'estado_ejecucion', label: 'Estado Ejecución', tipo: 'select', lovTabla: 'lov_estado_ejecucion', lovColumna: 'estado', lovOrden: 'orden' },
      { nombre: 'entregable_url', label: 'URL Entregable / Informe', tipo: 'text' },
      { nombre: 'observaciones_ejecucion', label: 'Observaciones Ejecución', tipo: 'text' },
      { nombre: 'feedback_cliente', label: 'Feedback Cliente (CSAT)', tipo: 'select', lovTabla: 'lov_calificacion_servicio_feedback', lovColumna: 'calificacion', lovOrden: 'orden' },
      { nombre: 'comentario_feedback', label: 'Comentario Feedback Cliente', tipo: 'text' },
    ],
  },

  asignacion_prestamista_hipoteca: {
    titulo: 'Derivaciones Hipotecarias (Bancos / Cajas)',
    pk: 'id',
    rolesPermitidos: new Array(8, 9),

    campos: [
      { nombre: 'oportunidad_id', label: 'ID Oportunidad CRM', tipo: 'text', requerido: true },
      { nombre: 'prestamista_id', label: 'ID Socio Prestamista', tipo: 'text', requerido: true },
      { nombre: 'fecha_asignacion', label: 'Fecha Derivación', tipo: 'datetime-local' },
      { nombre: 'estado_derivacion', label: 'Estado Derivación', tipo: 'select', lovTabla: 'lov_estado_ejecucion', lovColumna: 'estado', lovOrden: 'orden' },
      { nombre: 'monto_credito_aprobado_usd', label: 'Monto Crédito Aprobado (USD)', tipo: 'number' },
      { nombre: 'porcentaje_comision_aplicado', label: '% Comisión Aplicado', tipo: 'number' },
      { nombre: 'monto_comision_usd', label: 'Comisión Calculada (USD)', tipo: 'number' },
      { nombre: 'comision_cobrada', label: 'Comisión Cobrada (true/false)', tipo: 'text' },
      { nombre: 'resultado_detalle', label: 'Resultado / Detalle Banco', tipo: 'text' },
      { nombre: 'feedback_cliente', label: 'Feedback Cliente (CSAT)', tipo: 'select', lovTabla: 'lov_calificacion_servicio_feedback', lovColumna: 'calificacion', lovOrden: 'orden' },

      { nombre: 'comentario_feedback', label: 'Comentario Feedback Cliente', tipo: 'text' },
    ],
  },



  lov_servicios_profesionales: {
    titulo: 'Tarifario Servicios Inmobiliarios',
    pk: 'nombre',
    soloAdmin: true,
    campos: [
      { nombre: 'nombre', label: 'Nombre del Servicio', tipo: 'text', requerido: true },
      { nombre: 'monto_servicio', label: 'Monto Tarifa Fija (0 si es %)', tipo: 'number', requerido: true },
      { nombre: 'porcentaje_comision', label: '% Comisión Venta (Decimal: 0.03 = 3%)', tipo: 'number' },
      { nombre: 'moneda', label: 'Moneda (LOV)', tipo: 'select', lovTabla: 'lov_moneda', lovColumna: 'moneda', requerido: true },
      { nombre: 'vigente', label: 'Vigente (Si/No)', tipo: 'select', lovTabla: 'lov_si_no', lovColumna: 'si_no', requerido: true },
      { nombre: 'fecha_creacion', label: 'Fecha Creación', tipo: 'datetime-local', soloTabla: true },
      { nombre: 'registrado_por', label: 'Registrado Por (UUID)', tipo: 'text', soloTabla: true },
    ],
  },

  lov_servicios_terceros: {
    titulo: 'Tarifario Servicios Terceros (Hipotecas)',
    pk: 'nombre',
    soloAdmin: true,
    campos: [
      { nombre: 'nombre', label: 'Servicio Tercero', tipo: 'text', requerido: true },
      { nombre: 'porcentaje_comision', label: '% Comisión (Decimal: 0.05 = 5%)', tipo: 'number', requerido: true },
      { nombre: 'monto_fijo', label: 'Monto Fijo Opcional', tipo: 'number' },
      { nombre: 'moneda', label: 'Moneda (LOV)', tipo: 'select', lovTabla: 'lov_moneda', lovColumna: 'moneda', requerido: true },
      { nombre: 'vigente', label: 'Vigente (Si/No)', tipo: 'select', lovTabla: 'lov_si_no', lovColumna: 'si_no', requerido: true },
      { nombre: 'fecha_creacion', label: 'Fecha Creación', tipo: 'datetime-local', soloTabla: true },
      { nombre: 'registrado_por', label: 'Registrado Por (UUID)', tipo: 'text', soloTabla: true },
    ],
  },
  configuracion_sistema: {
    titulo: 'Parámetros Sistema (TC / UIT)',
    pk: 'clave',
    soloAdmin: true,
    campos: [
      { nombre: 'clave', label: 'Clave Parámetro', tipo: 'text', requerido: true },
      { nombre: 'valor', label: 'Valor Numérico', tipo: 'number', requerido: true },
      { nombre: 'unidad', label: 'Unidad', tipo: 'text' },
      { nombre: 'descripcion', label: 'Descripción', tipo: 'text' },
    ],
  },

  articulos_guia: {
    titulo: 'Artículos Guía',
    pk: 'id',
    soloAdmin: true,
    campos: [
      { nombre: 'titulo', label: 'Título del Artículo', tipo: 'text', requerido: true },
      { nombre: 'slug', label: 'Slug URL (ej: guia-compra-surco)', tipo: 'text', requerido: true },
      { nombre: 'categoria', label: 'Categoría (LOV)', tipo: 'select', requerido: true },
      { nombre: 'resumen', label: 'Resumen Corto', tipo: 'text' },
      { nombre: 'contenido_html', label: 'Contenido HTML', tipo: 'textarea', requerido: true },
      { nombre: 'imagen_portada_url', label: 'URL Imagen Portada', tipo: 'text' },
      { nombre: 'tiempo_lectura_min', label: 'Minutos Lectura', tipo: 'number' },
      { nombre: 'publicado', label: 'Publicado (LOV)', tipo: 'select' },
    ],
  },

};



