import { config } from "../config.js";

const normalizar = (s) =>
  String(s ?? "")
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
const ES_NUMERO = /^-?\d+([.,]\d+)?$/;

export function esRespuestaCorrecta(dada, correcta) {
  const a = normalizar(dada);
  const b = normalizar(correcta);
  if (a === "" || b === "") return false;
  if (ES_NUMERO.test(a) && ES_NUMERO.test(b)) {
    return Number(a.replace(",", ".")) === Number(b.replace(",", "."));
  }
  return a === b;
}

export function calcularPuntos({ aciertos, total, nivelCodigo }) {
  if (!total || !aciertos) return 0;
  const { porAcierto, multiplicadorNivel, bonoPerfecto, minPreguntasBono } =
    config.puntos;
  let puntos = aciertos * porAcierto * (multiplicadorNivel[nivelCodigo] ?? 1);
  if (aciertos === total && total >= minPreguntasBono)
    puntos *= 1 + bonoPerfecto;
  return Math.round(puntos);
}
