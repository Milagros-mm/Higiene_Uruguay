import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCatalogAlertSummary,
  computeTopSellingProducts,
  computeTopViewedProducts,
  countHiddenStoreProducts,
  countOutOfStockActiveProducts,
  countVisibleStoreProducts,
  DashboardOrderInput,
  DashboardProductInput,
} from "../frontend/utils/adminDashboard";

const SAMPLE_PRODUCTS: DashboardProductInput[] = [
  {
    id: "p1",
    nombre: "Lavandina 5L",
    precioSistema: 4500,
    stock: 10,
    esSuelto: false,
    controlarStock: false,
    rubroId: "rub-1",
    imagenes: ["https://res.cloudinary.com/demo/image/upload/lavandina.jpg"],
    activo: true,
    erpActive: true,
  },
  {
    id: "p2",
    nombre: "Producto sin precio",
    precioSistema: 0,
    stock: 0,
    esSuelto: false,
    controlarStock: false,
    rubroId: "",
    imagenes: [],
    activo: true,
    erpActive: true,
  },
  {
    id: "p3",
    nombre: "Desactivado en Apolo",
    precioSistema: 4200,
    stock: 0,
    esSuelto: false,
    controlarStock: false,
    rubroId: "",
    imagenes: [],
    activo: true,
    erpActive: false,
  },
  {
    id: "p4",
    nombre: "Oculto en web",
    precioSistema: 3000,
    stock: 5,
    esSuelto: false,
    controlarStock: false,
    rubroId: "rub-1",
    imagenes: ["https://res.cloudinary.com/demo/image/upload/oculto.jpg"],
    activo: false,
    erpActive: true,
  },
];

test("countVisibleStoreProducts and countHiddenStoreProducts partition the catalog cleanly", () => {
  assert.equal(countVisibleStoreProducts(SAMPLE_PRODUCTS), 1);
  assert.equal(countHiddenStoreProducts(SAMPLE_PRODUCTS), 3);
});

test("countOutOfStockActiveProducts counts only active ERP+web items with zero stock", () => {
  assert.equal(countOutOfStockActiveProducts(SAMPLE_PRODUCTS), 1);
});

test("buildCatalogAlertSummary groups active and hidden catalog alerts with filtered links", () => {
  const summary = buildCatalogAlertSummary(SAMPLE_PRODUCTS);
  assert.deepEqual(summary, [
    {
      id: "SIN_PRECIO",
      count: 1,
      label: "1 producto sin precio (no visibles en la web)",
      href: "/admin/productos?filtro=SIN_PRECIO",
      critical: true,
    },
    {
      id: "BAJA_APOLO",
      count: 1,
      label: "1 producto desactivados en Apollo (no visibles en la web)",
      href: "/admin/productos?filtro=BAJA_APOLO",
      critical: true,
    },
    {
      id: "OCULTOS",
      count: 1,
      label: "1 producto ocultos manualmente (no visibles en la web)",
      href: "/admin/productos?filtro=OCULTOS",
      critical: false,
    },
    {
      id: "SIN_STOCK",
      count: 1,
      label: "1 producto sin stock",
      href: "/admin/productos?filtro=SIN_STOCK",
      critical: true,
    },
    {
      id: "SIN_RUBRO",
      count: 1,
      label: "1 producto sin rubro",
      href: "/admin/productos?rubro=SIN_RUBRO",
      critical: false,
    },
    {
      id: "SIN_FOTO",
      count: 1,
      label: "1 producto sin foto",
      href: "/admin/productos?filtro=SIN_FOTO",
      critical: false,
    },
  ]);

  assert.deepEqual(buildCatalogAlertSummary([SAMPLE_PRODUCTS[0]]), []);
});

test("computeTopSellingProducts returns empty list when there are no valid sales", () => {
  assert.deepEqual(computeTopSellingProducts(SAMPLE_PRODUCTS, [], 30), []);

  const cancelledOnly: DashboardOrderInput[] = [
    {
      diasAtras: 2,
      estado: "Cancelado",
      items: [{ productId: "p1", nombre: "Lavandina 5L", cantidad: 4, precioUnitario: 4500 }],
    },
  ];
  assert.deepEqual(computeTopSellingProducts(SAMPLE_PRODUCTS, cancelledOnly, 30), []);
});

test("computeTopSellingProducts aggregates real units within period and ignores older orders", () => {
  const orders: DashboardOrderInput[] = [
    {
      diasAtras: 3,
      estado: "Entregado",
      items: [
        { productId: "p1", nombre: "Lavandina 5L", cantidad: 2, precioUnitario: 4500 },
        { productId: "old-id", nombre: "Producto histórico", cantidad: 5, precioUnitario: 1200 },
      ],
    },
    {
      diasAtras: 5,
      estado: "Pendiente",
      items: [{ productId: "p1", nombre: "Lavandina 5L", cantidad: 4, precioUnitario: 4500 }],
    },
    {
      diasAtras: 45,
      estado: "Entregado",
      items: [{ productId: "p1", nombre: "Lavandina 5L", cantidad: 20, precioUnitario: 4500 }],
    },
  ];

  const top = computeTopSellingProducts(SAMPLE_PRODUCTS, orders, 30);
  assert.deepEqual(top, [
    {
      productId: "p1",
      nombre: "Lavandina 5L",
      precio: 4500,
      imagen: "https://res.cloudinary.com/demo/image/upload/lavandina.jpg",
      cantidad: 6,
      hasProductLink: true,
    },
    {
      productId: "old-id",
      nombre: "Producto histórico",
      precio: 1200,
      imagen: undefined,
      cantidad: 5,
      hasProductLink: false,
    },
  ]);
});

test("computeTopViewedProducts omits items with zero views and sorts descending", () => {
  const counts: Record<string, number> = { p1: 3, p2: 0, p3: 7, p4: 0 };
  const top = computeTopViewedProducts(SAMPLE_PRODUCTS, (id) => counts[id] ?? 0, 30);

  assert.deepEqual(
    top.map((entry) => ({ id: entry.prod.id, vistas: entry.vistas })),
    [
      { id: "p3", vistas: 7 },
      { id: "p1", vistas: 3 },
    ],
  );

  assert.deepEqual(
    computeTopViewedProducts(SAMPLE_PRODUCTS, () => 0, 30),
    [],
  );
});
