import Link from 'next/link';
import FormularioValorizacion from '@/components/servicios/FormularioValorizacion';

export const metadata = {
  title: 'Valorización Gratuita de Propiedades en Lima | Inmobiliaria Orlando Peña',
  description:
    'Descubre el valor real de mercado de tu casa o departamento gratis y recíbelo en tu correo electrónico.',
};

export default function ValorizacionLandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#002e50] px-4 py-4 text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link href="/" className="text-sm font-extrabold tracking-tight hover:underline">
            ← Ir al Portal Inmobiliario
          </Link>
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
            Servicio 100% Gratuito
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-8 text-center">
          <span className="inline-block rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wide text-emerald-800">
            Tasación Estimada Online
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#002e50] sm:text-4xl">
            ¿Cuánto vale realmente tu casa o departamento hoy?
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">
            Completa los datos básicos de tu inmueble y recibe gratis en tu correo electrónico un
            informe estimado basado en estadísticas reales de precios por m² en tu distrito.
          </p>
        </div>

        <FormularioValorizacion />
      </main>
    </div>
  );
}
