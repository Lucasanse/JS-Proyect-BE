// Imprime "si" cuando la base todavia no tiene usuarios (recien creada) y "no" si ya tiene datos.
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

prisma.usuario
  .count()
  .then((usuarios) => console.log(usuarios === 0 ? "si" : "no"))
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
