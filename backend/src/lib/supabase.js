import { createClient } from "@supabase/supabase-js";
import { config } from "../config.js";

const opts = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

export const supabaseAdmin = createClient(
  config.supabaseUrl,
  config.supabaseServiceKey,
  opts,
);

export const crearClienteAnon = () =>
  createClient(config.supabaseUrl, config.supabaseAnonKey, opts);
