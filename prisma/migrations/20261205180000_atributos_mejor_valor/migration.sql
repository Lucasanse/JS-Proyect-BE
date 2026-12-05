-- Comparador: que valor conviene en cada atributo numerico ("MAYOR", "MENOR" o null: no se destaca)
ALTER TABLE "atributos_tecnicos" ADD COLUMN "mejor_valor" TEXT;

-- Mismos valores que mejorValorPorAtributo (prisma/seed/datos.ts) para los atributos que ya existen
UPDATE "atributos_tecnicos" AS a
SET "mejor_valor" = v.mejor
FROM (VALUES
    ('CPU', 'Nucleos', 'MAYOR'),
    ('CPU', 'Frecuencia', 'MAYOR'),
    ('CPU', 'Hilos', 'MAYOR'),
    ('CPU', 'Frecuencia turbo', 'MAYOR'),
    ('CPU', 'Cache L3', 'MAYOR'),
    ('GPU', 'Memoria', 'MAYOR'),
    ('GPU', 'Bus de memoria', 'MAYOR'),
    ('GPU', 'Frecuencia boost', 'MAYOR'),
    ('RAM', 'Capacidad', 'MAYOR'),
    ('RAM', 'Frecuencia', 'MAYOR'),
    ('RAM', 'Latencia CAS', 'MENOR'),
    ('Motherboard', 'Slots de memoria', 'MAYOR'),
    ('Motherboard', 'Memoria maxima', 'MAYOR'),
    ('Motherboard', 'Ranuras M.2', 'MAYOR'),
    ('Motherboard', 'Puertos SATA', 'MAYOR'),
    ('Fuente', 'Potencia', 'MAYOR'),
    ('Almacenamiento', 'Capacidad', 'MAYOR'),
    ('Almacenamiento', 'Lectura secuencial', 'MAYOR'),
    ('Almacenamiento', 'Escritura secuencial', 'MAYOR'),
    ('Almacenamiento', 'RPM', 'MAYOR'),
    ('Almacenamiento', 'TBW', 'MAYOR'),
    ('Gabinete', 'Largo maximo de GPU', 'MAYOR'),
    ('Gabinete', 'Altura maxima de cooler', 'MAYOR'),
    ('Gabinete', 'Ventiladores incluidos', 'MAYOR'),
    ('Gabinete', 'Radiador maximo', 'MAYOR'),
    ('Gabinete', 'Largo maximo de fuente', 'MAYOR'),
    ('Cooler CPU', 'TDP soportado', 'MAYOR'),
    ('Cooler CPU', 'Ruido maximo', 'MENOR'),
    ('Refrigeracion liquida', 'Radiador', 'MAYOR'),
    ('Refrigeracion liquida', 'Ventiladores', 'MAYOR'),
    ('Refrigeracion liquida', 'TDP soportado', 'MAYOR'),
    ('Ventiladores', 'Unidades', 'MAYOR'),
    ('Ventiladores', 'Flujo de aire', 'MAYOR'),
    ('Ventiladores', 'Ruido maximo', 'MENOR'),
    ('Placa de red', 'Velocidad maxima', 'MAYOR')
) AS v(tipo, atributo, mejor), "tipos_componente" AS t
WHERE t."id_tipo_componente" = a."id_tipo_componente"
  AND t."nombre" = v.tipo
  AND a."nombre" = v.atributo;
