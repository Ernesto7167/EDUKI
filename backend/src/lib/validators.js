import { z } from "zod";

const texto = (min, max, etiqueta) =>
  z
    .string({ required_error: `${etiqueta} es obligatorio` })
    .transform((s) => s.trim().replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(min, `${etiqueta} debe tener al menos ${min} caracteres`)
        .max(max, `${etiqueta} debe tener máximo ${max} caracteres`),
    );

const codigoGrupo = z
  .string({ required_error: "El código de grupo es obligatorio" })
  .transform((s) => s.trim().toUpperCase())
  .pipe(
    z
      .string()
      .min(4, "Código de grupo inválido")
      .max(12, "Código de grupo inválido"),
  );

const pin = z
  .string({ required_error: "El PIN es obligatorio" })
  .regex(/^\d{3}$/, "El PIN debe tener exactamente 3 dígitos");

export const registroDocenteSchema = z.object({
  nombre: texto(2, 80, "El nombre"),
  email: z.string().trim().toLowerCase().email("Correo inválido"),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(72),
});

export const loginDocenteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo inválido"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

export const registroEstudianteSchema = z.object({
  codigo_grupo: codigoGrupo,
  nombre: texto(2, 40, "El nombre"),
  pin,
  avatar_id: z.number().int().positive().optional(),
});

export const loginEstudianteSchema = z.object({
  codigo_grupo: codigoGrupo,
  nombre: texto(2, 40, "El nombre"),
  pin,
});

export const avatarSchema = z.object({
  avatar_id: z.number().int().positive(),
});

export const grupoSchema = z.object({
  nombre: texto(1, 60, "El nombre del grupo"),
});

const codigoCatalogo = (etiqueta) =>
  z
    .string({ required_error: `${etiqueta} es obligatorio` })
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{1,40}$/, `${etiqueta} inválido`);

const textoLibre = (min, max, msg) =>
  z
    .union([z.string(), z.number()], {
      required_error: msg,
      invalid_type_error: msg,
    })
    .transform((v) => String(v).trim())
    .pipe(z.string().min(min, msg).max(max, msg));

export const iniciarPartidaSchema = z.object({
  juego: codigoCatalogo("El juego"),
  nivel: codigoCatalogo("El nivel").nullish(),
});

export const respuestaSchema = z.object({
  enunciado: textoLibre(
    1,
    200,
    "El enunciado es obligatorio (máx. 200 caracteres)",
  ),
  respuesta_dada: textoLibre(0, 100, "Respuesta inválida")
    .nullable()
    .optional(),
  respuesta_correcta: textoLibre(
    1,
    100,
    "La respuesta correcta es obligatoria",
  ),
  tiempo_ms: z.number().int().min(0).max(600000).optional(),
});

export const actualizarDocenteSchema = z
  .object({
    nombre: texto(2, 80, "El nombre").optional(),
    password: z
      .string()
      .min(6, "La contraseña debe tener al menos 6 caracteres")
      .max(72)
      .optional(),
  })
  .refine((d) => d.nombre !== undefined || d.password !== undefined, {
    message: "Envía al menos un campo para actualizar",
  });

export const actualizarEstudianteSchema = z
  .object({
    nombre: texto(2, 40, "El nombre").optional(),
    pin: pin.optional(),
    pin_actual: pin.optional(),
  })
  .refine((d) => d.nombre !== undefined || d.pin !== undefined, {
    message: "Envía al menos un campo para actualizar",
  })
  .refine((d) => d.pin === undefined || d.pin_actual !== undefined, {
    message: "Para cambiar el PIN debes enviar pin_actual",
    path: ["pin_actual"],
  });

export const restablecerPinSchema = z.object({ pin });
