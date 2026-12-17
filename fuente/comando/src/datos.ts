import pistola from './assets/fotos/pistola.png';
import rifle from './assets/fotos/rifle.png';
import escopeta from './assets/fotos/escopeta.png';
import francotirador from './assets/fotos/francotirador.png';
import avispa from './assets/fotos/avispa.png';
import centinela from './assets/fotos/centinela.png';
import halcon from './assets/fotos/halcon.png';
import granada from './assets/fotos/granada.png';
import caja from './assets/fotos/caja.png';

export const fotos = { pistola, rifle, escopeta, francotirador, avispa, centinela, halcon, granada, caja };

export type IdArma = 'pistola' | 'rifle' | 'escopeta' | 'francotirador';
export type Arma = {
  id: IdArma; nombre: string; tipo: string; nota: string;
  danio: number; cadencia: number; alcance: number; cargador: number;
};

// Valores de 0 a 1 para las barritas (los números reales viven en el motor)
export const ARMAS: Arma[] = [
  { id: 'rifle', nombre: 'Lempira R', tipo: 'Rifle', nota: 'Dispara seguido mientras dejás apretado. El más parejo.', danio: 0.45, cadencia: 1, alcance: 0.7, cargador: 1 },
  { id: 'escopeta', nombre: 'Ceiba 12', tipo: 'Escopeta', nota: 'De cerca bota drones de un solo tiro. De lejos pierde fuerza.', danio: 1, cadencia: 0.3, alcance: 0.25, cargador: 0.2 },
  { id: 'francotirador', nombre: 'Pico Bonito', tipo: 'Francotirador', nota: 'Con mira. Un tiro bien puesto bota casi cualquier dron.', danio: 0.95, cadencia: 0.12, alcance: 1, cargador: 0.17 },
];
export const PISTOLA: Arma = { id: 'pistola', nombre: 'Catracha 9', tipo: 'Pistola', nota: 'Siempre va con vos. Balas sin fin.', danio: 0.3, cadencia: 0.35, alcance: 0.45, cargador: 0.4 };

export const ENEMIGOS = [
  { id: 'avispa', nombre: 'Avispa', nota: 'Chiquito y rápido. Llega en grupo.', foto: avispa },
  { id: 'centinela', nombre: 'Centinela', nota: 'Más grande, dispara ráfagas de tres.', foto: centinela },
  { id: 'halcon', nombre: 'El Halcón', nota: 'El jefe. Pegale al núcleo rojo de abajo.', foto: halcon },
];

export type Estado = {
  vida: number; arma: IdArma; nombreArma: string; cargador: number; max: number; reserva: number;
  recargando: boolean; granadas: number; oleada: number; oleadas: number; titulo: string; quedan: number;
  puntos: number; jefe: { nombre: string; vida: number; max: number } | null; zoom: boolean; puedeZoom: boolean;
  caja: boolean; dosArmas: boolean; descanso: number;
};
export type Fin = { gano: boolean; puntos: number; bajas: number; precision: number; tiempo: number; xp: number; oleada: number };

export const ESTADO0: Estado = {
  vida: 100, arma: 'rifle', nombreArma: 'Lempira R', cargador: 30, max: 30, reserva: 150, recargando: false, granadas: 2,
  oleada: 1, oleadas: 3, titulo: 'Oleada 1', quedan: 0, puntos: 0, jefe: null, zoom: false, puedeZoom: false,
  caja: false, dosArmas: true, descanso: 0,
};

export function miles(n: number) {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
export function reloj(s: number) {
  const m = Math.floor(s / 60), r = Math.round(s % 60);
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}
