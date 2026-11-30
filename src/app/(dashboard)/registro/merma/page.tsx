import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import MermaFormClient from './MermaFormClient';
export const dynamic = 'force-dynamic';

export default async function RegistroMermaPage() {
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
        { data: productos },
        { data: motivos },
        { data: recientes },
    ] = await Promise.all([
        supabaseAdmin.from('profiles').select('*').eq('id', user.id).single(),
        supabaseAdmin.from('lineas').select('id, nombre').order('nombre'),
        supabaseAdmin.from('productos').select('id, nombre, codigo').order('nombre'),
        supabaseAdmin
            .from('motivos_merma')
            .select('id, codigo, nombre, activo')
            .eq('activo', true)
            .order('codigo'),
        supabaseAdmin
            .from('registros_merma')
            .select('*, productos(nombre), motivos_merma(codigo, nombre), lineas(nombre)')
            .order('created_at', { ascending: false })
            .limit(5),
    ]);

    return (
        <div className="space-y-6 pb-24 md:pb-8">
            <MermaFormClient
                userId={user.id}
                userLineaId={profile?.linea_id || ''}
                userRole={profile?.rol || ''}
                lineas={(lineas || []) as any[]}
                productos={(productos || []) as any[]}
                motivos={(motivos || []) as any[]}
                recientes={(recientes || []) as any[]}
            />
        </div>
    );
}