'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Scale, AlertTriangle, CheckCircle2, ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { registrarMerma } from '@/lib/actions/merma.actions';

interface MermaFormClientProps {
    userId: string;
    userLineaId: string;
    userRole: string;
    lineas: { id: string; nombre: string }[];
    productos: { id: string; nombre: string; codigo?: string }[];
    motivos: { id: string; codigo?: string; nombre: string }[];
    recientes: any[];
}

export default function MermaFormClient({
    userId,
    userLineaId,
    lineas,
    productos,
    motivos,
    recientes,
}: MermaFormClientProps) {
    const router = useRouter();
    const [lineaId, setLineaId] = useState(userLineaId || (lineas[0]?.id ?? ''));
    const [productoId, setProductoId] = useState(productos[0]?.id ?? '');
    const [motivoId, setMotivoId] = useState(motivos[0]?.id ?? '');
    const [peso, setPeso] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus(null);

        const pesoNum = parseFloat(peso);
        if (!lineaId || !productoId || !motivoId) {
            setStatus({ type: 'error', msg: 'Selecciona línea, producto y motivo de merma.' });
            return;
        }
        if (isNaN(pesoNum) || pesoNum <= 0) {
            setStatus({ type: 'error', msg: 'Ingresa un peso válido mayor a 0 kg.' });
            return;
        }

        setLoading(true);
        try {
            const res = await registrarMerma(productoId, pesoNum, motivoId, lineaId, userId);
            if (!res.success) {
                setStatus({ type: 'error', msg: res.error || 'No se pudo registrar la merma.' });
            } else {
                setStatus({ type: 'success', msg: `Merma de ${pesoNum.toFixed(2)} kg registrada correctamente.` });
                setPeso('');
                router.refresh();
            }
        } catch (err: any) {
            setStatus({ type: 'error', msg: err.message || 'Error inesperado al guardar.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-red-50 text-red-600 border border-red-100">
                        <Trash2 className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">Registro de Merma</h1>
                        <p className="text-sm text-slate-500">Control de desperdicio de masa y producto en línea</p>
                    </div>
                </div>
                <Link
                    href="/registro"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Volver
                </Link>
            </div>

            <form
                onSubmit={handleSubmit}
                className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-5"
            >
                {status && (
                    <div
                        className={`p-4 rounded-lg flex items-center gap-3 text-sm font-medium ${status.type === 'success'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-red-50 text-red-800 border border-red-200'
                            }`}
                    >
                        {status.type === 'success' ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        ) : (
                            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                        )}
                        <span>{status.msg}</span>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                            Línea de Producción
                        </label>
                        <select
                            value={lineaId}
                            onChange={(e) => setLineaId(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
                            required
                        >
                            <option value="">Seleccionar línea...</option>
                            {lineas.map((l) => (
                                <option key={l.id} value={l.id}>
                                    {l.nombre}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                            Producto / SKU
                        </label>
                        <select
                            value={productoId}
                            onChange={(e) => setProductoId(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
                            required
                        >
                            <option value="">Seleccionar producto...</option>
                            {productos.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.codigo ? `[${p.codigo}] ` : ''}
                                    {p.nombre}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                            Motivo de Merma
                        </label>
                        <select
                            value={motivoId}
                            onChange={(e) => setMotivoId(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
                            required
                        >
                            <option value="">Seleccionar motivo...</option>
                            {motivos.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.codigo ? `[${m.codigo}] ` : ''}
                                    {m.nombre}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                            Peso de Merma (kg)
                        </label>
                        <div className="relative">
                            <Scale className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                            <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                placeholder="Ej. 4.50"
                                value={peso}
                                onChange={(e) => setPeso(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-12 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
                                required
                            />
                            <span className="absolute right-3.5 top-2.5 text-sm font-semibold text-slate-400">
                                kg
                            </span>
                        </div>
                    </div>
                </div>

                <div className="pt-2 flex justify-end">
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full md:w-auto px-6 py-3 rounded-lg bg-[#004B8D] hover:bg-[#00386B] text-white font-semibold shadow-sm transition disabled:opacity-50"
                    >
                        {loading ? 'Registrando...' : 'Guardar Registro de Merma'}
                    </button>
                </div>
            </form>

            {recientes.length > 0 && (
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-3">
                        Últimas mermas registradas
                    </h2>
                    <div className="divide-y divide-slate-100">
                        {recientes.map((item) => (
                            <div key={item.id} className="py-2.5 flex items-center justify-between text-sm">
                                <div>
                                    <p className="font-semibold text-slate-800">
                                        {item.productos?.nombre || 'Producto'} —{' '}
                                        <span className="text-red-600">{item.peso_kg ?? item.peso} kg</span>
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {item.lineas?.nombre || 'Línea'} · Motivo:{' '}
                                        {item.motivos_merma?.codigo ? `[${item.motivos_merma.codigo}] ` : ''}
                                        {item.motivos_merma?.nombre || 'N/A'}
                                    </p>
                                </div>
                                <span className="text-xs text-slate-400">
                                    {new Date(item.created_at).toLocaleTimeString('es-PE', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    })}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}