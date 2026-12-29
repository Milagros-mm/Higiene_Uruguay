"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
import { AdminDashboardSummary, fetchAdminSummaryApi } from "@/frontend/services/adminApi";
import {
  buildCatalogAlertSummary,
  CatalogAlertGroup,
  computeTopSellingProducts,
  computeTopViewedProducts,
  countHiddenStoreProducts,
  countOutOfStockActiveProducts,
  countVisibleStoreProducts,
} from "@/frontend/utils/adminDashboard";

function buildSummaryAlerts(products: AdminDashboardSummary["products"]): CatalogAlertGroup[] {
  const alerts: CatalogAlertGroup[] = [];
  if (products.sinPrecio > 0) {
    alerts.push({
      id: "SIN_PRECIO",
      label: `${products.sinPrecio} ${products.sinPrecio === 1 ? "producto sin precio válido" : "productos sin precio válido"} (no visibles en la tienda)`,
      count: products.sinPrecio,
      href: "/admin/productos?filtro=SIN_PRECIO",
      critical: true,
    });
  }
  if (products.bajaApollo > 0) {
    alerts.push({
      id: "BAJA_APOLO",
      label: `${products.bajaApollo} ${products.bajaApollo === 1 ? "producto dado de baja en Apollo" : "productos dados de baja en Apollo"}`,
      count: products.bajaApollo,
      href: "/admin/productos?filtro=BAJA_APOLO",
      critical: false,
    });
  }
  if (products.ocultosManual > 0) {
    alerts.push({
      id: "OCULTOS",
      label: `${products.ocultosManual} ${products.ocultosManual === 1 ? "producto oculto manualmente en la web" : "productos ocultos manualmente en la web"}`,
      count: products.ocultosManual,
      href: "/admin/productos?filtro=OCULTOS",
      critical: false,
    });
  }
  if (products.outOfStock > 0) {
    alerts.push({
      id: "SIN_STOCK",
      label: `${products.outOfStock} ${products.outOfStock === 1 ? "producto activo sin stock" : "productos activos sin stock"}`,
      count: products.outOfStock,
      href: "/admin/productos?filtro=SIN_STOCK",
      critical: true,
    });
  }
  if (products.sinRubro > 0) {
    alerts.push({
      id: "SIN_RUBRO",
      label: `${products.sinRubro} ${products.sinRubro === 1 ? "producto activo sin rubro asignado" : "productos activos sin rubro asignado"}`,
      count: products.sinRubro,
      href: "/admin/productos?filtro=SIN_RUBRO",
      critical: false,
    });
  }
  if (products.sinFoto > 0) {
    alerts.push({
      id: "SIN_FOTO",
      label: `${products.sinFoto} ${products.sinFoto === 1 ? "producto activo sin foto" : "productos activos sin foto"}`,
      count: products.sinFoto,
      href: "/admin/productos?filtro=SIN_FOTO",
      critical: false,
    });
  }
  return alerts;
}

export default function AdminDashboardPage() {
  const { productos, pedidos, syncLogs, isSyncing, runSyncNow, getProductViewsCount } =
    useAdminCatalog();
  const [periodoDias, setPeriodoDias] = useState<7 | 30 | 90>(30);
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [summaryLoadedAt, setSummaryLoadedAt] = useState<number>(0);
  const [summaryLoading, setSummaryLoading] = useState(DATA_SOURCE === "api");

  const loadSummary = useCallback(async () => {
    if (DATA_SOURCE !== "api") return;
    setSummaryLoading(true);
    try {
      const data = await fetchAdminSummaryApi();
      setSummary(data);
      setSummaryLoadedAt(Date.now());
    } catch (error) {
      console.error("Error cargando resumen del panel:", error);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (DATA_SOURCE !== "api") return;
    let cancelled = false;
    fetchAdminSummaryApi()
      .then((data) => {
        if (cancelled) return;
        setSummary(data);
        setSummaryLoadedAt(Date.now());
      })
      .catch((error) => {
        console.error("Error cargando resumen del panel:", error);
      })
      .finally(() => {
        if (!cancelled) setSummaryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefreshHistory = async () => {
    await Promise.all([runSyncNow(), loadSummary()]);
  };

  const summaryOrdersInPeriod = useMemo(() => {
    if (!summary || !summaryLoadedAt) return [];
    const cutoffMs = summaryLoadedAt - periodoDias * 24 * 60 * 60 * 1000;
    return summary.orders.recent.filter((ord) => {
      const ts = Date.parse(ord.createdAt);
      return !Number.isNaN(ts) && ts >= cutoffMs;
    });
  }, [summary, summaryLoadedAt, periodoDias]);

  const pedidosPendientes = summary
    ? summary.orders.pending
    : pedidos.filter((p) => p.estado === "Pendiente").length;

  const pedidosPeriodoCount = summary
    ? summaryOrdersInPeriod.length
    : pedidos.filter((p) => p.diasAtras <= periodoDias && p.estado !== "Cancelado").length;

  const ventasPeriodo = summary
    ? summaryOrdersInPeriod.reduce((acc, o) => acc + o.total, 0)
    : pedidos
        .filter((p) => p.diasAtras <= periodoDias && p.estado !== "Cancelado")
        .reduce((acc, p) => acc + p.total, 0);

  const totalProductosSincronizados = summary ? summary.products.total : productos.length;
  const productosVisibles = summary
    ? summary.products.visible
    : countVisibleStoreProducts(productos);
  const productosNoVisibles = summary
    ? summary.products.hidden
    : countHiddenStoreProducts(productos);
  const productosSinStockCount = summary
    ? summary.products.outOfStock
    : countOutOfStockActiveProducts(productos);

  const avisosAgrupados = useMemo(
    () => (summary ? buildSummaryAlerts(summary.products) : buildCatalogAlertSummary(productos)),
    [summary, productos],
  );

  const masVendidos = useMemo(() => {
    if (summary) {
      const byProduct = new Map<
        string,
        { productId: string; nombre: string; cantidad: number; precio: number }
      >();
      for (const ord of summaryOrdersInPeriod) {
        for (const item of ord.items) {
          const qty = Number(item.cantidad) || 0;
          if (qty <= 0) continue;
          const key = item.productId || item.nombre;
          const existing = byProduct.get(key);
          if (existing) {
            existing.cantidad += qty;
          } else {
            byProduct.set(key, {
              productId: item.productId || key,
              nombre: item.nombre || "Producto",
              cantidad: qty,
              precio: Number(item.precioUnitario) || 0,
            });
          }
        }
      }
      return Array.from(byProduct.values())
        .sort((a, b) => b.cantidad - a.cantidad)
        .slice(0, 6)
        .map((item) => ({
          ...item,
          imagen: undefined as string | undefined,
          hasProductLink: Boolean(item.productId),
        }));
    }
    return computeTopSellingProducts(productos, pedidos, periodoDias);
  }, [summary, summaryOrdersInPeriod, productos, pedidos, periodoDias]);

  // Storefront product views are not persisted server-side yet; avoid showing browser-local counts in API mode.
  const masVistos =
    DATA_SOURCE === "api"
      ? []
      : computeTopViewedProducts(productos, getProductViewsCount, periodoDias);

  const ultimaSync = summary ? summary.lastSyncLog : syncLogs[0];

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
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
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
        {summaryLoading && !summary ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white p-5 rounded-lg border border-slate-200 space-y-3 animate-pulse"
              >
                <div className="h-3.5 w-28 bg-slate-200 rounded" />
                <div className="h-8 w-20 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        ) : (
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
                <span className="text-3xl font-semibold text-[#0f172a]">
                  {money(ventasPeriodo)}
                </span>
                <span className="text-xs text-slate-500">
                  {pedidosPeriodoCount} {pedidosPeriodoCount === 1 ? "pedido" : "pedidos"}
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
                  de {totalProductosSincronizados} sincronizados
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
        )}

        {/* Avisos del catálogo + Tarjeta compacta de última sincronización */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Resumen agrupado de avisos */}
          <div className="lg:col-span-2 bg-white rounded-lg border border-slate-200 p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-3">Avisos del catálogo</h2>

            {summaryLoading && !summary ? (
              <div className="space-y-3 animate-pulse">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="h-5 bg-slate-100 rounded w-full" />
                ))}
              </div>
            ) : avisosAgrupados.length > 0 ? (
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
                    ultimaSync.errores > 0 || ultimaSync.resultado === "Interrumpida"
                      ? "text-amber-700"
                      : "text-emerald-700"
                  }`}
                >
                  {ultimaSync.resultado}
                </span>
              )}
            </div>

            {summaryLoading && !summary ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-4 bg-slate-100 rounded w-3/4" />
                <div className="h-4 bg-slate-100 rounded w-1/2" />
              </div>
            ) : ultimaSync ? (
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
              onClick={handleRefreshHistory}
              disabled={isSyncing || summaryLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-[#06b6d4] hover:bg-[#0891b2] text-white text-xs font-medium transition-colors disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncing || summaryLoading ? "animate-spin" : ""}`}
              />
              <span>
                {isSyncing || summaryLoading ? "Actualizando..." : "Actualizar historial"}
              </span>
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
