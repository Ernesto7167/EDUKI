import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { supabaseAdmin } from "../lib/supabase.js";
import { HttpError, asyncHandler } from "../lib/http.js";

const getBearer = (req) => {
  const h = req.headers.authorization || "";
  return h.startsWith("Bearer ") ? h.slice(7).trim() : null;
};

export const requireDocente = asyncHandler(async (req, _res, next) => {
  const token = getBearer(req);
  if (!token) throw new HttpError(401, "Sesión requerida");

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user)
    throw new HttpError(401, "Sesión inválida o expirada");

  req.docente = { id: data.user.id, email: data.user.email };
  next();
});

export function firmarTokenEstudiante(est) {
  return jwt.sign({ rol: "estudiante", gid: est.grupo_id }, config.jwtSecret, {
    subject: est.id,
    issuer: config.jwtIssuer,
    expiresIn: config.estudianteTokenTtl,
  });
}

export function requireEstudiante(req, _res, next) {
  const token = getBearer(req);
  if (!token) return next(new HttpError(401, "Sesión requerida"));
  try {
    const payload = jwt.verify(token, config.jwtSecret, {
      issuer: config.jwtIssuer,
    });
    if (payload.rol !== "estudiante") throw new Error("rol");
    req.estudiante = { id: payload.sub, grupoId: payload.gid };
    next();
  } catch {
    next(new HttpError(401, "Sesión inválida o expirada"));
  }
}
