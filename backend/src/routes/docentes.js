import { Router } from "express";
import { supabaseAdmin, crearClienteAnon } from "../lib/supabase.js";
import { HttpError, asyncHandler, validate } from "../lib/http.js";
import {
  registroDocenteSchema,
  loginDocenteSchema,
  actualizarDocenteSchema,
} from "../lib/validators.js";
import { requireDocente } from "../middleware/auth.js";

const router = Router();

router.post(
  "/registro",
  validate(registroDocenteSchema),
  asyncHandler(async (req, res) => {
    const { nombre, email, password } = req.body;

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) {
      if (
        error.code === "email_exists" ||
        /already|registered/i.test(error.message)
      ) {
        throw new HttpError(409, "Ya existe una cuenta con ese correo");
      }
      if (error.code === "weak_password")
        throw new HttpError(400, "La contraseña es demasiado débil");
      throw error;
    }

    const user = data.user;
    const { error: perfilError } = await supabaseAdmin
      .from("docentes")
      .insert({ id: user.id, nombre });
    if (perfilError) {
      await supabaseAdmin.auth.admin.deleteUser(user.id);
      throw perfilError;
    }

    res.status(201).json({ docente: { id: user.id, nombre, email } });
  }),
);

router.post(
  "/login",
  validate(loginDocenteSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const { data, error } = await crearClienteAnon().auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data?.session)
      throw new HttpError(401, "Correo o contraseña incorrectos");

    const { data: perfil } = await supabaseAdmin
      .from("docentes")
      .select("id, nombre")
      .eq("id", data.user.id)
      .maybeSingle();
    if (!perfil) throw new HttpError(403, "Esta cuenta no es de docente");

    res.json({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at,
      docente: { id: perfil.id, nombre: perfil.nombre, email: data.user.email },
    });
  }),
);

router.get(
  "/me",
  requireDocente,
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from("docentes")
      .select("id, nombre, created_at")
      .eq("id", req.docente.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(403, "Esta cuenta no es de docente");
    res.json({ docente: { ...data, email: req.docente.email } });
  }),
);

router.patch(
  "/me",
  requireDocente,
  validate(actualizarDocenteSchema),
  asyncHandler(async (req, res) => {
    const { nombre, password } = req.body;

    if (nombre !== undefined) {
      const { error } = await supabaseAdmin
        .from("docentes")
        .update({ nombre, updated_at: new Date().toISOString() })
        .eq("id", req.docente.id);
      if (error) throw error;
    }

    if (password !== undefined) {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(
        req.docente.id,
        { password },
      );
      if (error) {
        if (error.code === "weak_password")
          throw new HttpError(400, "La contraseña es demasiado débil");
        throw error;
      }
    }

    const { data, error } = await supabaseAdmin
      .from("docentes")
      .select("id, nombre, created_at, updated_at")
      .eq("id", req.docente.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(403, "Esta cuenta no es de docente");
    res.json({ docente: { ...data, email: req.docente.email } });
  }),
);

export default router;
