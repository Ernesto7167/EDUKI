import { Router } from "express";
import bcrypt from "bcryptjs";
import { config } from "../config.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { HttpError, asyncHandler, validate } from "../lib/http.js";
import {
  registroEstudianteSchema,
  loginEstudianteSchema,
  avatarSchema,
  actualizarEstudianteSchema,
} from "../lib/validators.js";
import {
  firmarTokenEstudiante,
  requireEstudiante,
} from "../middleware/auth.js";

const router = Router();

const DUMMY_HASH = bcrypt.hashSync("000", 10);
const CREDENCIALES_INVALIDAS = "Nombre, grupo o PIN incorrectos";

const respuestaSesion = (est) => ({
  token: firmarTokenEstudiante(est),
  estudiante: {
    id: est.id,
    nombre: est.nombre,
    grupo_id: est.grupo_id,
    avatar_id: est.avatar_id,
  },
});

async function buscarGrupoPorCodigo(codigo) {
  const { data, error } = await supabaseAdmin
    .from("grupos")
    .select("id")
    .eq("codigo_acceso", codigo)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function validarAvatar(avatarId) {
  const { data, error } = await supabaseAdmin
    .from("avatares")
    .select("id")
    .eq("id", avatarId)
    .eq("activo", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(400, "El avatar seleccionado no existe");
}

router.post(
  "/registro",
  validate(registroEstudianteSchema),
  asyncHandler(async (req, res) => {
    const { codigo_grupo, nombre, pin, avatar_id } = req.body;

    const grupo = await buscarGrupoPorCodigo(codigo_grupo);
    if (!grupo) throw new HttpError(404, "Código de grupo no válido");
    if (avatar_id) await validarAvatar(avatar_id);

    const pin_hash = await bcrypt.hash(pin, 10);
    const { data, error } = await supabaseAdmin
      .from("estudiantes")
      .insert({
        grupo_id: grupo.id,
        nombre,
        pin_hash,
        avatar_id: avatar_id ?? null,
      })
      .select("id, grupo_id, nombre, avatar_id")
      .single();

    if (error) {
      if (error.code === "23505")
        throw new HttpError(
          409,
          "Ya existe un estudiante con ese nombre en el grupo",
        );
      throw error;
    }

    res.status(201).json(respuestaSesion(data));
  }),
);

router.post(
  "/login",
  validate(loginEstudianteSchema),
  asyncHandler(async (req, res) => {
    const { codigo_grupo, nombre, pin } = req.body;

    const grupo = await buscarGrupoPorCodigo(codigo_grupo);
    let est = null;
    if (grupo) {
      const { data, error } = await supabaseAdmin
        .from("estudiantes")
        .select(
          "id, grupo_id, nombre, pin_hash, avatar_id, intentos_fallidos, bloqueado_hasta, activo",
        )
        .eq("grupo_id", grupo.id)
        .eq("nombre", nombre)
        .maybeSingle();
      if (error) throw error;
      est = data;
    }

    if (!est || !est.activo) {
      await bcrypt.compare(pin, DUMMY_HASH);
      throw new HttpError(401, CREDENCIALES_INVALIDAS);
    }

    if (est.bloqueado_hasta && new Date(est.bloqueado_hasta) > new Date()) {
      const minutos = Math.ceil(
        (new Date(est.bloqueado_hasta) - new Date()) / 60000,
      );
      throw new HttpError(
        429,
        `Demasiados intentos. Intenta de nuevo en ${minutos} min`,
        {
          bloqueado_hasta: est.bloqueado_hasta,
        },
      );
    }

    const ok = await bcrypt.compare(pin, est.pin_hash);

    if (!ok) {
      const intentos = est.intentos_fallidos + 1;
      const cambios =
        intentos >= config.maxIntentosFallidos
          ? {
              intentos_fallidos: 0,
              bloqueado_hasta: new Date(
                Date.now() + config.minutosBloqueo * 60000,
              ).toISOString(),
            }
          : { intentos_fallidos: intentos };
      await supabaseAdmin.from("estudiantes").update(cambios).eq("id", est.id);
      throw new HttpError(401, CREDENCIALES_INVALIDAS);
    }

    if (est.intentos_fallidos > 0 || est.bloqueado_hasta) {
      await supabaseAdmin
        .from("estudiantes")
        .update({ intentos_fallidos: 0, bloqueado_hasta: null })
        .eq("id", est.id);
    }

    res.json(respuestaSesion(est));
  }),
);

router.get(
  "/me",
  requireEstudiante,
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from("estudiantes")
      .select("id, nombre, grupo_id, avatar_id, avatares(id, nombre, url)")
      .eq("id", req.estudiante.id)
      .eq("activo", true)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(401, "Sesión inválida");
    res.json({ estudiante: data });
  }),
);

router.patch(
  "/me/avatar",
  requireEstudiante,
  validate(avatarSchema),
  asyncHandler(async (req, res) => {
    await validarAvatar(req.body.avatar_id);
    const { error } = await supabaseAdmin
      .from("estudiantes")
      .update({
        avatar_id: req.body.avatar_id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", req.estudiante.id);
    if (error) throw error;
    res.json({ avatar_id: req.body.avatar_id });
  }),
);

router.patch(
  "/me",
  requireEstudiante,
  validate(actualizarEstudianteSchema),
  asyncHandler(async (req, res) => {
    const { nombre, pin, pin_actual } = req.body;
    const cambios = { updated_at: new Date().toISOString() };
    if (nombre !== undefined) cambios.nombre = nombre;

    if (pin !== undefined) {
      const { data: est, error } = await supabaseAdmin
        .from("estudiantes")
        .select("pin_hash, intentos_fallidos, bloqueado_hasta")
        .eq("id", req.estudiante.id)
        .eq("activo", true)
        .maybeSingle();
      if (error) throw error;
      if (!est) throw new HttpError(401, "Sesión inválida");

      if (est.bloqueado_hasta && new Date(est.bloqueado_hasta) > new Date()) {
        const minutos = Math.ceil(
          (new Date(est.bloqueado_hasta) - new Date()) / 60000,
        );
        throw new HttpError(
          429,
          `Demasiados intentos. Intenta de nuevo en ${minutos} min`,
          {
            bloqueado_hasta: est.bloqueado_hasta,
          },
        );
      }

      if (!(await bcrypt.compare(pin_actual, est.pin_hash))) {
        const intentos = est.intentos_fallidos + 1;
        const bloqueo =
          intentos >= config.maxIntentosFallidos
            ? {
                intentos_fallidos: 0,
                bloqueado_hasta: new Date(
                  Date.now() + config.minutosBloqueo * 60000,
                ).toISOString(),
              }
            : { intentos_fallidos: intentos };
        await supabaseAdmin
          .from("estudiantes")
          .update(bloqueo)
          .eq("id", req.estudiante.id);
        throw new HttpError(403, "El PIN actual es incorrecto");
      }

      cambios.pin_hash = await bcrypt.hash(pin, 10);
      cambios.intentos_fallidos = 0;
      cambios.bloqueado_hasta = null;
    }

    const { data, error } = await supabaseAdmin
      .from("estudiantes")
      .update(cambios)
      .eq("id", req.estudiante.id)
      .select("id, nombre, grupo_id, avatar_id")
      .single();
    if (error) {
      if (error.code === "23505")
        throw new HttpError(
          409,
          "Ya existe un estudiante con ese nombre en el grupo",
        );
      throw error;
    }
    res.json({ estudiante: data });
  }),
);

export default router;
