// src/auth.ts
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { PrismaClient } from "@prisma/client";
import { CODIGO_USUARIO_DESHABILITADO, MENSAJE_USUARIO_DESHABILITADO } from "../utils/usuarios.habilitacion";
import { armarCorreo, idiomaDelPedido } from "../utils/plantillasCorreo";
import { enviarCorreo } from "./correo";

const ORIGEN_FRONT = "http://localhost:5173";

export const prisma = new PrismaClient();

// Login con Google: solo se activa si estan las dos credenciales en el .env
const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;

export const auth = betterAuth({
  trustedOrigins: [ORIGEN_FRONT],
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  // Esto es para dejar que no joda el autoincremental
  advanced: {
    database: {
      generateId: "serial",
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    // Al cambiar la contraseña se cierran las sesiones abiertas
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }, request) => {
      enviarCorreo(user.email, armarCorreo("restablecer", idiomaDelPedido(request), user.name, url));
    },
    // Abrir el enlace ya demuestra que el correo es suyo: no hace falta pedirle que lo confirme aparte
    onPasswordReset: async ({ user }) => {
      await prisma.usuario.update({
        where: { id: Number(user.id) },
        data: { correoVerificado: true },
      });
    },
    // El registro responde igual exista o no la cuenta (para no revelar quien es cliente):
    // al que ya la tenia se le avisa por mail
    onExistingUserSignUp: async ({ user }, request) => {
      enviarCorreo(
        user.email,
        armarCorreo("cuentaExistente", idiomaDelPedido(request), user.name, `${ORIGEN_FRONT}/login`),
      );
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }, request) => {
      enviarCorreo(user.email, armarCorreo("verificar", idiomaDelPedido(request), user.name, url));
    },
  },

  // Si el correo ya tiene cuenta con contraseña, Better Auth la vincula solo si estaba verificado.
  // Si no, da el error account_not_linked (vincularla permitiria robar cuentas) y el FE avisa en el login.
  socialProviders:
    GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: GOOGLE_CLIENT_ID,
            clientSecret: GOOGLE_CLIENT_SECRET,
            prompt: "select_account",
          },
        }
      : {},

  // Un usuario deshabilitado no puede iniciar sesion: se corta al crear la sesion,
  // despues de validar la contraseña (con datos incorrectos sigue saliendo "credenciales invalidas").
  // Las sesiones que ya tenia se borran al deshabilitarlo (adminUsuarios.controller.ts).
  databaseHooks: {
    session: {
      create: {
        before: async (session, ctx) => {
          if (!ctx) return;
          // findUserById no conoce los additionalFields en el tipo, pero los trae
          const usuario = (await ctx.context.internalAdapter.findUserById(String(session.userId))) as {
            habilitado?: boolean;
          } | null;
          if (usuario?.habilitado === false) {
            throw APIError.from("FORBIDDEN", {
              message: MENSAJE_USUARIO_DESHABILITADO,
              code: CODIGO_USUARIO_DESHABILITADO,
            });
          }
        },
      },
    },
  },

  // Mapeo al modelo Usuario
  user: {
    modelName: "usuario",
    fields: {
      name: "nombreCompleto",
      email: "correo",
      emailVerified: "correoVerificado",
      image: "imagen",
      createdAt: "creadoEn",
      updatedAt: "actualizadoEn",
    },
    additionalFields: {
      rol: { type: "string", defaultValue: "CLIENTE", input: false },
      idIdioma: { type: "number", defaultValue: 1 },
      cargo: { type: "string", required: false },
      direccion: { type: "string", required: false },
      telefono: { type: "string", required: false },
      // Solo lo cambia un admin (PATCH /api/admin/usuarios/:id/habilitado)
      habilitado: { type: "boolean", defaultValue: true, input: false },
    },
  },

  // Mapeo al modelo Sesion
  session: {
    modelName: "sesion",
    fields: {
      userId: "idUsuario",
      expiresAt: "expiraEn",
      createdAt: "creadoEn",
      updatedAt: "actualizadoEn",
    },
  },

  // Mapeo al modelo Cuenta
  account: {
    modelName: "cuenta",
    fields: {
      userId: "idUsuario",
      createdAt: "creadoEn",
      updatedAt: "actualizadoEn",
    },
  },

  // Mapeo al modelo Verificacion
  verification: {
    modelName: "verificacion",
    fields: {
      identifier: "identificador",
      value: "valor",
      expiresAt: "expiraEn",
      createdAt: "creadoEn",
      updatedAt: "actualizadoEn",
    },
  },
});
