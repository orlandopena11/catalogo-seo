import 'leaflet/dist/leaflet.css';
import './globals.css';

export const metadata = {
  title: "Inmobiliaria Orlando Peña | Propiedades en Venta y Alquiler en Lima",
  description: "Catálogo inmobiliario con mapas interactivos, tasación Zestimate y simulador hipotecario en Lima, Perú.",
  verification: {
    google: "pIb8ldELuhzk4HHtnu5Wm4FLXl3h594H2u2wGrOx5tQ",
  },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
};


export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
