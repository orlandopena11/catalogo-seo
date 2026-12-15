import { supabase } from '@/lib/supabase';
import HeaderPrincipal from '@/components/HeaderPrincipal';
import AgentesCliente from '@/components/AgentesCliente';

export const metadata = {
  title: 'Agentes Inmobiliarios | Inmobiliaria Orlando Peña',
  description:
    'Encuentra y conecta con agentes inmobiliarios asociados por distrito o nombre en Lima.',
};

export default async function AgentesPage({ searchParams }) {
  const params = await searchParams;
  const zonaInicial = typeof params?.zona === 'string' ? params.zona : '';

  const [{ data: agentes }, { data: estadoRow }] = await Promise.all([
    supabase
      .from('agente_inmobiliario')
      .select('agente_id, nombre, apellido, especialidad, zona_servicio, licencia, perfil_publico, foto, descripcion, prioridad')
      .order('prioridad', { ascending: true, nullsFirst: false }),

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
        <AgentesCliente
          agentesIniciales={listaAgentes}
          zonasDisponibles={zonasUnicas}
          zonaInicial={zonaInicial}
          estadoLeadInicial={estadoRow?.[0]?.estado_lead ?? null}
        />
      </main>
    </div>
  );
}
