import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import ReportesClient from './ReportesClient';

export const dynamic = 'force-dynamic';

export default async function ReportesPage() {
    const supabase = createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    const supabaseAdmin = createAdminClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const [
        { data: profile },
        { data: lineas },
        { data: etapas },
        { data: productos },
        { data: motivos },
        { data: alertas },
        { data: mermasRaw, error: mermasError },
        { data: lotes },
    ] = await Promise.all([
        supabaseAdmin.from('profiles').select('*').eq('id', user.id).single(),
        supabaseAdmin.from('lineas').select('id, nombre').order('nombre'),
        supabaseAdmin.from('etapas_linea').select('id, nombre, linea_id').order('nombre'),
        supabaseAdmin.from('productos').select('id, nombre, codigo'),
        supabaseAdmin.from('motivos_merma').select('id, codigo, nombre'),
        supabaseAdmin
            .from('alertas')
            .select('*, lineas(nombre)')
            .order('created_at', { ascending: false })
            .limit(100),
        supabaseAdmin.from('registros_merma').select('*').limit(100),
        supabaseAdmin
            .from('lotes')
            .select('id, codigo_lote, estado, created_at, productos(nombre), ordenes_produccion(codigo_orden)')
            .order('created_at', { ascending: false })
            .limit(100),
    ]);

    if (mermasError) {
        console.error('Error leyendo registros_merma:', mermasError.message);
    }

    const mermas = (mermasRaw || []).reverse().map((m: any) => ({
        ...m,
        created_at: m.created_at || m.fecha_hora || m.fecha || new Date().toISOString(),
        productos: (productos || []).find((p: any) => p.id === m.producto_id),
        motivos_merma: (motivos || []).find((mot: any) => mot.id === m.motivo_id),
        lineas: (lineas || []).find((l: any) => l.id === m.linea_id),
    }));

    return (
        <div className="space-y-6 pb-24 md:pb-8">
            <ReportesClient
                userId={user.id}
                userLineaId={profile?.linea_id || ''}
                lineas={(lineas || []) as any[]}
                etapas={(etapas || []) as any[]}
                alertas={(alertas || []) as any[]}
                mermas={mermas}
                lotes={(lotes || []) as any[]}
            />
        </div>
    );
}