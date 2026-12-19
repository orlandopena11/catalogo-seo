'use client';

import { useRef, useState } from 'react';

export default function SelectorFechaHora({
    tipo = 'datetime-local',
    value,
    onChange,
    required = false,
    className = '',
  }) {
    const inputRef = useRef(null);
    const [abierto, setAbierto] = useState(false);
  
    const confirmarYCerrar = () => {
      setAbierto(false);
      if (inputRef.current) {
        inputRef.current.blur();
      }
    };
  
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          <input
            ref={inputRef}
            type={tipo}
            required={required}
  
          value={value || ''}
          onFocus={() => setAbierto(true)}
          onClick={() => setAbierto(true)}
          onBlur={() => setTimeout(() => setAbierto(false), 150)}
          onChange={(e) => onChange(e.target.value)}
          className={
            className ||
            'h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-800'
          }
        />
        {(abierto || value) && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              confirmarYCerrar();
            }}
            title="Confirmar fecha y hora seleccionada"
            className="h-10 shrink-0 rounded-lg bg-emerald-600 px-3 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 cursor-pointer"
          >
            ✓ Aceptar
          </button>
        )}
      </div>
    </div>
  );
}
