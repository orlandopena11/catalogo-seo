import Link from 'next/link';
import FormularioImpuestos from '@/components/servicios/FormularioImpuestos';

export const metadata = {
  title: 'Calculadora Gratuita de Alcabala e Impuesto a la Renta | Inmobiliaria Orlando Peña',
  description:
    'Calcula gratis cuánto pagarás de Impuesto de Alcabala o Impuesto a la Renta de 2da Categoría al comprar o vender tu inmueble en Perú.',
};

export default function ImpuestosLandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#002e50] px-4 py-4 text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Link href="/" className="text-sm font-extrabold tracking-tight hover:underline">
            ← Ir al Portal Inmobiliario
          </Link>
          <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-200">
            Cálculo Tributario Gratuito
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-8 text-center">
          <span className="inline-block rounded-full bg-blue-100 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wide text-blue-800">
            Compra y Venta Segura en Perú
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#002e50] sm:text-4xl">
            Calcula gratis los impuestos antes de comprar o vender tu propiedad
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">
            Evita sorpresas en notaría. Recibe en tu correo electrónico el cálculo detallado del
            Impuesto de Alcabala (comprador) e Impuesto a la Renta de 2da Categoría (vendedor) según
            la UIT vigente.
          </p>
        </div>

        <FormularioImpuestos />
      </main>
    </div>
  );
}
