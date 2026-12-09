import { Router } from "express";
import { config } from "../config.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { HttpError, asyncHandler, validate } from "../lib/http.js";
import { iniciarPartidaSchema, respuestaSchema } from "../lib/validators.js";
import { esRespuestaCorrecta, calcularPuntos } from "../lib/juego.js";
import { requireEstudiante } from "../middleware/auth.js";

const router = Router();
router.use(requireEstudiante);

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
router.param("id", (_req, _res, next, id) =>
  UUID_RE.test(id) ? next() : next(new HttpError(400, "ID inválido")),
);

const COLUMNAS =
  "id, juego_id, nivel_id, iniciada_en, finalizada_en, total_preguntas, aciertos, puntos";

const conPorcentaje = (p) => ({
  ...p,
  porcentaje_acierto: p.total_preguntas
    ? Math.round((1000 * p.aciertos) / p.total_preguntas) / 10
    : null,
});

async function obtenerPartidaPropia(id, estudianteId, columnas = COLUMNAS) {
  const { data, error } = await supabaseAdmin
    .from("partidas")
    .select(columnas)
    .eq("id", id)
    .eq("estudiante_id", estudianteId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, "Partida no encontrada");
  return data;
}

router.post(
  "/",
  validate(iniciarPartidaSchema),
  asyncHandler(async (req, res) => {
    const { data: juego, error: errJuego } = await supabaseAdmin
      .from("juegos")
      .select("id, tiene_niveles")
      .eq("codigo", req.body.juego)
      .eq("activo", true)
      .eq("disponible", true)
      .maybeSingle();
    if (errJuego) throw errJuego;
    if (!juego)
      throw new HttpError(404, "Juego no encontrado o aún no disponible");

    let nivelId = null;
    if (juego.tiene_niveles) {
      if (!req.body.nivel)
        throw new HttpError(400, "Este juego requiere elegir un nivel");
      const { data: nivel, error: errNivel } = await supabaseAdmin
        .from("niveles_dificultad")
        .select("id")
        .eq("codigo", req.body.nivel)
        .maybeSingle();
      if (errNivel) throw errNivel;
      if (!nivel) throw new HttpError(400, "Nivel de dificultad no válido");
      nivelId = nivel.id;
    }

    const { data, error } = await supabaseAdmin
      .from("partidas")
      .insert({
        estudiante_id: req.estudiante.id,
        juego_id: juego.id,
        nivel_id: nivelId,
      })
      .select(COLUMNAS)
      .single();
    if (error) throw error;

    res.status(201).json({ partida: data });
  }),
);

router.get(
  "/mias",
  asyncHandler(async (req, res) => {
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100,
    );
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

    const { data, error } = await supabaseAdmin
      .from("partidas")
      .select(
        `${COLUMNAS}, juegos(codigo, nombre), niveles_dificultad(codigo, nombre)`,
      )
      .eq("estudiante_id", req.estudiante.id)
      .order("iniciada_en", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;

    res.json({ partidas: data.map(conPorcentaje), limit, offset });
  }),
);

router.get(
  "/mias/resumen",
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from("v_resumen_estudiante")
      .select(
        "puntos_totales, partidas_jugadas, aciertos, preguntas, porcentaje_acierto, ultima_actividad",
      )
      .eq("estudiante_id", req.estudiante.id)
      .maybeSingle();
    if (error) throw error;
    res.json({ resumen: data });
  }),
);

router.get(
  "/mias/desempeno",
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from("v_desempeno_por_juego")
      .select(
        "juego_id, juego, materia, nivel, partidas, puntos, porcentaje_acierto",
      )
      .eq("estudiante_id", req.estudiante.id);
    if (error) throw error;
    res.json({ desempeno: data });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const partida = await obtenerPartidaPropia(
      req.params.id,
      req.estudiante.id,
    );
    const { data: respuestas, error } = await supabaseAdmin
      .from("respuestas")
      .select(
        "id, enunciado, respuesta_dada, respuesta_correcta, es_correcta, tiempo_ms, respondida_en",
      )
      .eq("partida_id", partida.id)
      .order("respondida_en", { ascending: true });
    if (error) throw error;
    res.json({ partida: conPorcentaje(partida), respuestas });
  }),
);

router.post(
  "/:id/respuestas",
  validate(respuestaSchema),
  asyncHandler(async (req, res) => {
    const partida = await obtenerPartidaPropia(
      req.params.id,
      req.estudiante.id,
      "id, finalizada_en",
    );
    if (partida.finalizada_en)
      throw new HttpError(409, "La partida ya terminó");

    const { count, error: errorConteo } = await supabaseAdmin
      .from("respuestas")
      .select("id", { count: "exact", head: true })
      .eq("partida_id", partida.id);
    if (errorConteo) throw errorConteo;
    if (count >= config.maxRespuestasPorPartida) {
      throw new HttpError(
        409,
        "Se alcanzó el máximo de preguntas de la partida",
      );
    }

    const { enunciado, respuesta_dada, respuesta_correcta, tiempo_ms } =
      req.body;
    const es_correcta = esRespuestaCorrecta(respuesta_dada, respuesta_correcta);

    const { error } = await supabaseAdmin.from("respuestas").insert({
      partida_id: partida.id,
      enunciado,
      respuesta_dada: respuesta_dada || null,
      respuesta_correcta,
      es_correcta,
      tiempo_ms: tiempo_ms ?? null,
    });
    if (error) throw error;

    res
      .status(201)
      .json({ es_correcta, respuesta_correcta, respondidas: count + 1 });
  }),
);

router.post(
  "/:id/finalizar",
  asyncHandler(async (req, res) => {
    const { niveles_dificultad, ...partida } = await obtenerPartidaPropia(
      req.params.id,
      req.estudiante.id,
      `${COLUMNAS}, niveles_dificultad(codigo)`,
    );
    if (partida.finalizada_en)
      return res.json({ partida: conPorcentaje(partida) });

    const { data: respuestas, error } = await supabaseAdmin
      .from("respuestas")
      .select("es_correcta")
      .eq("partida_id", partida.id);
    if (error) throw error;

    const total = respuestas.length;
    const aciertos = respuestas.filter((r) => r.es_correcta).length;
    const puntos = calcularPuntos({
      aciertos,
      total,
      nivelCodigo: niveles_dificultad?.codigo,
    });

    const { data: actualizada, error: errorUpdate } = await supabaseAdmin
      .from("partidas")
      .update({
        finalizada_en: new Date().toISOString(),
        total_preguntas: total,
        aciertos,
        puntos,
      })
      .eq("id", partida.id)
      .is("finalizada_en", null)
      .select(COLUMNAS)
      .maybeSingle();
    if (errorUpdate) throw errorUpdate;

    const final =
      actualizada ??
      (await obtenerPartidaPropia(partida.id, req.estudiante.id));
    res.json({ partida: conPorcentaje(final) });
  }),
);

export default router;
