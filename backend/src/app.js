import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { config } from "./config.js";
import { errorHandler } from "./lib/http.js";
import docentes from "./routes/docentes.js";
import estudiantes from "./routes/estudiantes.js";
import grupos from "./routes/grupos.js";
import partidas from "./routes/partidas.js";
import panel from "./routes/panel.js";
import catalogos from "./routes/catalogos.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.join(__dirname, "../../frontend");

export const app = express();

app.use(helmet());

app.use(
  cors({
    origin: config.corsOrigins.length ? config.corsOrigins : false,
  }),
);

app.use(express.json({ limit: "10kb" }));

const limiteAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demasiadas solicitudes, intenta más tarde" },
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use("/api/docentes", limiteAuth, docentes);
app.use("/api/estudiantes", limiteAuth, estudiantes);
app.use("/api/grupos", grupos);
app.use("/api/partidas", partidas);
app.use("/api/panel", panel);
app.use("/api", catalogos);

app.use("/api", (_req, res) =>
  res.status(404).json({ error: "Ruta no encontrada" }),
);

app.use("/frontend", express.static(FRONTEND_DIR));

app.use((_req, res) => res.status(404).send("Página no encontrada"));

app.use(errorHandler);
