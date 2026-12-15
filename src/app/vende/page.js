import { supabase } from '@/lib/supabase';
import HeaderPrincipal from '@/components/HeaderPrincipal';
import VendeCliente from '@/components/VendeCliente';

export const metadata = {
  title: 'Vende tu Propiedad | Inmobiliaria Orlando Peña',
  description:
    'Vende tu casa o departamento con un agente asociado en tu distrito o directamente como propietario.',
};

export default async function VendePage() {
  const [{ data: agentes }, { data: rolRow }, { data: estadoRow }] = await Promise.all([
    supabase
      .from('agente_inmobiliario')
      .select('agente_id, nombre, apellido, especialidad, zona_servicio, licencia, perfil_publico, foto, descripcion, prioridad')
      .order('prioridad', { ascending: true, nullsFirst: false }),

    supabase
      .from('rol')
      .select('rol_id')
      .ilike('nombres_rol', 'propietario')
      .limit(1),
    supabase
      .from('lov_estado_lead')
      .select('estado_lead')
      .limit(1),
  ]);

  const listaAgentes = agentes || [];
  const zonasUnicas = [
    ...new Set(
      listaAgentes
        .flatMap((a) => String(a.zona_servicio || '').split(','))
        .map((z) => z.trim())
        .filter(Boolean)
    ),
  ].sort();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderPrincipal />
      <main className="flex-1">
        <VendeCliente
          agentesIniciales={listaAgentes}
          zonasDisponibles={zonasUnicas}
          rolPropietarioId={rolRow?.[0]?.rol_id ?? null}
          estadoLeadInicial={estadoRow?.[0]?.estado_lead ?? null}
        />
      </main>
    </div>
  );
}
