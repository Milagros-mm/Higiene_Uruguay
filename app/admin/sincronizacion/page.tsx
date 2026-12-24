"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  ChevronDown,
  ChevronRight,
  Info,
} from "lucide-react";
import {
  useAdminCatalog,
  AdminPageHeader,
  AdminSyncLog,
} from "@/frontend/context/AdminCatalogContext";
import { toSafeIdSegment } from "@/frontend/utils/safeUrl";

function SyncStatusBadge({ resultado }: { resultado: AdminSyncLog["resultado"] }) {
  if (resultado === "Completada") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Completada
      </span>
    );
  }
  if (resultado === "En curso") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-cyan-50 text-cyan-800 border border-cyan-200">
        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
        En curso
      </span>
    );
  }
  if (resultado === "Interrumpida") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3.5 h-3.5" />
        Interrumpida
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-red-50 text-red-700 border border-red-200">
      <XCircle className="w-3.5 h-3.5" />
      Con errores
    </span>
  );
}

export default function SyncPage() {
  const {
    productos,
    syncLogs,
    syncLogsTotal,
    syncLogsHasMore,
    isSyncing,
    runSyncNow,
    loadMoreSyncLogs,
    resolveDuplicateSync,
  } = useAdminCatalog();

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [loadingMore, setLoadingMore] = useState(false);

  const ultimaSync = syncLogs[0];
  const posiblesDuplicados = productos.filter((p) => Boolean(p.posibleDuplicadoSku));

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      await loadMoreSyncLogs();
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="min-h-full pb-16">
      <AdminPageHeader
        title="Sincronización"
        action={
          <button
            type="button"
            onClick={runSyncNow}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#06b6d4] hover:bg-[#0891b2] text-white text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
            <span>{isSyncing ? "Actualizando..." : "Actualizar historial"}</span>
          </button>
        }
      />

      <div className="px-6 sm:px-8 max-w-6xl mx-auto space-y-6">
        {/* Aviso de posibles productos duplicados */}
        {posiblesDuplicados.map((prod) => (
          <div
            key={prod.id}
            className="bg-white border border-amber-300 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="text-sm text-slate-800">
              <span className="font-semibold text-slate-900">
                Posible producto duplicado: &ldquo;{prod.nombre}&rdquo;
              </span>
              <p className="text-xs text-slate-600 mt-0.5">
                Llegó un artículo similar desde el sistema del local. ¿Es el mismo producto?
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => resolveDuplicateSync(prod.id, "vincular")}
                className="px-3 py-1.5 rounded-md bg-[#06b6d4] hover:bg-[#0891b2] text-white text-xs font-medium cursor-pointer"
              >
                Vincular
              </button>
              <button
                type="button"
                onClick={() => resolveDuplicateSync(prod.id, "separar")}
                className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
              >
                Mantener separados
              </button>
            </div>
          </div>
        ))}

        {/* Estado actual + Cómo funciona */}
        <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Estado actual</h2>
            <span className="text-xs text-slate-500">
              Sincronización automática programada cada 10–15 min desde la PC del local (Apollo)
            </span>
          </div>

          {ultimaSync ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">Última actualización</div>
                <div className="font-semibold text-slate-900 mt-1">{ultimaSync.fecha}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Resultado</div>
                <div className="mt-1">
                  <SyncStatusBadge resultado={ultimaSync.resultado} />
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Nuevos</div>
                <div className="font-semibold text-slate-900 mt-1">{ultimaSync.nuevos}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Actualizados</div>
                <div className="font-semibold text-slate-900 mt-1">{ultimaSync.actualizados}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Desactivados</div>
                <div className="font-semibold text-slate-900 mt-1">{ultimaSync.desactivados}</div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Todavía no se realizó ninguna sincronización.</p>
          )}

          {/* Explicación desplegable y breve */}
          <details className="pt-3 border-t border-slate-100 text-xs text-slate-600">
            <summary className="cursor-pointer font-medium text-slate-800 hover:text-slate-900 select-none">
              Cómo funciona la actualización con el sistema del local
            </summary>
            <div className="mt-2.5 space-y-1.5 leading-relaxed">
              <p>
                1. El agente local consulta Apollo cada 10–15 minutos y envía solo los productos
                nuevos, modificados o dados de baja.
              </p>
              <p>2. Actualiza precio, stock físico y disponibilidad de venta del sistema.</p>
              <p>
                3. Conserva intactos nombres editados en el panel, fotos cargadas, descripciones,
                rubros, subrubros, marcas, productos sueltos y la visibilidad en la tienda.
              </p>
              <p>
                4. El detalle por producto se conserva 90 días; los totales y fechas de cada
                sincronización se guardan por 1 año (hasta 2.000 registros).
              </p>
            </div>
          </details>
        </div>

        {/* Historial de sincronizaciones (filas desplegables) */}
        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">
              Historial de sincronizaciones
            </h2>
            {syncLogsTotal > 0 && (
              <span className="text-xs text-slate-500">
                Mostrando {syncLogs.length} de {syncLogsTotal}
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-4 pr-2 w-8" />
                  <th className="py-3 px-4">Fecha y hora</th>
                  <th className="py-3 px-4">Resultado</th>
                  <th className="py-3 px-4 text-center">Nuevos</th>
                  <th className="py-3 px-4 text-center">Actualizados</th>
                  <th className="py-3 px-4 text-center">Desactivados</th>
                  <th className="py-3 px-4 text-center">Errores</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {syncLogs.map((log) => {
                  const isExpanded = Boolean(expandedIds[log.id]);
                  const eventos = log.eventos || [];
                  const hasAttention = log.errores > 0 || log.resultado === "Interrumpida";

                  return (
                    <React.Fragment key={log.id}>
                      <tr
                        onClick={() => toggleExpand(log.id)}
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 pl-4 pr-2 text-slate-400">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-slate-700" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {log.fecha}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <SyncStatusBadge resultado={log.resultado} />
                        </td>
                        <td className="py-3.5 px-4 text-center text-slate-800">{log.nuevos}</td>
                        <td className="py-3.5 px-4 text-center text-slate-800">
                          {log.actualizados}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {log.desactivados > 0 ? (
                            <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200">
                              {log.desactivados}
                            </span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {log.errores > 0 ? (
                            <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                              {log.errores}
                            </span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={7} className="px-6 py-4">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                                <span>{log.detalleAviso || "Sin resumen adicional."}</span>
                                {log.detallesLimpiados && (
                                  <span className="text-slate-500">
                                    Detalle por producto limpiado tras cumplir 90 días (se conservan
                                    los totales).
                                  </span>
                                )}
                              </div>

                              {eventos.length > 0 ? (
                                <div className="space-y-2">
                                  {eventos.map((ev, idx) => {
                                    const isInfo = ev.tipo === "DEACTIVATED";
                                    return (
                                      <div
                                        key={`${log.id}-ev-${idx}`}
                                        className={`rounded-md border p-3 text-xs space-y-1 bg-white ${
                                          isInfo ? "border-slate-200" : "border-amber-200"
                                        }`}
                                      >
                                        <div className="flex flex-wrap items-center gap-2">
                                          {isInfo ? (
                                            <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                          ) : (
                                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                          )}
                                          <span className="font-semibold text-slate-900">
                                            {ev.quePaso}
                                          </span>
                                          {ev.productName && (
                                            <>
                                              <span className="text-slate-400">·</span>
                                              {ev.productId ? (
                                                <Link
                                                  href={`/admin/productos/${toSafeIdSegment(ev.productId)}`}
                                                  className="font-medium text-[#0891b2] hover:underline"
                                                >
                                                  {ev.productName}
                                                  {ev.sku ? ` (${ev.sku})` : ""}
                                                </Link>
                                              ) : (
                                                <span className="font-medium text-slate-800">
                                                  {ev.productName}
                                                  {ev.sku ? ` (${ev.sku})` : ""}
                                                </span>
                                              )}
                                            </>
                                          )}
                                        </div>
                                        <p className="text-slate-600 pl-5">
                                          <strong className="text-slate-700">Por qué:</strong>{" "}
                                          {ev.porQue}
                                        </p>
                                        <p className="text-slate-600 pl-5">
                                          <strong className="text-slate-700">Qué hacer:</strong>{" "}
                                          {ev.queHacer}
                                        </p>
                                      </div>
                                    );
                                  })}

                                  {(log.eventosOmitidos ?? 0) > 0 && (
                                    <p className="text-xs text-slate-500 pt-1">
                                      Se muestran hasta 50 productos por sincronización. Hubo{" "}
                                      <strong>{log.eventosOmitidos}</strong> casos adicionales en
                                      esta corrida.
                                    </p>
                                  )}
                                </div>
                              ) : (
                                !log.detallesLimpiados && (
                                  <p className="text-xs text-slate-500">
                                    {hasAttention
                                      ? "Este registro se guardó antes del historial detallado; no tiene lista por producto."
                                      : log.desactivados > 0
                                        ? "Sincronización anterior al historial detallado; no se guardó el código individual del producto desactivado."
                                        : "No hubo desactivaciones ni errores en esta sincronización."}
                                  </p>
                                )
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {syncLogsHasMore && (
            <div className="px-6 py-4 border-t border-slate-200 flex justify-center bg-slate-50/50">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="px-4 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loadingMore ? "Cargando..." : "Ver más"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
