import Link from 'next/link';

export const metadata = {
  title: 'Servicios y Herramientas Inmobiliarias | Inmobiliaria Orlando Peña',
  description:
    'Accede a nuestra valorización gratuita online, calculadora de impuestos inmobiliarios y asesoría personalizada.',
};

export default function ServiciosHubPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#002e50] px-4 py-4 text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link href="/" className="text-sm font-extrabold tracking-tight hover:underline">
            ← Volver al Portal Inmobiliario
          </Link>
          <span className="text-xs font-semibold text-amber-300">Servicios Inmobiliarios</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12">
        <div className="mb-10 text-center">
          <h1 className="text-2xl font-extrabold text-[#002e50] sm:text-4xl">
            Herramientas y Asesoría para tu Propiedad
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">
            Elige el servicio que necesitas hoy para tomar decisiones inmobiliarias con datos reales.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                100% Gratis
              </span>
              <h2 className="mt-3 text-lg font-extrabold text-[#002e50]">Valorización Online</h2>
              <p className="mt-2 text-sm text-slate-600">
                Conoce el valor comercial estimado de tu casa o departamento según su distrito,
                área y características, enviado directo a tu correo.
              </p>
            </div>
            <Link
              href="/valorizacion"
              className="mt-6 block rounded-xl bg-[#006aff] py-3 text-center text-xs font-extrabold text-white hover:bg-blue-700"
            >
              Valorizar mi Propiedad →
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                100% Gratis
              </span>
              <h2 className="mt-3 text-lg font-extrabold text-[#002e50]">Calculadora de Impuestos</h2>
              <p className="mt-2 text-sm text-slate-600">
                Calcula el Impuesto de Alcabala (comprador) y el Impuesto a la Renta de 2da
                Categoría (vendedor) con la UIT vigente.
              </p>
            </div>
            <Link
              href="/impuestos"
              className="mt-6 block rounded-xl bg-[#006aff] py-3 text-center text-xs font-extrabold text-white hover:bg-blue-700"
            >
              Calcular Impuestos →
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                Atención 1 a 1
              </span>
              <h2 className="mt-3 text-lg font-extrabold text-[#002e50]">Agenda tu Cita</h2>
              <p className="mt-2 text-sm text-slate-600">
                Obtén el justiprecio de tu inmueble, asesoría en marketing o revisión documental
                con nuestro equipo especialista.
              </p>
            </div>
            <Link
              href="/agendar-cita"
              className="mt-6 block rounded-xl bg-[#002e50] py-3 text-center text-xs font-extrabold text-white hover:bg-slate-800"
            >
              Reservar Cita →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
