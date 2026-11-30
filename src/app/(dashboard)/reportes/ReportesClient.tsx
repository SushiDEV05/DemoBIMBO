'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
    FileSpreadsheet,
    Printer,
    AlertCircle,
    CheckCircle2,
    Download,
    FileWarning,
    ClipboardList,
} from 'lucide-react';
import { crearIncidenciaReporte } from '@/lib/actions/reportes.actions';

interface ReportesClientProps {
    userId: string;
    userLineaId: string;
    lineas: { id: string; nombre: string }[];
    etapas: { id: string; nombre: string; linea_id: string }[];
    alertas: any[];
    mermas: any[];
    lotes: any[];
}

export default function ReportesClient({
    userId,
    userLineaId,
    lineas,
    etapas,
    alertas,
    mermas,
    lotes,
}: ReportesClientProps) {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<'descargas' | 'incidencia'>('descargas');

    // Filtros de descarga
    const [tipoReporte, setTipoReporte] = useState<'alertas' | 'mermas' | 'lotes'>('alertas');
    const [filtroLinea, setFiltroLinea] = useState<string>('TODAS');
    const [fechaInicio, setFechaInicio] = useState<string>('');
    const [fechaFin, setFechaFin] = useState<string>('');

    // Estado formulario incidencia
    const [incLineaId, setIncLineaId] = useState(userLineaId || (lineas[0]?.id ?? ''));
    const [incEtapaId, setIncEtapaId] = useState('');
    const [incTipo, setIncTipo] = useState('FALLA_EQUIPO');
    const [incSeveridad, setIncSeveridad] = useState<'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA'>('ALTA');
    const [incMensaje, setIncMensaje] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

    const etapasFiltradas = useMemo(
        () => etapas.filter((e) => !incLineaId || e.linea_id === incLineaId),
        [etapas, incLineaId]
    );

    // Filtrado dinámico de datos para exportar
    const datosFiltrados = useMemo(() => {
        const base =
            tipoReporte === 'alertas' ? alertas : tipoReporte === 'mermas' ? mermas : lotes;

        return base.filter((row) => {
            if (filtroLinea !== 'TODAS' && row.linea_id && row.linea_id !== filtroLinea) {
                return false;
            }
            if (fechaInicio && row.created_at) {
                if (new Date(row.created_at) < new Date(`${fechaInicio}T00:00:00`)) return false;
            }
            if (fechaFin && row.created_at) {
                if (new Date(row.created_at) > new Date(`${fechaFin}T23:59:59`)) return false;
            }
            return true;
        });
    }, [tipoReporte, filtroLinea, fechaInicio, fechaFin, alertas, mermas, lotes]);

    // Exportar a CSV compatible con Excel (UTF-8 BOM)
    const descargarCSV = () => {
        if (datosFiltrados.length === 0) return;

        let headers: string[] = [];
        let rows: string[][] = [];

        if (tipoReporte === 'alertas') {
            headers = ['Fecha', 'Línea', 'Tipo', 'Severidad', 'Estado', 'Detalle'];
            rows = datosFiltrados.map((a) => [
                new Date(a.created_at).toLocaleString('es-PE'),
                a.lineas?.nombre || 'General',
                a.tipo || 'INCIDENCIA',
                a.severidad || 'MEDIA',
                a.estado || 'PENDIENTE',
                `"${(a.mensaje || a.descripcion || '').replace(/"/g, '""')}"`,
            ]);
        } else if (tipoReporte === 'mermas') {
            headers = ['Fecha', 'Línea', 'Producto', 'Motivo', 'Peso (kg)'];
            rows = datosFiltrados.map((m) => [
                new Date(m.created_at).toLocaleString('es-PE'),
                m.lineas?.nombre || 'N/A',
                `"${(m.productos?.nombre || 'N/A').replace(/"/g, '""')}"`,
                `"${(m.motivos_merma?.nombre || 'N/A').replace(/"/g, '""')}"`,
                String(m.peso_kg ?? m.peso ?? 0),
            ]);
        } else {
            headers = ['Fecha', 'Código Lote', 'Orden', 'Producto', 'Estado'];
            rows = datosFiltrados.map((l) => [
                new Date(l.created_at).toLocaleString('es-PE'),
                l.codigo_lote || l.id,
                l.ordenes_produccion?.codigo_orden || 'N/A',
                `"${(l.productos?.nombre || 'N/A').replace(/"/g, '""')}"`,
                l.estado || 'N/A',
            ]);
        }

        const csvContent =
            '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute(
            'download',
            `reporte_bimbo_${tipoReporte}_${new Date().toISOString().slice(0, 10)}.csv`
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleRegistrarIncidencia = async (e: React.FormEvent) => {
        e.preventDefault();
        setFeedback(null);

        if (!incMensaje.trim()) {
            setFeedback({ type: 'error', msg: 'Describe la incidencia ocurrida en planta.' });
            return;
        }

        setSubmitting(true);
        try {
            const res = await crearIncidenciaReporte({
                lineaId: incLineaId,
                etapaId: incEtapaId || undefined,
                tipo: incTipo,
                severidad: incSeveridad,
                mensaje: incMensaje.trim(),
                userId,
            });

            if (!res.success) {
                setFeedback({ type: 'error', msg: res.error || 'Error al registrar incidencia.' });
            } else {
                setFeedback({
                    type: 'success',
                    msg: 'Incidencia registrada y enviada al panel de alertas críticas.',
                });
                setIncMensaje('');
                router.refresh();
            }
        } catch (err: any) {
            setFeedback({ type: 'error', msg: err.message || 'Error inesperado.' });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            {/* Cabecera */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-lg bg-blue-50 text-[#004B8D] border border-blue-100">
                        <ClipboardList className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">Reportes e Incidencias</h1>
                        <p className="text-sm text-slate-500">
                            Exportación de indicadores de planta y reporte de novedades de turno
                        </p>
                    </div>
                </div>

                {/* Selector de pestañas */}
                <div className="flex rounded-lg bg-slate-100 p-1">
                    <button
                        type="button"
                        onClick={() => setActiveTab('descargas')}
                        className={`px-4 py-2 text-sm font-semibold rounded-md transition ${activeTab === 'descargas'
                            ? 'bg-white text-[#004B8D] shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                            }`}
                    >
                        Centro de Descarga
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('incidencia')}
                        className={`px-4 py-2 text-sm font-semibold rounded-md transition ${activeTab === 'incidencia'
                            ? 'bg-white text-[#004B8D] shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                            }`}
                    >
                        Registrar Incidencia
                    </button>
                </div>
            </div>

            {/* PESTAÑA 1: CENTRO DE DESCARGA */}
            {activeTab === 'descargas' && (
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                                    Tipo de Reporte
                                </label>
                                <select
                                    value={tipoReporte}
                                    onChange={(e) => setTipoReporte(e.target.value as any)}
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                                >
                                    <option value="alertas">Alertas e Incidencias</option>
                                    <option value="mermas">Control de Mermas (kg)</option>
                                    <option value="lotes">Producción por Lotes</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                                    Línea
                                </label>
                                <select
                                    value={filtroLinea}
                                    onChange={(e) => setFiltroLinea(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                                >
                                    <option value="TODAS">Todas las líneas</option>
                                    {lineas.map((l) => (
                                        <option key={l.id} value={l.id}>
                                            {l.nombre}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                                    Desde
                                </label>
                                <input
                                    type="date"
                                    value={fechaInicio}
                                    onChange={(e) => setFechaInicio(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-500 mb-1.5">
                                    Hasta
                                </label>
                                <input
                                    type="date"
                                    value={fechaFin}
                                    onChange={(e) => setFechaFin(e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                            <p className="text-sm text-slate-600">
                                Registros encontrados:{' '}
                                <span className="font-bold text-slate-900">{datosFiltrados.length}</span>
                            </p>

                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
                                >
                                    <Printer className="w-4 h-4" />
                                    Imprimir / PDF
                                </button>
                                <button
                                    type="button"
                                    onClick={descargarCSV}
                                    disabled={datosFiltrados.length === 0}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#004B8D] hover:bg-[#00386B] text-white text-sm font-semibold shadow-sm transition disabled:opacity-50"
                                >
                                    <FileSpreadsheet className="w-4 h-4" />
                                    Descargar Excel (.CSV)
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Vista previa de tabla */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                                        <th className="py-3 px-4">Fecha / Hora</th>
                                        <th className="py-3 px-4">
                                            {tipoReporte === 'lotes' ? 'Lote' : 'Línea'}
                                        </th>
                                        <th className="py-3 px-4">
                                            {tipoReporte === 'alertas'
                                                ? 'Severidad'
                                                : tipoReporte === 'mermas'
                                                    ? 'Producto'
                                                    : 'Producto'}
                                        </th>
                                        <th className="py-3 px-4">
                                            {tipoReporte === 'alertas'
                                                ? 'Detalle'
                                                : tipoReporte === 'mermas'
                                                    ? 'Peso (kg)'
                                                    : 'Estado'}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {datosFiltrados.length === 0 ? (
                                        <tr>
                                            <td colSpan={4} className="py-8 text-center text-slate-400">
                                                No hay registros para los filtros seleccionados.
                                            </td>
                                        </tr>
                                    ) : (
                                        datosFiltrados.slice(0, 20).map((row) => (
                                            <tr key={row.id} className="hover:bg-slate-50/70">
                                                <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                                                    {new Date(row.created_at).toLocaleString('es-PE', {
                                                        dateStyle: 'short',
                                                        timeStyle: 'short',
                                                    })}
                                                </td>
                                                <td className="py-3 px-4 font-medium text-slate-800">
                                                    {tipoReporte === 'lotes'
                                                        ? row.codigo_lote
                                                        : row.lineas?.nombre || 'General'}
                                                </td>
                                                <td className="py-3 px-4 text-slate-700">
                                                    {tipoReporte === 'alertas'
                                                        ? row.severidad
                                                        : row.productos?.nombre || 'N/A'}
                                                </td>
                                                <td className="py-3 px-4 text-slate-700">
                                                    {tipoReporte === 'alertas'
                                                        ? row.mensaje || row.descripcion
                                                        : tipoReporte === 'mermas'
                                                            ? `${row.peso_kg ?? row.peso} kg`
                                                            : row.estado}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* PESTAÑA 2: FORMULARIO DE INCIDENCIA */}
            {activeTab === 'incidencia' && (
                <form
                    onSubmit={handleRegistrarIncidencia}
                    className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-5 max-w-3xl mx-auto"
                >
                    <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
                        <FileWarning className="w-5 h-5 text-amber-600" />
                        <h2 className="text-base font-bold text-slate-800">
                            Reportar Incidencia Operativa o Desviación
                        </h2>
                    </div>

                    {feedback && (
                        <div
                            className={`p-4 rounded-lg flex items-center gap-3 text-sm font-medium ${feedback.type === 'success'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-red-50 text-red-800 border border-red-200'
                                }`}
                        >
                            {feedback.type === 'success' ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                            ) : (
                                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                            )}
                            <span>{feedback.msg}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                Línea Afectada
                            </label>
                            <select
                                value={incLineaId}
                                onChange={(e) => {
                                    setIncLineaId(e.target.value);
                                    setIncEtapaId('');
                                }}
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
                                Etapa del Proceso (Opcional)
                            </label>
                            <select
                                value={incEtapaId}
                                onChange={(e) => setIncEtapaId(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
                            >
                                <option value="">Toda la línea / General</option>
                                {etapasFiltradas.map((et) => (
                                    <option key={et.id} value={et.id}>
                                        {et.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                Categoría de Incidencia
                            </label>
                            <select
                                value={incTipo}
                                onChange={(e) => setIncTipo(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
                            >
                                <option value="FALLA_EQUIPO">Falla Mecánica / Equipo</option>
                                <option value="DESVIACION_PARAMETRO">Desviación de Temperatura / Ángulo</option>
                                <option value="CALIDAD_MASA">Calidad de Masa / Insumos</option>
                                <option value="PARADA_LINEA">Parada No Programada</option>
                                <option value="OTRO">Otra Novedad de Turno</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                Nivel de Criticidad
                            </label>
                            <select
                                value={incSeveridad}
                                onChange={(e) => setIncSeveridad(e.target.value as any)}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
                            >
                                <option value="BAJA">Baja (Informativa)</option>
                                <option value="MEDIA">Media (Requiere seguimiento)</option>
                                <option value="ALTA">Alta (Atención prioritaria)</option>
                                <option value="CRITICA">Crítica (Riesgo de parada / inocuidad)</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                            Descripción Detallada del Evento
                        </label>
                        <textarea
                            rows={4}
                            value={incMensaje}
                            onChange={(e) => setIncMensaje(e.target.value)}
                            placeholder="Describe qué ocurrió, equipo involucrado, lote afectado y acciones inmediatas tomadas..."
                            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 focus:border-blue-600 focus:outline-none"
                            required
                        />
                    </div>

                    <div className="pt-2 flex justify-end">
                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#E31C23] hover:bg-[#C1141B] text-white font-semibold shadow-sm transition disabled:opacity-50"
                        >
                            <Download className="w-4 h-4 rotate-180" />
                            {submitting ? 'Enviando reporte...' : 'Registrar Incidencia'}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}