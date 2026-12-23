-- Catalogo del mayorista Elit (copia local) y estado de su sincronizacion
-- CreateTable
CREATE TABLE "productos_proveedor" (
    "id_elit" INTEGER NOT NULL,
    "codigo_alfa" TEXT NOT NULL DEFAULT '',
    "codigo_producto" TEXT NOT NULL DEFAULT '',
    "nombre" TEXT NOT NULL,
    "marca" TEXT NOT NULL,
    "categoria" TEXT NOT NULL DEFAULT '',
    "sub_categoria" TEXT NOT NULL DEFAULT '',
    "descripcion" TEXT NOT NULL DEFAULT '',
    "imagen_url" TEXT,
    "link" TEXT,
    "costo" DECIMAL(14,4) NOT NULL,
    "moneda" TEXT NOT NULL,
    "alicuota_iva" DECIMAL(6,3) NOT NULL,
    "impuesto_interno" DECIMAL(6,3) NOT NULL DEFAULT 0,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "disponible" BOOLEAN NOT NULL DEFAULT true,
    "id_producto" INTEGER,
    "modo_precio" TEXT,
    "margen" DECIMAL(7,2),
    "stock_aplicado" INTEGER,

    CONSTRAINT "productos_proveedor_pkey" PRIMARY KEY ("id_elit")
);

-- CreateTable
CREATE TABLE "sincronizacion_proveedor" (
    "id_sincronizacion" INTEGER NOT NULL DEFAULT 1,
    "ultima_sincronizacion" TIMESTAMP(3),
    "ultima_completa" TIMESTAMP(3),
    "ultimo_cambio" TIMESTAMP(3),
    "ultimo_error" TEXT,
    "consultas_restantes" INTEGER,

    CONSTRAINT "sincronizacion_proveedor_pkey" PRIMARY KEY ("id_sincronizacion")
);

-- CreateIndex
CREATE UNIQUE INDEX "productos_proveedor_id_producto_key" ON "productos_proveedor"("id_producto");

-- CreateIndex
CREATE INDEX "productos_proveedor_categoria_idx" ON "productos_proveedor"("categoria");

-- CreateIndex
CREATE INDEX "productos_proveedor_marca_idx" ON "productos_proveedor"("marca");

-- AddForeignKey
ALTER TABLE "productos_proveedor" ADD CONSTRAINT "productos_proveedor_id_producto_fkey" FOREIGN KEY ("id_producto") REFERENCES "productos"("id_producto") ON DELETE SET NULL ON UPDATE CASCADE;
