import { Router } from "express";
import { supabaseAdmin } from "../lib/supabase.js";
import { HttpError, asyncHandler, validate } from "../lib/http.js";
import { requireDocente } from "../middleware/auth.js";
import bcrypt from "bcryptjs";
import { restablecerPinSchema } from "../lib/validators.js";

const router = Router();
router.use(requireDocente);

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validarUuid = (_req, _res, next, id) =>
  UUID_RE.test(id) ? next() : next(new HttpError(400, "ID inválido"));
router.param("grupoId", validarUuid);
router.param("id", validarUuid);
router.param("partidaId", validarUuid);

const pct = (aciertos, preguntas) =>
  preguntas ? Math.round((1000 * aciertos) / preguntas) / 10 : null;

const entero = (valor, def, min, max) =>
  Math.min(Math.max(parseInt(valor, 10) || def, min), max);

async function grupoPropio(grupoId, docenteId) {
  const { data, error } = await supabaseAdmin
    .from("grupos")
    .select("id, nombre, codigo_acceso, created_at")
    .eq("id", grupoId)
    .eq("docente_id", docenteId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, "Grupo no encontrado");
  return data;
}

async function estudiantePropio(id, docenteId) {
  const { data, error } = await supabaseAdmin
    .from("estudiantes")
    .select(
      "id, nombre, grupo_id, avatar_id, activo, created_at, avatares(id, nombre, url), grupos!inner(nombre, docente_id)",
    )
    .eq("id", id)
    .eq("grupos.docente_id", docenteId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, "Estudiante no encontrado");
  const { grupos, ...est } = data;
  return { ...est, grupo: { id: est.grupo_id, nombre: grupos.nombre } };
}

async function traerTodo(construir, max = 10000) {
  const filas = [];
  for (let desde = 0; desde < max; desde += 1000) {
    const { data, error } = await construir().range(desde, desde + 999);
    if (error) throw error;
    filas.push(...data);
    if (data.length < 1000) break;
  }
  return filas;
}

router.get(
  "/resumen",
  asyncHandler(async (req, res) => {
    const { data: grupos, error } = await supabaseAdmin
      .from("grupos")
      .select("id, nombre, codigo_acceso")
      .eq("docente_id", req.docente.id)
      .order("created_at", { ascending: false });
    if (error) throw error;

    if (!grupos.length) {
      return res.json({
        totales: {
          grupos: 0,
          estudiantes: 0,
          partidas: 0,
          puntos: 0,
          porcentaje_acierto: null,
        },
        grupos: [],
      });
    }

    const { data: filas, error: err2 } = await supabaseAdmin
      .from("v_resumen_estudiante")
      .select(
        "grupo_id, puntos_totales, partidas_jugadas, aciertos, preguntas, ultima_actividad",
      )
      .in(
        "grupo_id",
        grupos.map((g) => g.id),
      );
    if (err2) throw err2;

    const hace7d = Date.now() - 7 * 24 * 3600 * 1000;
    const porGrupo = new Map(
      grupos.map((g) => [
        g.id,
        {
          ...g,
          estudiantes: 0,
          activos_7d: 0,
          partidas: 0,
          puntos: 0,
          aciertos: 0,
          preguntas: 0,
        },
      ]),
    );
    for (const f of filas) {
      const g = porGrupo.get(f.grupo_id);
      g.estudiantes++;
      g.partidas += Number(f.partidas_jugadas);
      g.puntos += Number(f.puntos_totales);
      g.aciertos += Number(f.aciertos);
      g.preguntas += Number(f.preguntas);
      if (
        f.ultima_actividad &&
        new Date(f.ultima_actividad).getTime() >= hace7d
      )
        g.activos_7d++;
    }

    const lista = [...porGrupo.values()].map(
      ({ aciertos, preguntas, ...g }) => ({
        ...g,
        porcentaje_acierto: pct(aciertos, preguntas),
      }),
    );
    const t = [...porGrupo.values()].reduce(
      (a, g) => ({
        estudiantes: a.estudiantes + g.estudiantes,
        partidas: a.partidas + g.partidas,
        puntos: a.puntos + g.puntos,
        aciertos: a.aciertos + g.aciertos,
        preguntas: a.preguntas + g.preguntas,
      }),
      { estudiantes: 0, partidas: 0, puntos: 0, aciertos: 0, preguntas: 0 },
    );

    res.json({
      totales: {
        grupos: grupos.length,
        estudiantes: t.estudiantes,
        partidas: t.partidas,
        puntos: t.puntos,
        porcentaje_acierto: pct(t.aciertos, t.preguntas),
      },
      grupos: lista,
    });
  }),
);

const ORDENES = {
  puntos: ["puntos_totales", false],
  acierto: ["porcentaje_acierto", false],
  partidas: ["partidas_jugadas", false],
  actividad: ["ultima_actividad", false],
  nombre: ["nombre", true],
};

router.get(
  "/grupos/:grupoId/estudiantes",
  asyncHandler(async (req, res) => {
    const grupo = await grupoPropio(req.params.grupoId, req.docente.id);
    const clave = ORDENES[req.query.orden] ? req.query.orden : "puntos";
    const [columna, asc] = ORDENES[clave];

    const [resumenRes, estRes] = await Promise.all([
      supabaseAdmin
        .from("v_resumen_estudiante")
        .select(
          "estudiante_id, nombre, puntos_totales, partidas_jugadas, aciertos, preguntas, porcentaje_acierto, ultima_actividad",
        )
        .eq("grupo_id", grupo.id)
        .order(columna, { ascending: asc, nullsFirst: false })
        .limit(500),
      supabaseAdmin
        .from("estudiantes")
        .select("id, avatar_id, activo, avatares(url)")
        .eq("grupo_id", grupo.id)
        .limit(500),
    ]);
    if (resumenRes.error) throw resumenRes.error;
    if (estRes.error) throw estRes.error;

    const extra = new Map(estRes.data.map((e) => [e.id, e]));
    const estudiantes = resumenRes.data.map((r, i) => ({
      posicion: i + 1,
      ...r,
      avatar_id: extra.get(r.estudiante_id)?.avatar_id ?? null,
      avatar_url: extra.get(r.estudiante_id)?.avatares?.url ?? null,
      activo: extra.get(r.estudiante_id)?.activo ?? true,
    }));

    res.json({ grupo, orden: clave, estudiantes });
  }),
);

router.get(
  "/grupos/:grupoId/desempeno",
  asyncHandler(async (req, res) => {
    const grupo = await grupoPropio(req.params.grupoId, req.docente.id);

    const partidas = await traerTodo(() =>
      supabaseAdmin
        .from("partidas")
        .select(
          "id, estudiante_id, aciertos, total_preguntas, puntos, juegos(codigo, nombre, materias(codigo, nombre)), niveles_dificultad(codigo, nombre, orden), estudiantes!inner(grupo_id)",
        )
        .eq("estudiantes.grupo_id", grupo.id)
        .not("finalizada_en", "is", null)
        .order("id"),
    );

    const mapa = new Map();
    for (const p of partidas) {
      const nivel = p.niveles_dificultad ?? {
        codigo: "sin-nivel",
        nombre: "Sin nivel",
        orden: 0,
      };
      const k = `${p.juegos.codigo}|${nivel.codigo}`;
      if (!mapa.has(k)) {
        mapa.set(k, {
          juego: p.juegos.codigo,
          juego_nombre: p.juegos.nombre,
          materia: p.juegos.materias.nombre,
          nivel: nivel.codigo,
          nivel_nombre: nivel.nombre,
          nivel_orden: nivel.orden,
          partidas: 0,
          puntos: 0,
          aciertos: 0,
          preguntas: 0,
          estudiantes: new Set(),
        });
      }
      const g = mapa.get(k);
      g.partidas++;
      g.puntos += p.puntos;
      g.aciertos += p.aciertos;
      g.preguntas += p.total_preguntas;
      g.estudiantes.add(p.estudiante_id);
    }

    const desempeno = [...mapa.values()]
      .map(({ aciertos, preguntas, estudiantes, ...g }) => ({
        ...g,
        estudiantes: estudiantes.size,
        porcentaje_acierto: pct(aciertos, preguntas),
      }))
      .sort(
        (a, b) =>
          a.materia.localeCompare(b.materia) ||
          a.juego.localeCompare(b.juego) ||
          a.nivel_orden - b.nivel_orden,
      );

    res.json({ grupo, desempeno });
  }),
);

router.get(
  "/grupos/:grupoId/errores",
  asyncHandler(async (req, res) => {
    const grupo = await grupoPropio(req.params.grupoId, req.docente.id);
    const limit = entero(req.query.limit, 10, 1, 50);
    const juego =
      typeof req.query.juego === "string" &&
      /^[a-z0-9-]{1,40}$/i.test(req.query.juego)
        ? req.query.juego.toLowerCase()
        : null;

    const filas = await traerTodo(() => {
      let q = supabaseAdmin
        .from("respuestas")
        .select(
          "id, enunciado, respuesta_correcta, partidas!inner(juegos!inner(codigo, nombre), estudiantes!inner(grupo_id))",
        )
        .eq("es_correcta", false)
        .eq("partidas.estudiantes.grupo_id", grupo.id)
        .order("id");
      if (juego) q = q.eq("partidas.juegos.codigo", juego);
      return q;
    });

    const mapa = new Map();
    for (const f of filas) {
      const k = `${f.partidas.juegos.codigo}|${f.enunciado}`;
      const item = mapa.get(k) ?? {
        juego: f.partidas.juegos.codigo,
        juego_nombre: f.partidas.juegos.nombre,
        enunciado: f.enunciado,
        respuesta_correcta: f.respuesta_correcta,
        errores: 0,
      };
      item.errores++;
      mapa.set(k, item);
    }

    const errores = [...mapa.values()]
      .sort((a, b) => b.errores - a.errores)
      .slice(0, limit);
    res.json({ grupo, errores });
  }),
);

router.get(
  "/grupos/:grupoId/actividad",
  asyncHandler(async (req, res) => {
    const grupo = await grupoPropio(req.params.grupoId, req.docente.id);
    const dias = entero(req.query.dias, 30, 1, 90);

    const hoy = new Date();
    const inicio = new Date(
      Date.UTC(
        hoy.getUTCFullYear(),
        hoy.getUTCMonth(),
        hoy.getUTCDate() - (dias - 1),
      ),
    );

    const partidas = await traerTodo(() =>
      supabaseAdmin
        .from("partidas")
        .select("id, iniciada_en, puntos, estudiantes!inner(grupo_id)")
        .eq("estudiantes.grupo_id", grupo.id)
        .gte("iniciada_en", inicio.toISOString())
        .order("id"),
    );

    const serie = new Map();
    for (let i = 0; i < dias; i++) {
      const d = new Date(inicio.getTime() + i * 24 * 3600 * 1000)
        .toISOString()
        .slice(0, 10);
      serie.set(d, { fecha: d, partidas: 0, puntos: 0 });
    }
    for (const p of partidas) {
      const fila = serie.get(
        new Date(p.iniciada_en).toISOString().slice(0, 10),
      );
      if (fila) {
        fila.partidas++;
        fila.puntos += p.puntos;
      }
    }

    res.json({ grupo, dias, actividad: [...serie.values()] });
  }),
);

router.get(
  "/estudiantes/:id",
  asyncHandler(async (req, res) => {
    const estudiante = await estudiantePropio(req.params.id, req.docente.id);

    const [resumenRes, desempenoRes, recientesRes] = await Promise.all([
      supabaseAdmin
        .from("v_resumen_estudiante")
        .select(
          "puntos_totales, partidas_jugadas, aciertos, preguntas, porcentaje_acierto, ultima_actividad",
        )
        .eq("estudiante_id", estudiante.id)
        .maybeSingle(),
      supabaseAdmin
        .from("v_desempeno_por_juego")
        .select(
          "juego_id, juego, materia, nivel, partidas, puntos, porcentaje_acierto",
        )
        .eq("estudiante_id", estudiante.id),
      supabaseAdmin
        .from("partidas")
        .select(
          "id, iniciada_en, finalizada_en, total_preguntas, aciertos, puntos, juegos(codigo, nombre), niveles_dificultad(codigo, nombre)",
        )
        .eq("estudiante_id", estudiante.id)
        .order("iniciada_en", { ascending: false })
        .limit(10),
    ]);
    for (const r of [resumenRes, desempenoRes, recientesRes])
      if (r.error) throw r.error;

    res.json({
      estudiante,
      resumen: resumenRes.data,
      desempeno: desempenoRes.data,
      partidas_recientes: recientesRes.data.map((p) => ({
        ...p,
        porcentaje_acierto: pct(p.aciertos, p.total_preguntas),
      })),
    });
  }),
);

router.get(
  "/estudiantes/:id/partidas",
  asyncHandler(async (req, res) => {
    const estudiante = await estudiantePropio(req.params.id, req.docente.id);
    const limit = entero(req.query.limit, 20, 1, 100);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

    const { data, error } = await supabaseAdmin
      .from("partidas")
      .select(
        "id, iniciada_en, finalizada_en, total_preguntas, aciertos, puntos, juegos(codigo, nombre), niveles_dificultad(codigo, nombre)",
      )
      .eq("estudiante_id", estudiante.id)
      .order("iniciada_en", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) throw error;

    res.json({
      partidas: data.map((p) => ({
        ...p,
        porcentaje_acierto: pct(p.aciertos, p.total_preguntas),
      })),
      limit,
      offset,
    });
  }),
);

router.patch(
  "/estudiantes/:id/pin",
  validate(restablecerPinSchema),
  asyncHandler(async (req, res) => {
    const estudiante = await estudiantePropio(req.params.id, req.docente.id);
    const pin_hash = await bcrypt.hash(req.body.pin, 10);

    const { error } = await supabaseAdmin
      .from("estudiantes")
      .update({
        pin_hash,
        intentos_fallidos: 0,
        bloqueado_hasta: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", estudiante.id);
    if (error) throw error;

    res.json({ ok: true });
  }),
);

router.get(
  "/partidas/:partidaId",
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from("partidas")
      .select(
        "id, estudiante_id, iniciada_en, finalizada_en, total_preguntas, aciertos, puntos, juegos(codigo, nombre), niveles_dificultad(codigo, nombre), estudiantes!inner(nombre, grupos!inner(docente_id))",
      )
      .eq("id", req.params.partidaId)
      .eq("estudiantes.grupos.docente_id", req.docente.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(404, "Partida no encontrada");

    const { estudiantes, ...partida } = data;
    const { data: respuestas, error: errResp } = await supabaseAdmin
      .from("respuestas")
      .select(
        "id, enunciado, respuesta_dada, respuesta_correcta, es_correcta, tiempo_ms, respondida_en",
      )
      .eq("partida_id", partida.id)
      .order("respondida_en", { ascending: true });
    if (errResp) throw errResp;

    res.json({
      estudiante: { id: partida.estudiante_id, nombre: estudiantes.nombre },
      partida: {
        ...partida,
        porcentaje_acierto: pct(partida.aciertos, partida.total_preguntas),
      },
      respuestas,
    });
  }),
);

export default router;
