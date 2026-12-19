import Link from 'next/link';

const HERRAMIENTAS_PROPIETARIOS = [
  {
    href: '/valorizacion',
    titulo: 'Valorización / Justiprecio',
    descripcion: 'Calcula el valor comercial real de tu inmueble en Lima al instante.',
    etiqueta: 'Gratis',
  },
  {
    href: '/impuestos',
    titulo: 'Calculadora de Impuestos',
    descripcion: 'Simula el Impuesto a la Renta (SUNAT) y Alcabala antes de vender o comprar.',
    etiqueta: 'SUNAT / SAT',
  },
  {
    href: '/hipoteca',
    titulo: 'Simulador Hipotecario',
    descripcion: 'Compara cuotas mensuales y tasas referenciales SBS/BCRP en Perú.',
    etiqueta: 'Crédito',
  },
];

const PROGRAMAS_TRABAJO = [
  {
    href: '/socios',
    titulo: 'Agentes MVCS y Constructoras',
    descripcion: 'Publica tu cartera en Lima pagando 50% menos y sin fuga de clientes.',
  },
  {
    href: '/colaboradores',
    titulo: 'Colaboradores de Campo',
    descripcion: 'Gana ingresos extra semanales captando propiedades en tu distrito.',
  },
];

const ZONAS_LIMA = [
  {
    nombre: 'Lima Top',
    distritos: 'Miraflores · San Isidro · Santiago de Surco · La Molina · San Borja · Barranco',
  },
  {
    nombre: 'Lima Moderna',
    distritos: 'Jesús María · Lince · Magdalena del Mar · Pueblo Libre · San Miguel · Surquillo',
  },
  {
    nombre: 'Lima Metropolitana',
    distritos: 'Chorrillos · San Juan de Lurigancho · Los Olivos · La Victoria · Ate · Callao',
  },
];

export default function BloqueConversionSeo({ categoria = '' }) {
  const catNormalizada = String(categoria || '').toLowerCase();
  const esCompraOHipoteca =
    catNormalizada.includes('compr') ||
    catNormalizada.includes('hipotec') ||
    catNormalizada.includes('financ') ||
    catNormalizada.includes('invers');

  const herramientasOrdenadas = esCompraOHipoteca
    ? [HERRAMIENTAS_PROPIETARIOS[2], HERRAMIENTAS_PROPIETARIOS[1], HERRAMIENTAS_PROPIETARIOS[0]]
    : HERRAMIENTAS_PROPIETARIOS;

  return (
    <aside aria-label="Herramientas inmobiliarias y cobertura en Lima" className="mt-12 space-y-6">
      <div className="bg-[#002e50] text-white rounded-2xl p-6 sm:p-8 shadow-md">
        <span className="inline-block bg-[#ffb91d] text-[#002e50] text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded">
          HERRAMIENTAS GRATUITAS EN LIMA, PERÚ
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold mt-2">
          Toma mejores decisiones con nuestras calculadoras inmobiliarias
        </h2>
        <p className="text-sm text-slate-200 mt-1.5 leading-relaxed">
          Evalúa el precio de mercado, proyecta tus impuestos y simula tu financiamiento antes de cerrar una operación.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-5">
          {herramientasOrdenadas.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl p-4 flex flex-col justify-between transition group"
            >
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#ffb91d]">
                  {item.etiqueta}
                </span>
                <h3 className="font-extrabold text-base text-white mt-0.5 group-hover:text-[#ffb91d] transition">
                  {item.titulo} →
                </h3>
                <p className="text-xs text-slate-200 mt-1.5 leading-relaxed">
                  {item.descripcion}
                </p>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 pt-5 border-t border-white/15">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#ffb91d] mb-3">
            ¿Quieres trabajar o publicar con nosotros en Lima?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {PROGRAMAS_TRABAJO.map((prog) => (
              <Link
                key={prog.href}
                href={prog.href}
                className="bg-white text-slate-900 hover:bg-amber-50 rounded-xl p-4 transition flex flex-col justify-between"
              >
                <strong className="text-sm font-extrabold text-[#002e50]">
                  {prog.titulo} →
                </strong>
                <span className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {prog.descripcion}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-extrabold text-[#002e50] uppercase tracking-wide">
            Cobertura Especializada en Lima Top, Lima Moderna y Lima Metropolitana
          </h3>
          <Link href="/buscar" className="text-xs font-bold text-[#006aff] hover:underline">
            Ver propiedades en el mapa →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {ZONAS_LIMA.map((zona) => (
            <div key={zona.nombre} className="bg-white border border-slate-200 rounded-xl p-3.5">
              <strong className="text-[#002e50] block mb-1">{zona.nombre}</strong>
              <p className="text-slate-600 leading-relaxed">{zona.distritos}</p>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
