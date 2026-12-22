# Backend (Express + Prisma). Se levanta con el docker-compose.yml de esta carpeta.
FROM node:24-slim
WORKDIR /app

# Prisma necesita OpenSSL y la imagen slim no lo trae
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

# Primero las dependencias: si no cambian, Docker reusa esta capa.
# Van tambien las de desarrollo: el arranque usa prisma (migraciones) y tsx (seed).
COPY package.json package-lock.json ./
COPY prisma/schema.prisma prisma/
RUN npm ci

COPY . .
RUN npx prisma generate && npm run build

EXPOSE 3000
ENTRYPOINT ["sh", "docker/entrypoint.sh"]
CMD ["node", "dist/src/server.js"]
