import Link from 'next/link';
import FormularioAgendaCita from '@/components/servicios/FormularioAgendaCita';

export const metadata = {
  title: 'Agenda tu Cita de Asesoría Inmobiliaria | Inmobiliaria Orlando Peña',
  description:
    'Reserva una sesión personalizada para obtener el justiprecio de tu propiedad, marketing inmobiliario o saneamiento legal.',
};

export default function AgendarCitaLandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#002e50] px-4 py-4 text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link href="/" className="text-sm font-extrabold tracking-tight hover:underline">
            ← Ir al Portal Inmobiliario
          </Link>
          <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
            Atención Especializada
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-8 text-center">
          <span className="inline-block rounded-full bg-amber-100 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wide text-amber-800">
            Asesoría Estratégica 1 a 1
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#002e50] sm:text-4xl">
            Obtén el justiprecio y vende tu propiedad con respaldo profesional
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">
            Reserva tu cita con nuestro equipo para analizar tu inmueble, revisar tu documentación y
            trazar la mejor estrategia comercial.
          </p>
        </div>

        <FormularioAgendaCita />
      </main>
    </div>
  );
}
