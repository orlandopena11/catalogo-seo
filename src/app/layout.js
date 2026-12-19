import 'leaflet/dist/leaflet.css';
import './globals.css';
import { Analytics } from '@vercel/analytics/next';


const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://' + 'catalogo-seo' + '.' + 'vercel.app';


export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Inmobiliaria Orlando Peña | Compra, Venta y Alquiler de Propiedades en Lima',
    template: '%s | Inmobiliaria Orlando Peña Lima',
  },
  description:
    'Portal inmobiliario en Lima, Perú. Encuentra departamentos y casas en venta y alquiler, calcula el valor real de tu inmueble (Justiprecio), simula tu crédito hipotecario y lee guías legales y tributarias para propietarios.',
    keywords: [
      'venta de departamentos en Lima Top',
      'departamentos en venta Miraflores San Isidro Surco La Molina San Borja Barranco',
      'inmuebles en Lima Moderna Jesús María Lince Magdalena Pueblo Libre San Miguel',
      'casas y departamentos en venta Lima Perú',
      'alquiler de departamentos en Lima',
      'tasación y valorización de inmuebles Lima',
      'simulador crédito hipotecario Perú SBS BCRP',
      'calculadora impuesto a la renta venta inmueble SUNAT alcabala',
      'inmobiliaria en Lima Perú',
    ],
  
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'es_PE',
    url: SITE_URL,
    siteName: 'Inmobiliaria Orlando Peña',
    title: 'Inmobiliaria Orlando Peña | Propiedades en Venta y Alquiler en Lima',
    description:
      'Compra, vende o alquila en Lima con mapa interactivo, estimación de precio real y asesoría legal y tributaria para propietarios.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
    },
  },
  verification: {
    google: 'pIb8ldELuhzk4HHtnu5Wm4FLXl3h594H2u2wGrOx5tQ',
  },
  icons: {
    icon: '/favicon.png',
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
};


export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="bg-slate-50 text-slate-900 antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}

