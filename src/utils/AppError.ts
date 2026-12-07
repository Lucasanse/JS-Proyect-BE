// Error con codigo HTTP. Ejemplo en un service:
//   throw new AppError(404, 'Producto no encontrado');
// "codigo" es opcional: sirve para que el FE distinga dos errores con el mismo status
// (ej: 429 por el limite propio de comparaciones vs. 429 porque la IA se quedo sin cupo).
export class AppError extends Error {
  constructor(public statusCode: number, message: string, public codigo?: string) {
    super(message);
  }
}
