#!/bin/sh
# Arranque del contenedor del backend: migraciones, datos de la demo (solo si la base esta vacia) y servidor.
set -e

npx prisma migrate deploy

# La marca queda hasta que el seed termina bien: si se corta a la mitad, se reintenta en el proximo arranque.
MARCA=uploads/.seed-pendiente
mkdir -p uploads
VACIA=$(node docker/baseVacia.js)
if [ "$VACIA" = "si" ]; then touch "$MARCA"; fi
if [ -f "$MARCA" ]; then
  echo "Base vacia: cargando los datos de la demo..."
  npm run seed
  rm "$MARCA"
fi

exec "$@"
