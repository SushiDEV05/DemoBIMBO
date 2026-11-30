'use server';

import { createClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function crearIncidenciaReporte(payload: {
    lineaId: string;
    etapaId?: string;
    tipo: string;
    severidad: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
    mensaje: string;
    userId: string;
}) {
    const { error } = await supabase.from('alertas').insert({
        linea_id: payload.lineaId || null,
        etapa_id: payload.etapaId || null,
        tipo: payload.tipo,
        severidad: payload.severidad,
        mensaje: payload.mensaje,
        estado: 'PENDIENTE',
        creado_por: payload.userId,
    });

    if (error) {
        return { success: false, error: error.message };
    }

    revalidatePath('/reportes');
    revalidatePath('/alertas');
    return { success: true };
}