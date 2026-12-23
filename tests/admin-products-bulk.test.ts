import test from "node:test";
import assert from "node:assert/strict";
import { buildBulkProductUpdatePayload } from "../backend/services/productBulkUtils";
import {
  AdminFilterableProduct,
  filterAndSortAdminProducts,
} from "../frontend/utils/adminProducts";

const SAMPLE_PRODUCTS: AdminFilterableProduct[] = [
  {
    id: "p1",
    nombre: "Lavandina 5L Suelta",
    sku: "01001",
    rubroId: "",
    marcaId: undefined,
    precioSistema: 4500,
    stock: 0,
    esSuelto: true,
    controlarStock: true,
    imagenes: [],
    activo: true,
    destacado: false,
  },
  {
    id: "p2",
    nombre: "Alcohol Etílico 1L",
    sku: "01002",
    rubroId: "r-limpieza",
    marcaId: "m-propia",
    precioSistema: 2200,
    stock: 12,
    esSuelto: false,
    controlarStock: true,
    imagenes: ["img.jpg"],
    activo: true,
    destacado: true,
  },
  {
    id: "p3",
    nombre: "Desodorante Suelto 5L",
    sku: "01003",
    rubroId: "r-limpieza",
    marcaId: undefined,
    precioSistema: 3000,
    stock: 0,
    esSuelto: true,
    controlarStock: false,
    imagenes: [],
    activo: true,
    destacado: false,
  },
];

test("buildBulkProductUpdatePayload clears subCategoryId when categoryId changes without subCategoryId", () => {
  assert.deepEqual(buildBulkProductUpdatePayload({ categoryId: "cat-1" }), {
    categoryId: "cat-1",
    subCategoryId: null,
  });

  assert.deepEqual(buildBulkProductUpdatePayload({ categoryId: "cat-1", subCategoryId: "sub-1" }), {
    categoryId: "cat-1",
    subCategoryId: "sub-1",
  });

  assert.deepEqual(buildBulkProductUpdatePayload({ brandId: "brand-1" }), {
    brandId: "brand-1",
  });

  assert.deepEqual(buildBulkProductUpdatePayload({ categoryId: null, brandId: null }), {
    categoryId: null,
    subCategoryId: null,
    brandId: null,
  });

  assert.deepEqual(buildBulkProductUpdatePayload({ isBulk: true }), {
    isBulk: true,
  });

  assert.deepEqual(buildBulkProductUpdatePayload({ isBulk: false, brandId: "brand-1" }), {
    isBulk: false,
    brandId: "brand-1",
  });
});

test("filterAndSortAdminProducts filters SIN_RUBRO, SIN_MARCA, and SIN_STOCK treating bulk items uniformly", () => {
  const sinRubro = filterAndSortAdminProducts(SAMPLE_PRODUCTS, {
    query: "",
    rubroFilter: "SIN_RUBRO",
    marcaFilter: "TODAS",
    quickFilter: "TODOS",
    sortBy: "RECIENTES",
  });
  assert.deepEqual(
    sinRubro.map((p) => p.id),
    ["p1"],
  );

  const sinMarca = filterAndSortAdminProducts(SAMPLE_PRODUCTS, {
    query: "",
    rubroFilter: "TODOS",
    marcaFilter: "SIN_MARCA",
    quickFilter: "TODOS",
    sortBy: "RECIENTES",
  });
  assert.deepEqual(
    sinMarca.map((p) => p.id),
    ["p1", "p3"],
  );

  const sinStock = filterAndSortAdminProducts(SAMPLE_PRODUCTS, {
    query: "",
    rubroFilter: "TODOS",
    marcaFilter: "TODAS",
    quickFilter: "SIN_STOCK",
    sortBy: "RECIENTES",
  });
  assert.deepEqual(
    sinStock.map((p) => p.id),
    ["p1", "p3"],
  );
});

test("filterAndSortAdminProducts sorts by name and price cleanly", () => {
  const az = filterAndSortAdminProducts(SAMPLE_PRODUCTS, {
    query: "",
    rubroFilter: "TODOS",
    marcaFilter: "TODAS",
    quickFilter: "TODOS",
    sortBy: "NOMBRE_ASC",
  });
  assert.deepEqual(
    az.map((p) => p.id),
    ["p2", "p3", "p1"],
  );

  const za = filterAndSortAdminProducts(SAMPLE_PRODUCTS, {
    query: "",
    rubroFilter: "TODOS",
    marcaFilter: "TODAS",
    quickFilter: "TODOS",
    sortBy: "NOMBRE_DESC",
  });
  assert.deepEqual(
    za.map((p) => p.id),
    ["p1", "p3", "p2"],
  );

  const priceAsc = filterAndSortAdminProducts(SAMPLE_PRODUCTS, {
    query: "",
    rubroFilter: "TODOS",
    marcaFilter: "TODAS",
    quickFilter: "TODOS",
    sortBy: "PRECIO_ASC",
  });
  assert.deepEqual(
    priceAsc.map((p) => p.id),
    ["p2", "p3", "p1"],
  );

  const priceDesc = filterAndSortAdminProducts(SAMPLE_PRODUCTS, {
    query: "",
    rubroFilter: "TODOS",
    marcaFilter: "TODAS",
    quickFilter: "TODOS",
    sortBy: "PRECIO_DESC",
  });
  assert.deepEqual(
    priceDesc.map((p) => p.id),
    ["p1", "p3", "p2"],
  );
});

test("filterAndSortAdminProducts filters SIN_PRECIO, VISIBLES_WEB, NO_VISIBLES, and BAJA_APOLO", () => {
  const mixedCatalog: AdminFilterableProduct[] = [
    ...SAMPLE_PRODUCTS,
    {
      id: "p4",
      nombre: "Sin precio",
      sku: "01004",
      rubroId: "",
      precioSistema: 0,
      stock: 0,
      esSuelto: false,
      imagenes: [],
      activo: true,
      erpActive: true,
      destacado: false,
    },
    {
      id: "p5",
      nombre: "Baja en Apolo",
      sku: "01005",
      rubroId: "",
      precioSistema: 4200,
      stock: 0,
      esSuelto: false,
      imagenes: [],
      activo: true,
      erpActive: false,
      destacado: false,
    },
  ];

  const filterWith = (quickFilter: "SIN_PRECIO" | "VISIBLES_WEB" | "NO_VISIBLES" | "BAJA_APOLO") =>
    filterAndSortAdminProducts(mixedCatalog, {
      query: "",
      rubroFilter: "TODOS",
      marcaFilter: "TODAS",
      quickFilter,
      sortBy: "RECIENTES",
    }).map((p) => p.id);

  assert.deepEqual(filterWith("SIN_PRECIO"), ["p4"]);
  assert.deepEqual(filterWith("BAJA_APOLO"), ["p5"]);
  assert.deepEqual(filterWith("VISIBLES_WEB"), ["p1", "p2", "p3"]);
  assert.deepEqual(filterWith("NO_VISIBLES"), ["p4", "p5"]);
});
