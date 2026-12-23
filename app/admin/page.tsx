"use client";

import React, { useState } from "react";
import Link from "next/link";
import { RefreshCw, AlertCircle } from "lucide-react";
import {
  useAdminCatalog,
  AdminPageHeader,
  ProductThumbnail,
} from "@/frontend/context/AdminCatalogContext";
import { money } from "@/frontend/utils/store";
import { toSafeIdSegment } from "@/frontend/utils/safeUrl";
import { DATA_SOURCE } from "@/frontend/services/storeData";
import {
  buildCatalogAlertSummary,
  computeTopSellingProducts,
  computeTopViewedProducts,
  countHiddenStoreProducts,
  countOutOfStockActiveProducts,
  countVisibleStoreProducts,
} from "@/frontend/utils/adminDashboard";

export default function AdminDashboardPage() {
  const { productos, pedidos, syncLogs, isSyncing, runSyncNow, getProductViewsCount } =
    useAdminCatalog();
  const [periodoDias, setPeriodoDias] = useState<7 | 30 | 90>(30);

  const pedidosPeriodo = pedidos.filter(
    (p) => p.diasAtras <= periodoDias && p.estado !== "Cancelado",
  );
  const pedidosPendientes = pedidos.filter((p) => p.estado === "Pendiente").length;
  const ventasPeriodo = pedidosPeriodo.reduce((acc, p) => acc + p.total, 0);

  const productosVisibles = countVisibleStoreProducts(productos);
  const productosNoVisibles = countHiddenStoreProducts(productos);
  const productosSinStockCount = countOutOfStockActiveProducts(productos);
  const avisosAgrupados = buildCatalogAlertSummary(productos);
  const masVendidos = computeTopSellingProducts(productos, pedidos, periodoDias);
  // Storefront product views are not persisted server-side yet; avoid showing browser-local counts in API mode.
  const masVistos =
    DATA_SOURCE === "api"
      ? []
      : computeTopViewedProducts(productos, getProductViewsCount, periodoDias);

  const ultimaSync = syncLogs[0];

  return (
    <div className="min-h-full pb-12">
      <AdminPageHeader
        title="Inicio"
        action={
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-md border border-slate-200">
            {([7, 30, 90] as const).map((dias) => (
              <button
                key={dias}
                type="button"
                onClick={() => setPeriodoDias(dias)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  periodoDias === dias
                    ? "bg-white text-[#0f172a] font-semibold border border-slate-200/80"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {dias} días
              </button>
            ))}
          </div>
        }
      />

      <div className="px-6 sm:px-8 max-w-6xl mx-auto space-y-6">
        {/* 5 Tarjetas de Resumen */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Link
            href="/admin/pedidos"
            className="bg-white p-5 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors"
          >
            <div className="text-sm text-slate-600">Pedidos pendientes</div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-semibold text-[#0f172a]">{pedidosPendientes}</span>
              {pedidosPendientes > 0 && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                  Por revisar
                </span>
              )}
            </div>
          </Link>

          <Link
            href="/admin/pedidos"
            className="bg-white p-5 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors"
          >
            <div className="text-sm text-slate-600">Ventas ({periodoDias} días)</div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-semibold text-[#0f172a]">{money(ventasPeriodo)}</span>
              <span className="text-xs text-slate-500">
                {pedidosPeriodo.length} {pedidosPeriodo.length === 1 ? "pedido" : "pedidos"}
              </span>
            </div>
          </Link>

          <Link
            href="/admin/productos?filtro=VISIBLES_WEB"
            className="bg-white p-5 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors"
          >
            <div className="text-sm text-slate-600">Visibles en la web</div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-3xl font-semibold text-[#0f172a]">{productosVisibles}</span>
              <span className="text-xs text-slate-500 text-right">
                de {productos.length} sincronizados
              </span>
            </div>
          </Link>

          <Link
            href="/admin/productos?filtro=NO_VISIBLES"
            className="bg-white p-5 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors"
          >
            <div className="text-sm text-slate-600">Ocultos en la web</div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-3xl font-semibold text-[#0f172a]">{productosNoVisibles}</span>
              {productosNoVisibles > 0 ? (
                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                  Revisar
                </span>
              ) : (
                <span className="text-xs text-slate-500">Ninguno</span>
              )}
            </div>
          </Link>

          <Link
            href="/admin/productos?filtro=SIN_STOCK"
            className="bg-white p-5 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors"
          >
            <div className="text-sm text-slate-600">Productos sin stock</div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-semibold text-[#0f172a]">
                {productosSinStockCount}
              </span>
              {productosSinStockCount > 0 && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200">
                  Revisar
                </span>
              )}
            </div>
          </Link>
        </div>

        {/* Avisos del catálogo + Tarjeta compacta de última sincronización */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Resumen agrupado de avisos */}
          <div className="lg:col-span-2 bg-white rounded-lg border border-slate-200 p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-3">Avisos del catálogo</h2>

            {avisosAgrupados.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {avisosAgrupados.map((aviso) => (
                  <div
                    key={aviso.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AlertCircle
                        className={`w-4 h-4 shrink-0 ${
                          aviso.critical ? "text-red-600" : "text-amber-600"
                        }`}
                      />
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {aviso.label}
                      </span>
                    </div>
                    <Link
                      href={aviso.href}
                      className="text-xs font-medium text-[#0f172a] hover:underline shrink-0"
                    >
                      Revisar
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No hay alertas pendientes. Todos los productos están completos.
              </p>
            )}
          </div>

          {/* Tarjeta compacta de Última sincronización */}
          <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Última sincronización</h2>
              {ultimaSync && (
                <span
                  className={`text-xs font-medium ${
                    ultimaSync.conAviso > 0 ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  {ultimaSync.resultado}
                </span>
              )}
            </div>

            {ultimaSync ? (
              <div className="space-y-1 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Fecha y hora:</span>
                  <span className="font-medium text-slate-900">{ultimaSync.fecha}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Productos actualizados:</span>
                  <span className="font-medium text-slate-900">
                    {ultimaSync.actualizados + ultimaSync.nuevos}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Sin registros todavía.</p>
            )}

            <button
              type="button"
              onClick={runSyncNow}
              disabled={isSyncing}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-[#06b6d4] hover:bg-[#0891b2] text-white text-xs font-medium transition-colors disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              <span>{isSyncing ? "Actualizando..." : "Actualizar historial"}</span>
            </button>
          </div>
        </div>

        {/* Productos más vendidos y Productos más vistos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Más vendidos */}
          <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Productos más vendidos</h2>
              <span className="text-xs text-slate-500">Últimos {periodoDias} días</span>
            </div>

            {masVendidos.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {masVendidos.map((item) => {
                  const rowContent = (
                    <>
                      <div className="flex items-center gap-3 min-w-0">
                        <ProductThumbnail src={item.imagen} alt={item.nombre} size="sm" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {item.nombre}
                          </div>
                          <div className="text-xs text-slate-500">{money(item.precio)}</div>
                        </div>
                      </div>
                      <div className="text-sm font-semibold text-slate-800 shrink-0">
                        {item.cantidad} {item.cantidad === 1 ? "unidad" : "unidades"}
                      </div>
                    </>
                  );

                  return item.hasProductLink ? (
                    <Link
                      key={toSafeIdSegment(item.productId)}
                      href={`/admin/productos/${toSafeIdSegment(item.productId)}`}
                      className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                    >
                      {rowContent}
                    </Link>
                  ) : (
                    <div
                      key={toSafeIdSegment(item.productId)}
                      className="px-5 py-3 flex items-center justify-between gap-4"
                    >
                      {rowContent}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="px-5 py-8 text-center text-sm text-slate-500">
                Todavía no hay ventas registradas en este período.
              </div>
            )}
          </div>

          {/* Productos más vistos */}
          <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Productos más vistos</h2>
              <span className="text-xs text-slate-500">Últimos {periodoDias} días</span>
            </div>

            {masVistos.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {masVistos.map(({ prod, vistas }) => {
                  const maxVistas = Math.max(1, masVistos[0]?.vistas || 1);
                  const porcentaje = Math.round((vistas / maxVistas) * 100);

                  return (
                    <Link
                      key={toSafeIdSegment(prod.id)}
                      href={`/admin/productos/${toSafeIdSegment(prod.id)}`}
                      className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <ProductThumbnail src={prod.imagenes[0]} alt={prod.nombre} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {prod.nombre}
                          </div>
                          <div className="mt-1.5 w-full max-w-44 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-[#06b6d4] h-full rounded-full"
                              style={{ width: `${porcentaje}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="text-sm font-semibold text-slate-800 shrink-0">
                        {vistas} {vistas === 1 ? "vista" : "vistas"}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="px-5 py-8 text-center text-sm text-slate-500">
                Todavía no hay datos de visitas disponibles.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
