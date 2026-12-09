import "dotenv/config";

const env = process.env;
const pick = (...names) => names.map((n) => env[n]).find(Boolean);

const supabaseUrl = pick("SUPABASE_URL");
const supabaseAnonKey = pick("SUPABASE_PUBLISHABLE_KEY", "SUPABASE_ANON_KEY");
const supabaseServiceKey = pick(
  "SUPABASE_SECRET_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
);
const jwtSecret = env.JWT_SECRET;

const faltan = [
  !supabaseUrl && "SUPABASE_URL",
  !supabaseAnonKey && "SUPABASE_PUBLISHABLE_KEY",
  !supabaseServiceKey && "SUPABASE_SECRET_KEY",
  !jwtSecret && "JWT_SECRET",
].filter(Boolean);
if (faltan.length)
  throw new Error(`Faltan variables de entorno: ${faltan.join(", ")}`);
if (jwtSecret.length < 32)
  throw new Error("JWT_SECRET debe tener al menos 32 caracteres");

const isProd = env.NODE_ENV === "production";

const DEV_ORIGINS = [
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  "http://localhost:5173",
  "http://localhost:8080",
  "http://localhost:3000",
];
const origenesConfigurados = (env.CORS_ORIGINS || "")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

export const config = {
  isProd,
  port: Number(env.PORT) || 3000,
  corsOrigins: origenesConfigurados.length
    ? origenesConfigurados
    : isProd
      ? []
      : DEV_ORIGINS,
  supabaseUrl,
  supabaseAnonKey,
  supabaseServiceKey,
  jwtSecret,
  jwtIssuer: "juegos-educativos",
  estudianteTokenTtl: "3h",
  maxIntentosFallidos: 5,
  minutosBloqueo: 5,

  maxRespuestasPorPartida: 50,
  puntos: {
    porAcierto: 10,
    multiplicadorNivel: {
      inicial: 1,
      basico: 1.25,
      intermedio: 1.5,
      avanzado: 2,
    },
    bonoPerfecto: 0.2,
    minPreguntasBono: 3,
  },
};
