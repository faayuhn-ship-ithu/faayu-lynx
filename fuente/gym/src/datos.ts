// Faayu · Gym — datos, cálculos y ejemplo de Lesly
import { ej } from './catalogo.js';
import portada from './assets/fotos/portada.jpg';
import lesly_gym from './assets/fotos/lesly_gym.jpg';
import lesly_espejo from './assets/fotos/lesly_espejo.jpg';

export type EjRutina = { id: string; series: number; reps: number };
export type Rutina = { id: string; nombre: string; ejercicios: EjRutina[] };
export type SerieHecha = { kg: number; reps: number; tipo: 'C' | 'N' };
export type Entreno = { id: string; fecha: number; rutina: string; nombre: string; min: number; ejercicios: { id: string; series: SerieHecha[] }[] };
export type Ajustes = { quien: 'todos' | 'seguidores' | 'yo'; racha: boolean; rutinas: boolean; medallas: boolean; fotos: boolean; unidad: 'kg' | 'lb'; descanso: number; sonido: boolean };
export type Foto = { src: string; fecha: number; ejemplo?: boolean };
export type Estado = { rutinas: Rutina[]; entrenos: Entreno[]; ajustes: Ajustes; fotos: Foto[] };

const DIA = 86400000;

export const AJUSTES_BASE: Ajustes = { quien: 'todos', racha: true, rutinas: true, medallas: true, fotos: false, unidad: 'kg', descanso: 90, sonido: true };

const RUTINAS_LESLY: Rutina[] = [
  { id: 'pierna', nombre: 'Pierna y glúteo', ejercicios: [
    { id: 'squat', series: 4, reps: 10 }, { id: 'hip-thrust', series: 4, reps: 10 }, { id: 'romanian-deadlift', series: 3, reps: 10 },
    { id: 'leg-press', series: 3, reps: 12 }, { id: 'bulgarian-split-squat', series: 3, reps: 10 }] },
  { id: 'espalda', nombre: 'Espalda y bíceps', ejercicios: [
    { id: 'lat-pulldown', series: 4, reps: 10 }, { id: 'barbell-row', series: 3, reps: 10 }, { id: 'dumbbell-bent-over-row', series: 3, reps: 10 },
    { id: 'face-pull', series: 3, reps: 12 }, { id: 'bicep-curl', series: 3, reps: 12 }, { id: 'hammer-curl', series: 3, reps: 12 }] },
  { id: 'pecho', nombre: 'Pecho y hombro', ejercicios: [
    { id: 'bench-press', series: 4, reps: 10 }, { id: 'incline-bench-press', series: 3, reps: 10 }, { id: 'dumbbell-fly', series: 3, reps: 12 },
    { id: 'arnold-press', series: 3, reps: 10 }, { id: 'lateral-raise', series: 3, reps: 12 }] },
];
// peso con el que empezó → peso de hoy
const PESOS: Record<string, [number, number]> = {
  squat: [65, 85], 'hip-thrust': [60, 80], 'romanian-deadlift': [50, 65], 'leg-press': [120, 160], 'bulgarian-split-squat': [10, 16],
  'lat-pulldown': [35, 45], 'barbell-row': [30, 40], 'dumbbell-bent-over-row': [12, 16], 'face-pull': [15, 20], 'bicep-curl': [8, 10], 'hammer-curl': [8, 10],
  'bench-press': [30, 40], 'incline-bench-press': [25, 32.5], 'dumbbell-fly': [6, 8], 'arnold-press': [8, 10], 'lateral-raise': [4, 6],
};
export const redondear = (kg: number) => Math.round(kg / 2.5) * 2.5;

export function lunes(t: number) {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  const wd = (d.getDay() + 6) % 7; // 0 = lunes
  d.setDate(d.getDate() - wd);
  return d.getTime();
}

export function ejemplo(): Estado {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const entrenos: Entreno[] = [];
  let k = 0;
  for (let atras = 56; atras >= 1; atras--) {
    const dia = new Date(hoy); dia.setDate(hoy.getDate() - atras);
    const wd = (dia.getDay() + 6) % 7;
    if (!(wd === 0 || wd === 1 || wd === 3 || (wd === 5 && atras % 2 === 0))) continue;
    const r = RUTINAS_LESLY[k % 3]!; k++;
    const avance = 1 - atras / 56;
    const hora = k === 5 ? 6 : 17 + (k % 3);
    const fecha = new Date(dia).setHours(hora, 10, 0, 0);
    entrenos.push({
      id: 'e' + fecha, fecha, rutina: r.id, nombre: r.nombre, min: 45 + (k % 4) * 4,
      ejercicios: r.ejercicios.map((e) => {
        const [a, b] = PESOS[e.id] ?? [10, 12];
        const top = redondear(a + (b - a) * avance);
        const series: SerieHecha[] = [{ kg: redondear(top * 0.6), reps: 12, tipo: 'C' }];
        for (let s = 0; s < e.series; s++) series.push({ kg: s === 0 ? redondear(top * 0.9) : top, reps: s === e.series - 1 ? e.reps - 2 : e.reps, tipo: 'N' });
        return { id: e.id, series };
      }),
    });
  }
  const fotos: Foto[] = [
    { src: portada, fecha: hoy.getTime() - 56 * DIA, ejemplo: true },
    { src: lesly_gym, fecha: hoy.getTime() - 28 * DIA, ejemplo: true },
    { src: lesly_espejo, fecha: hoy.getTime() - 1 * DIA, ejemplo: true },
  ];
  return { rutinas: RUTINAS_LESLY, entrenos, ajustes: { ...AJUSTES_BASE }, fotos };
}

// ───── cálculos ─────
export const e1rm = (kg: number, reps: number) => kg * (1 + reps / 30);
export const volumenDe = (e: Entreno) => e.ejercicios.reduce((s, x) => s + x.series.reduce((a, y) => a + y.kg * y.reps, 0), 0);
export const seriesDe = (e: Entreno) => e.ejercicios.reduce((s, x) => s + x.series.length, 0);

export function recordDe(entrenos: Entreno[], id: string, antesDe = Infinity) {
  let max = 0, fecha = 0;
  for (const e of entrenos) if (e.fecha < antesDe) for (const x of e.ejercicios) if (x.id === id) for (const s of x.series) if (s.kg > max) { max = s.kg; fecha = e.fecha; }
  return { max, fecha };
}

export function ultimaVez(entrenos: Entreno[], id: string): SerieHecha[] {
  for (let i = entrenos.length - 1; i >= 0; i--) {
    const x = entrenos[i]!.ejercicios.find((y) => y.id === id);
    if (x) return x.series;
  }
  return [];
}

export function semanasSeguidas(entrenos: Entreno[], ahora = Date.now()) {
  const semanas = new Set(entrenos.map((e) => lunes(e.fecha)));
  let w = lunes(ahora);
  const antes = (t: number) => lunes(t - 3 * DIA);
  if (!semanas.has(w)) w = antes(w);
  let n = 0;
  while (semanas.has(w)) { n++; w = antes(w); }
  return n;
}

export function diasEstaSemana(entrenos: Entreno[], ahora = Date.now()) {
  const l = lunes(ahora);
  const s = new Set<number>();
  for (const e of entrenos) if (lunes(e.fecha) === l) s.add((new Date(e.fecha).getDay() + 6) % 7);
  return s;
}

export function hoyToca(est: Estado): Rutina | undefined {
  if (!est.rutinas.length) return undefined;
  const ult = est.entrenos[est.entrenos.length - 1];
  if (!ult) return est.rutinas[0];
  const i = est.rutinas.findIndex((r) => r.id === ult.rutina);
  return est.rutinas[(i + 1) % est.rutinas.length];
}

export const duracionRutina = (r: Rutina) => Math.round(r.ejercicios.reduce((s, e) => s + e.series * 2.6 + 1.5, 0) / 5) * 5;

// Fuerza máxima estimada por semana (8 semanas)
export function fuerzaPorSemana(entrenos: Entreno[], id: string, ahora = Date.now()) {
  const l = lunes(ahora);
  const out: { semana: number; valor: number }[] = [];
  for (let w = 7; w >= 0; w--) {
    const ini = lunes(l - w * 7 * DIA + 3 * DIA);
    let mx = 0;
    for (const e of entrenos) if (lunes(e.fecha) === ini)
      for (const x of e.ejercicios) if (x.id === id) for (const s of x.series) if (s.tipo === 'N') mx = Math.max(mx, e1rm(s.kg, s.reps));
    out.push({ semana: ini, valor: Math.round(mx) });
  }
  return out;
}

export function ejerciciosHechos(entrenos: Entreno[]) {
  const c = new Map<string, number>();
  for (const e of entrenos) for (const x of e.ejercicios) c.set(x.id, (c.get(x.id) ?? 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

// ───── medallas ─────
export type Medalla = { id: string; nombre: string; como: string; color: 'roja' | 'negra' | 'dorada'; meta: number; valor: (s: Resumen) => number };
type Resumen = { entrenos: number; volumen: number; racha: number; records: number; madrugadas: number; pierna: number };
export const MEDALLAS: Medalla[] = [
  { id: 'primer', nombre: 'Primer entreno', como: 'Terminá tu primer entreno', color: 'roja', meta: 1, valor: (s) => s.entrenos },
  { id: 'cinco', nombre: 'Cinco entrenos', como: 'Terminá 5 entrenos', color: 'roja', meta: 5, valor: (s) => s.entrenos },
  { id: 'racha2', nombre: 'Racha de 2 semanas', como: 'Entrená 2 semanas seguidas', color: 'roja', meta: 2, valor: (s) => s.racha },
  { id: 'record', nombre: 'Récord nuevo', como: 'Levantá más que tu récord', color: 'dorada', meta: 1, valor: (s) => s.records },
  { id: 'ton1', nombre: '1 tonelada', como: 'Levantá 1,000 kg en total', color: 'negra', meta: 1000, valor: (s) => s.volumen },
  { id: 'madru', nombre: 'Madrugadora', como: 'Entrená antes de las 7 a. m.', color: 'dorada', meta: 1, valor: (s) => s.madrugadas },
  { id: 'racha6', nombre: 'Racha de 6 semanas', como: 'Entrená 6 semanas seguidas', color: 'negra', meta: 6, valor: (s) => s.racha },
  { id: 'pierna', nombre: 'Pierna de acero', como: '8 entrenos de pierna', color: 'negra', meta: 8, valor: (s) => s.pierna },
  { id: 'ton10', nombre: '10 toneladas', como: 'Levantá 10,000 kg en total', color: 'negra', meta: 10000, valor: (s) => s.volumen },
  { id: 'veinti5', nombre: '25 entrenos', como: 'Terminá 25 entrenos', color: 'dorada', meta: 25, valor: (s) => s.entrenos },
  { id: 'cincuenta', nombre: '50 entrenos', como: 'Terminá 50 entrenos', color: 'dorada', meta: 50, valor: (s) => s.entrenos },
  { id: 'racha12', nombre: 'Racha de 12 semanas', como: 'Entrená 12 semanas seguidas', color: 'roja', meta: 12, valor: (s) => s.racha },
  { id: 'ton100', nombre: '100 toneladas', como: 'Levantá 100,000 kg en total', color: 'negra', meta: 100000, valor: (s) => s.volumen },
  { id: 'cien', nombre: '100 entrenos', como: 'Terminá 100 entrenos', color: 'roja', meta: 100, valor: (s) => s.entrenos },
  { id: 'ton500', nombre: '500 toneladas', como: 'Levantá 500,000 kg en total', color: 'dorada', meta: 500000, valor: (s) => s.volumen },
];

// Repasa el historial en orden y anota cuándo ganó cada medalla
export function medallas(entrenos: Entreno[]) {
  const orden = [...entrenos].sort((a, b) => a.fecha - b.fecha);
  const s: Resumen = { entrenos: 0, volumen: 0, racha: 0, records: 0, madrugadas: 0, pierna: 0 };
  const ganada: Record<string, number> = {};
  const maximos = new Map<string, number>();
  const hechos: Entreno[] = [];
  for (const e of orden) {
    s.entrenos++; s.volumen += volumenDe(e);
    if (new Date(e.fecha).getHours() < 7) s.madrugadas++;
    if (e.ejercicios.some((x) => x.id === 'squat' || x.id === 'leg-press' || ej(x.id)?.musculo === 'Pierna')) s.pierna++;
    for (const x of e.ejercicios) {
      const mx = Math.max(...x.series.map((y) => y.kg));
      const antes = maximos.get(x.id);
      if (antes !== undefined && mx > antes) s.records++;
      maximos.set(x.id, Math.max(antes ?? 0, mx));
    }
    hechos.push(e);
    s.racha = semanasSeguidas(hechos, e.fecha);
    for (const m of MEDALLAS) if (!ganada[m.id] && m.valor(s) >= m.meta) ganada[m.id] = e.fecha;
  }
  s.racha = semanasSeguidas(orden);
  return { lista: MEDALLAS.map((m) => ({ ...m, fecha: ganada[m.id] ?? 0, actual: Math.min(m.valor(s), m.meta) })), resumen: s };
}

// ───── formatos ─────
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const fechaCorta = (t: number) => { const d = new Date(t); return `${d.getDate()} ${MESES[d.getMonth()]}`; };
export const nombreDia = (t: number) => DIAS[new Date(t).getDay()]!;
export const mesCorto = (t: number) => MESES[new Date(t).getMonth()]!;
export function cuando(t: number) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const d = Math.round((hoy.getTime() - new Date(t).setHours(0, 0, 0, 0)) / DIA);
  if (d <= 0) return 'hoy';
  if (d === 1) return 'ayer';
  if (d < 7) return `el ${nombreDia(t)}`;
  return fechaCorta(t);
}
export const miles = (n: number) => Math.round(n).toLocaleString('en-US');
export const peso = (kg: number, u: 'kg' | 'lb') => {
  if (u === 'lb') return `${Math.round(kg * 2.20462)} lb`;
  return `${Number.isInteger(kg) ? kg : kg.toFixed(1)} kg`;
};
export const reloj = (seg: number) => { const s = Math.max(0, Math.round(seg)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
