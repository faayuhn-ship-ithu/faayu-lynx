import dani from './assets/dani.jpg';
import kevin from './assets/kevin.jpg';
import josue from './assets/josue.jpg';
import mariela from './assets/mariela.jpg';
import lesly from './assets/lesly.jpg';
import daniLive from './assets/dani_live.jpg';

export const fotos = { dani, kevin, josue, mariela, lesly, daniLive };


// Tipos de tarjeta que el asistente puede mostrar debajo de su respuesta.
export type Tarjeta =
  | { tipo: 'personas' }
  | { tipo: 'ideas' }
  | { tipo: 'regalos' }
  | { tipo: 'live' };

export type Msg =
  | { de: 'yo'; texto: string }
  | { de: 'asis'; texto: string; tarjeta?: Tarjeta };

export const sugerencias = [
  '¿Quién me escribió hoy?',
  'Ideas para mi próximo reel',
  '¿Cuántos regalos me dieron ayer?',
  'Abrime el live de Daniela',
];

// Respuestas de ejemplo (en la app real las da el servidor del asistente).
export function responder(q: string): Msg {
  const t = q.toLowerCase();
  if (t.includes('escrib') || t.includes('mensaje'))
    return {
      de: 'asis',
      texto: 'Hoy te escribieron 3 personas. Daniela te preguntó por el live, Kevin te mandó un audio y Josué quiere saber cuánto cobrás por las fotos.',
      tarjeta: { tipo: 'personas' },
    };
  if (t.includes('reel') || t.includes('idea'))
    return {
      de: 'asis',
      texto: 'Va pues, aquí van 3 ideas que le gustan a tu gente:',
      tarjeta: { tipo: 'ideas' },
    };
  if (t.includes('regal') || t.includes('gan'))
    return {
      de: 'asis',
      texto: 'Ayer en tu live te mandaron 1,240 monedas en regalos. La que más te regaló fue Daniela.',
      tarjeta: { tipo: 'regalos' },
    };
  if (t.includes('live') || t.includes('daniela'))
    return {
      de: 'asis',
      texto: 'Daniela está en vivo ahorita con 86 personas. ¿Te lo abro?',
      tarjeta: { tipo: 'live' },
    };
  return {
    de: 'asis',
    texto: 'Eso todavía no lo sé hacer. Por ahora te ayudo con tus mensajes, tus lives, tus regalos e ideas para tus reels.',
  };
}

export const chats = [
  { foto: dani, nombre: 'Daniela Reyes', texto: '¿A qué hora es tu live hoy? 😍', hora: '10:42', nuevos: 2 },
  { foto: kevin, nombre: 'Kevin Mejía', texto: 'Audio · 0:14', hora: '9:15', nuevos: 1 },
  { foto: josue, nombre: 'Josué Martínez', texto: '¿Cuánto cobrás por una sesión de fotos?', hora: '8:03', nuevos: 1 },
  { foto: mariela, nombre: 'Mariela Cruz', texto: 'Jajaja ya vi tu reel, quedó bien chulo', hora: 'Ayer', nuevos: 0 },
];

export const voces = [
  { id: 'valeria', nombre: 'Valeria', como: 'Cálida y tranquila' },
  { id: 'sofia', nombre: 'Sofía', como: 'Alegre, con energía' },
  { id: 'diego', nombre: 'Diego', como: 'Voz de hombre, serena' },
  { id: 'mateo', nombre: 'Mateo', como: 'Voz de hombre, juvenil' },
];

export const recuerdos = [
  'Tus lives son de lunes a viernes a las 7:00 p. m.',
  'Te gusta grabar tus reels en la mañana',
  'Cobrás L 450 por una sesión de fotos',
  'Tu mejor amiga en Faayu es Daniela',
];
