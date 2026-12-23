-- Origen de cada producto vendido: queda guardado en la venta aunque despues se borre el producto
-- o se lo desvincule del proveedor. Solo lo ve el admin.
ALTER TABLE "detalles_venta" ADD COLUMN "id_elit" INTEGER;
ALTER TABLE "detalles_venta" ADD COLUMN "codigo_elit" TEXT;

-- Ventas ya hechas de productos publicados desde Elit
UPDATE "detalles_venta" d
SET "id_elit" = p."id_elit", "codigo_elit" = p."codigo_alfa"
FROM "productos_proveedor" p
WHERE p."id_producto" = d."id_producto";
