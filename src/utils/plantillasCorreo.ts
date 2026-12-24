import type { Correo } from "../lib/correo";

export type IdiomaCorreo = "es" | "en";

// El front manda su idioma en este encabezado (services/auth-client.ts)
export function idiomaDelPedido(request?: Request): IdiomaCorreo {
  return request?.headers.get("x-idioma") === "en" ? "en" : "es";
}

const TEXTOS = {
  es: {
    hola: "Hola",
    enlace: "Si el botón no funciona, copiá este enlace en el navegador:",
    verificar: {
      asunto: "Confirmá tu correo",
      cuerpo: "Gracias por registrarte en JS Computación. Confirmá tu correo para poder ingresar.",
      boton: "Confirmar correo",
      pie: "El enlace vence en 1 hora. Si no creaste esta cuenta, ignorá este mensaje.",
    },
    restablecer: {
      asunto: "Restablecé tu contraseña",
      cuerpo: "Recibimos un pedido para cambiar la contraseña de tu cuenta.",
      boton: "Elegir una contraseña nueva",
      pie: "El enlace vence en 1 hora. Si no lo pediste, ignorá este mensaje: tu contraseña no cambia.",
    },
    cuentaExistente: {
      asunto: "Ya tenés una cuenta",
      cuerpo:
        "Alguien intentó registrarse con este correo, pero ya tenés una cuenta. Si fuiste vos, ingresá con tu contraseña o con Google. Si no la recordás, podés restablecerla desde el login.",
      boton: "Iniciar sesión",
      pie: "Si no fuiste vos, ignorá este mensaje.",
    },
  },
  en: {
    hola: "Hi",
    enlace: "If the button doesn't work, copy this link into your browser:",
    verificar: {
      asunto: "Confirm your email",
      cuerpo: "Thanks for signing up at JS Computación. Confirm your email to be able to log in.",
      boton: "Confirm email",
      pie: "This link expires in 1 hour. If you didn't create this account, ignore this message.",
    },
    restablecer: {
      asunto: "Reset your password",
      cuerpo: "We received a request to change your account password.",
      boton: "Choose a new password",
      pie: "This link expires in 1 hour. If you didn't request it, ignore this message: your password won't change.",
    },
    cuentaExistente: {
      asunto: "You already have an account",
      cuerpo:
        "Someone tried to sign up with this email, but you already have an account. If it was you, log in with your password or with Google. If you don't remember it, you can reset it from the login page.",
      boton: "Log in",
      pie: "If it wasn't you, ignore this message.",
    },
  },
};

type TipoCorreo = "verificar" | "restablecer" | "cuentaExistente";

const escapar = (texto: string) =>
  texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function armarCorreo(
  tipo: TipoCorreo,
  idioma: IdiomaCorreo,
  nombre: string,
  url: string,
): Correo {
  const { hola, enlace } = TEXTOS[idioma];
  const { asunto, cuerpo, boton, pie } = TEXTOS[idioma][tipo];
  const urlHtml = escapar(url);

  return {
    asunto: `${asunto} - JS Computación`,
    texto: `${hola} ${nombre}:\n\n${cuerpo}\n\n${boton}: ${url}\n\n${pie}`,
    // Los programas de mail ignoran las hojas de estilo: van los estilos en cada etiqueta
    html: `<!DOCTYPE html>
<html lang="${idioma}">
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,sans-serif;color:#27272a">
  <div style="max-width:480px;margin:0 auto;padding:32px;background:#ffffff;border-radius:12px">
    <h1 style="margin:0 0 16px;font-size:22px;color:#a6363f">JS Computación</h1>
    <p>${hola} ${escapar(nombre)}:</p>
    <p style="line-height:1.5">${cuerpo}</p>
    <p style="margin:28px 0;text-align:center">
      <a href="${urlHtml}" style="display:inline-block;padding:12px 24px;background:#a6363f;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold">${boton}</a>
    </p>
    <p style="font-size:13px;color:#71717a">${pie}</p>
    <p style="font-size:12px;color:#71717a;word-break:break-all">${enlace}<br>${urlHtml}</p>
  </div>
</body>
</html>`,
  };
}
