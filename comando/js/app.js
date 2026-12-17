// Comando Catracho · página que sostiene el juego: cámara, giroscopio, motor 3D y las pantallas en Lynx encima.
import { crearSonido } from './sonido.js?v=1797550285';

const $ = (id) => document.getElementById(id);
const video = $('video');
const GUARDA = 'faayu-comando';
const guardado = (() => { try { return JSON.parse(localStorage.getItem(GUARDA) || '{}'); } catch { return {}; } })();
const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify(guardado)); } catch { /* sin espacio */ } };

let lv = null;
const enviarALynx = (nombre, datos) => { try { lv?.sendGlobalEvent(nombre, [datos]); } catch { /* aún no carga */ } };

// ?debug: muestra errores en pantalla para revisar en el teléfono
const DEBUG = location.search.includes('debug');
const notas = [];
function nota(t) {
  if (!DEBUG) return;
  notas.push(String(t)); let el = $('debug');
  if (!el) { el = document.createElement('pre'); el.id = 'debug'; el.style.cssText = 'position:fixed;left:0;bottom:0;z-index:99;margin:0;max-height:40vh;overflow:auto;background:rgba(0,0,0,.75);color:#fff;font:11px monospace;padding:6px;pointer-events:none'; document.body.appendChild(el); }
  el.textContent = notas.slice(-14).join('\n');
}
addEventListener('error', (e) => nota('error: ' + (e.message || e)));
addEventListener('unhandledrejection', (e) => nota('promesa: ' + (e.reason?.message || e.reason)));

const sonido = crearSonido();
let motor = null;
async function cargarMotor() {
 try {
  const { crearMotor } = await import('./motor.js?v=1797550285');
  motor = crearMotor({
    lienzo: $('lienzo'),
    capa: $('capa'),
    sonido,
    enviar(nombre, datos) {
      if (nombre === 'fin' && datos.puntos > (guardado.record || 0)) { guardado.record = datos.puntos; guardar(); }
      enviarALynx(nombre, datos);
    },
  });
  if (preparado) { if (preparado.giro) motor.activarGiro(); motor.verCuarto(!preparado.camara); }
  nota('motor listo');
 } catch (err) {
  nota('motor: ' + err.message);
 }
}
const accion = (n, d) => {
  if (motor) motor.accion(n, d);
  else if (n === 'empezar') enviarALynx('aviso', { texto: 'Este teléfono no pudo abrir el 3D', grande: true });
};

// ───── permisos: tienen que pedirse dentro de un toque del jugador ─────
let armado = false, preparado = null;
async function pedirPermisos() {
  sonido.iniciar();
  let giro = false, camara = false;
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      giro = (await DeviceOrientationEvent.requestPermission()) === 'granted';
    } else {
      giro = typeof DeviceOrientationEvent !== 'undefined' && matchMedia('(pointer: coarse)').matches;
    }
  } catch { giro = false; }
  try {
    const el = document.documentElement;
    if (matchMedia('(pointer: coarse)').matches && el.requestFullscreen && !document.fullscreenElement) {
      await el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
      await screen.orientation?.lock?.('landscape').catch(() => {});
    }
  } catch { /* iPhone no deja */ }
  try {
    const flujo = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
    });
    video.srcObject = flujo;
    await video.play().catch(() => {});
    video.classList.add('prendida');
    camara = true;
  } catch { camara = false; }
  if (giro) motor?.activarGiro();
  motor?.verCuarto(!camara);
  preparado = { camara, giro };
  enviarALynx('listo', preparado);
}
function armarPermisos() {
  if (armado || preparado) { if (preparado) enviarALynx('listo', preparado); return; }
  armado = true;
  const alTocar = () => {
    document.removeEventListener('click', alTocar, true);
    document.removeEventListener('touchend', alTocar, true);
    pedirPermisos();
  };
  document.addEventListener('click', alTocar, true);
  document.addEventListener('touchend', alTocar, true);
}

// ───── lo que piden las pantallas de Lynx ─────
function alPedir(n, d) {
  switch (n) {
    case 'pantalla':
      document.body.classList.toggle('jugando', d.p === 'juego');
      if (d.p === 'preparar') armarPermisos();
      break;
    case 'guardarArma': guardado.arma = d.arma; guardar(); break;
    case 'salirJuego': location.href = '../'; break;
    case 'publicar': {
      const texto = `Bajé ${d.bajas} drones y saqué ${d.puntos} puntos en Comando Catracho. ¿Me ganás?`;
      if (navigator.share) navigator.share({ title: 'Comando Catracho', text: texto, url: location.href }).catch(() => {});
      break;
    }
    case 'empezar':
      document.body.classList.add('jugando');
      accion('empezar', d);
      break;
    case 'salir':
      document.body.classList.remove('jugando');
      accion('salir', d);
      break;
    default: accion(n, d);
  }
}

// ───── computadora: teclado y mouse para probar ─────
const teclas = { ' ': 'gatillo', r: 'recargar', g: 'granada', q: 'cambiarArma', e: 'agarrar', z: 'mira', c: 'centrar' };
addEventListener('keydown', (ev) => {
  if (!document.body.classList.contains('jugando') || ev.repeat) return;
  const k = ev.key.toLowerCase();
  if (k === ' ') { ev.preventDefault(); accion('gatillo', { on: true }); }
  else if (k === 'escape') { accion('pausa', {}); enviarALynx('pausar', {}); }
  else if (teclas[k]) accion(teclas[k], {});
});
addEventListener('keyup', (ev) => { if (ev.key === ' ') accion('gatillo', { on: false }); });
let raton = null;
addEventListener('mousedown', (ev) => { if (ev.button === 2) raton = { x: ev.clientX, y: ev.clientY }; });
addEventListener('mousemove', (ev) => {
  if (!raton) return;
  accion('mirar', { dx: ev.clientX - raton.x, dy: ev.clientY - raton.y });
  raton = { x: ev.clientX, y: ev.clientY };
});
addEventListener('mouseup', () => { raton = null; });
addEventListener('contextmenu', (ev) => ev.preventDefault());

// si se va de la app, pausa
document.addEventListener('visibilitychange', () => {
  if (document.hidden && document.body.classList.contains('jugando')) { accion('pausa', {}); enviarALynx('pausar', {}); }
});

// ───── arranca Lynx encima ─────
async function arrancar() {
  let config = { juegoEncendido: true, modoAmigos: false };
  try { config = { ...config, ...(await (await fetch('./config.json', { cache: 'no-store' })).json()) }; } catch { /* usa lo de fábrica */ }
  await customElements.whenDefined('lynx-view');
  const puente = URL.createObjectURL(new Blob([
    'export default function (NativeModules, NativeModulesCall) { return { accion(n, j) { NativeModulesCall("accion", { n, j }); } }; }',
  ], { type: 'text/javascript' }));
  lv = document.createElement('lynx-view');
  lv.initData = { ...config, record: guardado.record || 0, arma: guardado.arma || 'rifle' };
  lv.nativeModulesMap = { JuegoPuente: puente };
  lv.onNativeModulesCall = (nombre, datos) => {
    if (nombre !== 'accion') return;
    let d = {};
    try { d = JSON.parse(datos.j || '{}'); } catch { /* vacío */ }
    alPedir(datos.n, d);
  };
  lv.setAttribute('url', './comando.web.bundle?v=1797550285');
  nota('lynx creado');
  lv.style.cssText = location.search.includes('tel')
    ? 'height:390px;width:844px;display:block;position:fixed;left:0;top:0;z-index:3;background:transparent;outline:1px solid #E5262E'
    : 'height:100vh;width:100vw;display:block;position:fixed;inset:0;z-index:3;background:transparent';
  document.body.appendChild(lv);
}
arrancar().catch((e) => nota('arrancar: ' + e.message));
cargarMotor();
