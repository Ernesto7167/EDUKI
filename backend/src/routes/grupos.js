import { Router } from "express";
import { randomInt } from "node:crypto";
import { supabaseAdmin } from "../lib/supabase.js";
import { HttpError, asyncHandler, validate } from "../lib/http.js";
import { grupoSchema } from "../lib/validators.js";
import { requireDocente } from "../middleware/auth.js";

const router = Router();
router.use(requireDocente);

const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const generarCodigo = (len = 6) =>
  Array.from({ length: len }, () => ALFABETO[randomInt(ALFABETO.length)]).join(
    "",
  );

router.post(
  "/",
  validate(grupoSchema),
  asyncHandler(async (req, res) => {
    for (let intento = 0; intento < 5; intento++) {
      const { data, error } = await supabaseAdmin
        .from("grupos")
        .insert({
          docente_id: req.docente.id,
          nombre: req.body.nombre,
          codigo_acceso: generarCodigo(),
        })
        .select("id, nombre, codigo_acceso, created_at")
        .single();

      if (!error) return res.status(201).json({ grupo: data });
      if (error.code !== "23505") throw error;
    }
    throw new HttpError(500, "No se pudo generar un código de grupo único");
  }),
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from("grupos")
      .select("id, nombre, codigo_acceso, created_at")
      .eq("docente_id", req.docente.id)
      .order("created_at", { ascending: false });
    if (error) throw error;
    res.json({ grupos: data });
  }),
);

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.patch(
  "/:id",
  validate(grupoSchema),
  asyncHandler(async (req, res) => {
    if (!UUID_RE.test(req.params.id)) throw new HttpError(400, "ID inválido");

    const { data, error } = await supabaseAdmin
      .from("grupos")
      .update({ nombre: req.body.nombre })
      .eq("id", req.params.id)
      .eq("docente_id", req.docente.id)
      .select("id, nombre, codigo_acceso, created_at")
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(404, "Grupo no encontrado");

    res.json({ grupo: data });
  }),
);

export default router;
