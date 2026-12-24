import nodemailer from "nodemailer";

// Sin configurar usa Mailpit, la bandeja de prueba del docker-compose (http://localhost:8025).
// Para mandar mails reales se cargan los datos del servicio de envio en el .env.
const puerto = Number(process.env.SMTP_PORT) || 1025;

const transporte = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "localhost",
  port: puerto,
  secure: puerto === 465,
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    : undefined,
});

const REMITENTE = process.env.SMTP_FROM || "JS Computación <no-responder@jscomputacion.test>";

export type Correo = { asunto: string; texto: string; html: string };

// No se espera el envio: si la respuesta tardara mas cuando el correo existe, se podria averiguar
// quien tiene cuenta. Si falla queda en el log (sin la direccion) y el usuario puede pedir otro.
export function enviarCorreo(para: string, { asunto, texto, html }: Correo) {
  transporte
    .sendMail({ from: REMITENTE, to: para, subject: asunto, text: texto, html })
    .catch((error: { code?: string; responseCode?: number }) => {
      console.error("No se pudo enviar un correo:", error.code ?? "", error.responseCode ?? "");
    });
}
