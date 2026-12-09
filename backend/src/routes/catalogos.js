import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase.js";
import { asyncHandler } from "../lib/http.js";

const router = Router();

router.get(
  "/avatares",
  asyncHandler(async (_req, res) => {
    const { data, error } = await supabaseAdmin
      .from("avatares")
      .select("id, nombre, url")
      .eq("activo", true)
      .order("id");
    if (error) throw error;
    res.json({ avatares: data });
  }),
);

router.get(
  "/niveles",
  asyncHandler(async (_req, res) => {
    const { data, error } = await supabaseAdmin
      .from("niveles_dificultad")
      .select("id, codigo, nombre, orden, edad_texto, estrellas")
      .order("orden");
    if (error) throw error;
    res.json({ niveles: data });
  }),
);

router.get(
  "/juegos",
  asyncHandler(async (req, res) => {
    const materia =
      typeof req.query.materia === "string"
        ? req.query.materia.trim().toLowerCase()
        : "";
    const filtrar = /^[a-z-]{1,40}$/.test(materia);

    let query = supabaseAdmin
      .from("juegos")
      .select(
        `id, codigo, nombre, descripcion, icono_url, orden, tiene_niveles, disponible, ${filtrar ? "materias!inner(codigo, nombre)" : "materias(codigo, nombre)"}`,
      )
      .eq("activo", true)
      .order("orden");
    if (filtrar) query = query.eq("materias.codigo", materia);

    const { data, error } = await query;
    if (error) throw error;
    res.json({ juegos: data });
  }),
);

export default router;
