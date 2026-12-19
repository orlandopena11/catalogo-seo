export default function LogoFormulario({ subtitulo = 'Inmobiliaria Orlando Peña' }) {
    return (
      <div className="flex flex-col items-center justify-center text-center mb-5">
        <img
          src="/logo.jpg"
          alt="Inmobiliaria Orlando Peña"
          className="h-14 w-14 object-contain rounded-xl shadow-xs border border-slate-100 bg-white p-1"
        />
        <span className="mt-2 text-xs font-extrabold uppercase tracking-wider text-[#002e50]">
          {subtitulo}
        </span>
      </div>
    );
  }
  