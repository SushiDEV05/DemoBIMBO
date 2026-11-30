'use server';

import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function obtenerTurnoActual(): string {
  const ahora = new Date(
    new Date().toLocaleString("en-US", { timeZone: "America/Lima" })
  );
  const hora = ahora.getHours();
  if (hora >= 6 && hora < 14) return "MAÑANA";
  if (hora >= 14 && hora < 22) return "TARDE";
  return "NOCHE";
}

export async function registrarMerma(
  productId: string,
  peso: number,
  motivoId: string,
  lineaId: string,
  userId: string
) {
  // 1. Intentar primero el RPC por si existe con otro orden de parámetros
  const { data: rpcData, error: rpcError } = await supabase.rpc("fn_registrar_merma", {
    p_producto_id: productId,
    p_peso: peso,
    p_motivo_id: motivoId,
    p_linea_id: lineaId,
    p_usuario_id: userId,
  });

  if (!rpcError) {
    revalidatePath("/registro/merma");
    revalidatePath("/historial");
    revalidatePath("/reportes");
    return { success: true, data: rpcData };
  }

  // 2. Inserción directa en registros_merma
  const payloadBase: Record<string, any> = {
    linea_id: lineaId,
    producto_id: productId,
    motivo_id: motivoId,
    peso_kg: peso,
    usuario_id: userId,
    turno: obtenerTurnoActual(),
  };

  let { data, error } = await supabase
    .from("registros_merma")
    .insert(payloadBase)
    .select()
    .single();

  // Si la columna se llama 'peso' en vez de 'peso_kg' o no existe 'turno'/'usuario_id', reintentar ajustando columnas
  if (error) {
    const msg = error.message || "";
    const fallbackPayload: Record<string, any> = {
      linea_id: lineaId,
      producto_id: productId,
      motivo_id: motivoId,
    };

    if (msg.includes("peso_kg")) {
      fallbackPayload.peso = peso;
    } else {
      fallbackPayload.peso_kg = peso;
    }

    if (!msg.includes("usuario_id")) {
      fallbackPayload.usuario_id = userId;
    }

    const retry = await supabase
      .from("registros_merma")
      .insert(fallbackPayload)
      .select()
      .single();

    data = retry.data;
    error = retry.error;
  }

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/registro/merma");
  revalidatePath("/historial");
  revalidatePath("/reportes");
  return { success: true, data };
}