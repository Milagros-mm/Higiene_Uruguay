import test from "node:test";
import assert from "node:assert/strict";
import {
  filterAndSortStoreProducts,
  getVisibleBrands,
  getVisibleCategoriesWithProducts,
  StoreProduct,
} from "../frontend/services/storeData";

test("getVisibleCategoriesWithProducts works in lightweight metadata-only mode (empty productos)", () => {
  const categories = getVisibleCategoriesWithProducts(
    [
      {
        id: "c2",
        nombre: "Piscinas",
        slug: "piscinas",
        orden: 2,
        activo: true,
        cantidadProductos: 12,
      },
      { id: "c1", nombre: "Bazar", slug: "bazar", orden: 1, activo: true, cantidadProductos: 5 },
      { id: "c3", nombre: "Vacío", slug: "vacio", orden: 3, activo: true, cantidadProductos: 0 },
      {
        id: "c4",
        nombre: "Inactivo",
        slug: "inactivo",
        orden: 4,
        activo: false,
        cantidadProductos: 8,
      },
    ],
    [
      {
        id: "s1",
        rubroId: "c2",
        nombre: "Cloro",
        slug: "cloro",
        orden: 1,
        activo: true,
        cantidadProductos: 4,
      },
      {
        id: "s2",
        rubroId: "c2",
        nombre: "Sin items",
        slug: "sin-items",
        orden: 2,
        activo: true,
        cantidadProductos: 0,
      },
    ],
    [],
  );

  assert.deepEqual(
    categories.map((c) => c.name),
    ["Bazar", "Piscinas"],
  );
  assert.deepEqual(
    categories[1]?.subcategories.map((s) => s.name),
    ["Cloro"],
  );
});

test("getVisibleBrands filters by cantidadProductos when productos array is not loaded", () => {
  const brands = getVisibleBrands(
    [
      { id: "b1", nombre: "Zeta", slug: "zeta", activo: true, cantidadProductos: 3 },
      { id: "b2", nombre: "Alfa", slug: "alfa", activo: true, cantidadProductos: 7 },
      { id: "b3", nombre: "Sin stock/productos", slug: "sin", activo: true, cantidadProductos: 0 },
      { id: "b4", nombre: "Oculta", slug: "oculta", activo: false, cantidadProductos: 10 },
    ],
    [],
  );

  assert.deepEqual(
    brands.map((b) => b.name),
    ["Alfa", "Zeta"],
  );
});

test("filterAndSortStoreProducts paginates cleanly with 48 items per page", () => {
  const sampleProducts: StoreProduct[] = Array.from({ length: 100 }, (_, idx) => ({
    id: `p-${idx + 1}`,
    slug: `prod-${idx + 1}`,
    sku: `SKU-${idx + 1}`,
    name: `Producto ${String(idx + 1).padStart(3, "0")}`,
    description: "",
    category: {
      id: "c1",
      name: "Limpieza",
      slug: "limpieza",
    },
    price: 1000 + idx * 10,
    inStock: true,
    stock: 10,
    isBulk: false,
    isFeatured: false,
    images: ["/images/products/placeholder.svg"],
  }));

  const page1 = filterAndSortStoreProducts(sampleProducts, {
    pagina: 1,
    limite: 48,
    orden: "nombre_asc",
  });
  assert.equal(page1.total, 100);
  assert.equal(page1.totalPages, 3);
  assert.equal(page1.items.length, 48);

  const page3 = filterAndSortStoreProducts(sampleProducts, {
    pagina: 3,
    limite: 48,
    orden: "nombre_asc",
  });
  assert.equal(page3.page, 3);
  assert.equal(page3.items.length, 4);
});
