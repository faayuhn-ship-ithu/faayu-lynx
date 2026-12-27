// Combate en Casa · demo de prueba de Faayu.
// Solo: drones 3D del motor de Comando Catracho. Práctica y partida: la cámara detecta a la persona,
// le pone el traje encima y los teléfonos se hablan por un servidor de prueba (en la app final: LiveKit en el servidor de Faayu).
import { crearSonido } from '../../comando/js/sonido.js?v=2';

const $ = (id) => document.getElementById(id);
const body = document.body;
const video = $('video');
const sonido = crearSonido();
const ahora = () => performance.now();
const az = (a, b) => a + Math.random() * (b - a);

const ARMAS = {
  vibora: { nombre: 'Víbora', motor: 'pistola', son: 'pistola', danio: 20, cabeza: 40, cad: 3.2, auto: false, carg: 12, recarga: 1.1 },
  rayo: { nombre: 'Rayo', motor: 'rifle', son: 'rifle', danio: 9, cabeza: 18, cad: 9, auto: true, carg: 30, recarga: 1.8 },
  trueno: { nombre: 'Trueno', motor: 'escopeta', son: 'escopeta', danio: 45, cabeza: 70, cad: 1.1, auto: false, carg: 6, recarga: 2.2 },
  aguila: { nombre: 'Águila', motor: 'francotirador', son: 'francotirador', danio: 70, cabeza: 100, cad: 0.8, auto: false, carg: 5, recarga: 2.4 },
};
const NOMBRE_MOTOR = { pistola: 'Víbora', rifle: 'Rayo', escopeta: 'Trueno', francotirador: 'Águila' };
const ID_DE_MOTOR = { pistola: 'vibora', rifle: 'rayo', escopeta: 'trueno', francotirador: 'aguila' };
const DURACION = 180000;
const GUARDA = 'faayu-combate';
const guardado = (() => { try { return JSON.parse(localStorage.getItem(GUARDA) || '{}'); } catch { return {}; } })();
const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify(guardado)); } catch { /* sin espacio */ } };

let armaId = guardado.arma && ARMAS[guardado.arma] ? guardado.arma : 'vibora';
let modoJuego = null; // 'solo' | 'practica' | 'red'

// ───────── pantallas ─────────
function ver(id) {
  ['inicio', 'sala', 'fin'].forEach((p) => $(p).classList.toggle('oculto', p !== id));
  body.classList.toggle('jugando', id === null);
}
$('nombre').value = guardado.nombre || '';
// iPhone en Safari (no instalado): explica cómo ponerlo en pantalla completa
if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) $('notaIphone').style.display = 'block';
const qsCodigo = new URLSearchParams(location.search).get('codigo');
if (qsCodigo) $('codigoIn').value = qsCodigo.toUpperCase().slice(0, 4);
function miNombre() {
  const n = ($('nombre').value || '').trim().slice(0, 14) || 'Jugador';
  guardado.nombre = n; guardar(); return n;
}
document.querySelectorAll('#armas .chip').forEach((b) => {
  b.classList.toggle('si', b.dataset.arma === armaId);
  b.onclick = () => {
    armaId = b.dataset.arma; guardado.arma = armaId; guardar();
    document.querySelectorAll('#armas .chip').forEach((x) => x.classList.toggle('si', x === b));
  };
});

// ───────── avisos y feed ─────────
let avisoT = 0;
function aviso(texto, claro = false, ms = 2200) {
  const el = $('aviso');
  el.textContent = texto; el.classList.toggle('claro', claro); el.classList.remove('oculto'); el.style.opacity = 1;
  clearTimeout(avisoT); avisoT = setTimeout(() => { el.style.opacity = 0; setTimeout(() => el.classList.add('oculto'), 300); }, ms);
}
function feed(texto) {
  const f = $('feed'); const s = document.createElement('span');
  s.className = 'gl'; s.textContent = texto; f.prepend(s);
  while (f.children.length > 3) f.lastChild.remove();
  setTimeout(() => s.remove(), 4500);
}

// ───────── permisos (siempre dentro de un toque) ─────────
const conTiempo = (pr, ms) => Promise.race([pr, new Promise((_, no) => setTimeout(() => no(new Error('tiempo')), ms))]);
const DEBUG = location.search.includes('debug');
function nota(t) {
  if (!DEBUG) return;
  let el = document.getElementById('debug');
  if (!el) { el = document.createElement('pre'); el.id = 'debug'; el.style.cssText = 'position:fixed;left:0;top:0;z-index:99;margin:0;max-width:100vw;white-space:pre-wrap;background:rgba(0,0,0,.8);color:#fff;font:11px monospace;padding:6px;pointer-events:none'; document.body.appendChild(el); }
  el.textContent += t + '\n';
}
if (DEBUG) {
  addEventListener('error', (e) => nota('error: ' + e.message + ' ' + (e.filename || '') + ':' + (e.lineno || '')));
  addEventListener('unhandledrejection', (e) => nota('promesa: ' + (e.reason?.stack || e.reason?.message || e.reason)));
}
let permisos = null;
const giroData = { beta: 90, gamma: 0, hay: false };
async function pedirPermisos() {
  if (permisos) return permisos;
  sonido.iniciar();
  let giro = false, camara = false;
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      giro = (await conTiempo(DeviceOrientationEvent.requestPermission(), 20000)) === 'granted';
    } else giro = typeof DeviceOrientationEvent !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  } catch { giro = false; }
  if (giro) addEventListener('deviceorientation', (e) => { if (e.beta != null) { giroData.beta = e.beta; giroData.gamma = e.gamma; giroData.hay = true; } });
  try {
    const el = document.documentElement;
    if (matchMedia('(pointer: coarse)').matches && el.requestFullscreen && !document.fullscreenElement) {
      await conTiempo(el.requestFullscreen({ navigationUI: 'hide' }), 2000).catch(() => {});
      await conTiempo(screen.orientation?.lock?.('landscape') || Promise.resolve(), 2000).catch(() => {});
    }
  } catch { /* el iPhone no deja */ }
  try {
    const flujo = await conTiempo(navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }), 15000);
    video.srcObject = flujo; await video.play().catch(() => {}); camara = true;
  } catch { camara = false; }
  permisos = { giro, camara };
  if (!camara) aviso('Sin cámara: se juega en el cuarto de práctica', true, 3500);
  return permisos;
}
const mirandoPiso = () => giroData.hay && -Math.cos(giroData.beta * Math.PI / 180) * Math.cos(giroData.gamma * Math.PI / 180) < -0.6;

// ───────── HUD común ─────────
function ponerVida(v) {
  v = Math.max(0, Math.round(v));
  $('vidaNum').textContent = v;
  const b = $('vidaBarra'); b.style.width = v + '%'; b.style.background = v < 30 ? '#E5262E' : '#16803C';
}
function ponerBalas(n, max, nombre) { $('balasN').textContent = n; $('balasMax').textContent = '/ ' + max; $('armaNom').textContent = nombre; }
function ponerReloj(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  $('reloj').lastElementChild.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
let gatillo = false;
const alGatillo = (on) => (ev) => {
  ev.preventDefault(); gatillo = on;
  if (modoJuego === 'solo') motor?.accion('gatillo', { on });
  else if (on && modoJuego) disparar(ahora()); // el primer tiro sale al tocar, aunque el toque sea cortito
  if (!on) yaDisparo = false;
};
$('fuegoI').addEventListener('pointerdown', (ev) => {
  if (modoJuego === 'solo' && estadoSolo.puedeZoom) { ev.preventDefault(); ev.stopImmediatePropagation(); motor?.accion('mira'); }
});
['fuegoI', 'fuegoD'].forEach((id) => {
  const b = $(id);
  b.addEventListener('pointerdown', alGatillo(true));
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => b.addEventListener(t, alGatillo(false)));
});
$('bRecargar').onclick = () => {
  if (modoJuego === 'solo') motor?.accion(estadoSolo.caja ? 'agarrar' : 'recargar');
  else recargarPvp();
};
$('bPausa').onclick = () => { if (confirm('¿Salir de la partida?')) location.href = location.pathname; };
addEventListener('keydown', (e) => {
  if (!body.classList.contains('jugando') || e.repeat) return;
  if (e.key === ' ') { e.preventDefault(); alGatillo(true)(e); }
  if (e.key.toLowerCase() === 'r') $('bRecargar').onclick();
});
addEventListener('keyup', (e) => { if (e.key === ' ') alGatillo(false)(e); });

// ───────── ARMA EN MANO: manos y arma en primera persona ─────────
// Cada arma: imagen y dónde queda la boca del cañón (en % de la imagen) para el fogonazo.
const VISTA = { // boca: dónde está la punta del cañón en la imagen · ang: hacia dónde apunta el cañón (grados hacia arriba-izquierda) · lejos: qué tan lejos de la mira queda la punta
  vibora: { img: './img/mano-pistola.png', clase: '', boca: [0.005, 0.06], ang: 8, lejos: 0.12 },
  rayo: { img: './img/mano-rifle.png', clase: 'rifle', boca: [0.384, 0.088], ang: 27, lejos: 0.115 },
  trueno: { img: './img/mano-escopeta.png', clase: 'rifle', boca: [0.221, 0.065], ang: 11.5, lejos: 0.115 },
  aguila: { img: './img/mano-francotirador.png', clase: 'rifle', boca: [0.166, 0.061], ang: 18, lejos: 0.115 },
};
const vm = { retro: 0, vRetro: 0, sx: 0, sy: 0, ultB: null, ultG: null, baja: 0, flash: 0, t0: ahora() };
function ponerVista(id) {
  const v = VISTA[id] || VISTA.vibora, im = $('arma');
  if (!im.src.endsWith(v.img.slice(1))) im.src = v.img;
  im.className = v.clase;
  colocarVista();
}
// El arma se acomoda sola para que el cañón apunte justo a la mira del centro (ahí es donde pega la bala).
function colocarVista() {
  const v = VISTA[armaVista] || VISTA.vibora, im = $('arma');
  if (!im.naturalWidth) return;
  const Wv = innerWidth, Hv = innerHeight, asp = im.naturalWidth / im.naturalHeight;
  let w = v.clase ? Math.min(0.6 * Wv, 0.52 * Hv * asp) : Math.min(0.62 * Wv, 0.6 * Hv * asp);
  const th = v.ang * Math.PI / 180, d = v.lejos * Math.max(Wv, Hv * 1.6);
  const mx = Wv / 2 + d * Math.cos(th), my = Hv / 2 + d * Math.sin(th);
  // que la imagen siempre salga de la orilla de la pantalla (nunca se ve cortada)
  w = Math.max(w, (Wv + 6 - mx) / (1 - v.boca[0]), (Hv + 6 - my) / (1 - v.boca[1]) * asp);
  const h = w / asp;
  im.style.width = w + 'px'; im.style.height = h + 'px'; im.style.maxWidth = 'none'; im.style.maxHeight = 'none';
  im.style.left = (mx - v.boca[0] * w) + 'px'; im.style.top = (my - v.boca[1] * h) + 'px'; im.style.right = 'auto'; im.style.bottom = 'auto';
  vm.boca = { x: (mx / Wv) * 2 - 1, y: 1 - (my / Hv) * 2 };
  motor?.accion('boca', vm.boca);
}
$('arma').addEventListener('load', colocarVista); addEventListener('resize', colocarVista);
function retroceso() { vm.vRetro += 9; vm.flash = 1; }
function moverVista(dt, recargando) {
  // balanceo con el movimiento del teléfono
  if (giroData.hay) {
    if (vm.ultB != null) { vm.sx += (giroData.gamma - vm.ultG) * -0.4; vm.sy += (giroData.beta - vm.ultB) * 0.4; }
    vm.ultB = giroData.beta; vm.ultG = giroData.gamma;
  }
  vm.sx *= Math.pow(0.02, dt); vm.sy *= Math.pow(0.02, dt);
  vm.sx = Math.max(-7, Math.min(7, vm.sx)); vm.sy = Math.max(-6, Math.min(6, vm.sy));
  // retroceso con resorte
  vm.vRetro += (-vm.retro * 260 - vm.vRetro * 22) * dt; vm.retro += vm.vRetro * dt;
  vm.baja += ((recargando ? 1 : 0) - vm.baja) * Math.min(1, dt * 9);
  const t = (ahora() - vm.t0) / 1000, resp = Math.sin(t * 1.7) * 3;
  const r = vm.retro;
  $('arma').style.transform = `translate(${vm.sx + r * 6}px, ${vm.sy + resp + r * 14 + vm.baja * 180}px) rotate(${r * 2.2 + vm.baja * 14}deg)`;
  // fogonazo en la boca del cañón
  vm.flash = Math.max(0, vm.flash - dt * 14);
  const f = $('fogonazo');
  if (vm.flash > 0.02) {
    const im = $('arma'), rc = im.getBoundingClientRect(), v = VISTA[armaVista] || VISTA.vibora;
    f.style.left = (rc.left + rc.width * v.boca[0]) + 'px'; f.style.top = (rc.top + rc.height * v.boca[1]) + 'px';
    f.style.opacity = vm.flash; f.style.transform = `scale(${0.6 + vm.flash * 0.6}) rotate(${Math.random() * 360}deg)`;
  } else f.style.opacity = 0;
}
let armaVista = 'vibora';
let ultVista = ahora();
(function bucleVista(t) {
  requestAnimationFrame(bucleVista);
  const dt = Math.min(0.05, (t - ultVista) / 1000); ultVista = t;
  if (!body.classList.contains('jugando')) return;
  const recargando = modoJuego === 'solo' ? !!estadoSolo.recargando : P.recargando > 0;
  moverVista(dt, recargando);
})(ahora());

// ───────── SOLO: invasión con el motor 3D ─────────
let motor = null, estadoSolo = {}, soloInicio = 0, soloTimer = 0;
async function cargarMotor() {
  if (motor) return motor;
  const { crearMotor } = await import('./invasion.js?v=10');
  const sonidoMotor = { ...sonido, disparo: (a) => { retroceso(); sonido.disparo(a); } };
  motor = crearMotor({ lienzo: $('lienzo'), capa: $('capa'), sonido: sonidoMotor, enviar: alMotor });
  if (DEBUG) window.__motor = motor; if (vm.boca) motor.accion('boca', vm.boca);
  return motor;
}
function alMotor(n, d) {
  if (n === 'estado') {
    estadoSolo = d;
    ponerVida(d.vida);
    ponerBalas(d.recargando ? '…' : d.cargador, d.max, NOMBRE_MOTOR[d.arma] || d.nombreArma);
    const id = ID_DE_MOTOR[d.arma] || 'vibora'; if (id !== armaVista) { armaVista = id; ponerVista(id); }
    $('arma').style.visibility = d.zoom ? 'hidden' : '';
    $('fuegoI').classList.toggle('mira', !!d.puedeZoom);
    $('marcador').textContent = d.descanso ? `Siguiente oleada en ${d.descanso}` : `${d.titulo} · quedan ${d.quedan}`;
    $('jefe').classList.toggle('oculto', !d.jefe);
    if (d.jefe) { $('jefeNom').textContent = d.jefe.nombre; $('jefeBarra').style.width = (d.jefe.vida / d.jefe.max * 100) + '%'; }
    $('bRecargar').classList.toggle('prende', !!d.caja || (d.cargador === 0 && !d.recargando));
  } else if (n === 'aviso') aviso(d.texto, !d.grande);
  else if (n === 'fin') {
    clearInterval(soloTimer);
    if (d.puntos > (guardado.record || 0)) { guardado.record = d.puntos; guardar(); }
    mostrarFin({
      titulo: d.gano ? '¡Victoria!' : 'Derrota', rojo: d.gano,
      sub: d.gano ? `Sacaste a todos los invasores y al jefe · ${d.puntos} puntos` : `Llegaste a la oleada ${d.oleada} · ${d.puntos} puntos`,
      tabla: [{ nombre: miNombre(), team: 'r', bajas: d.bajas, extra: `${d.puntos} pts` }],
      stats: [[d.bajas, 'Bajas'], [d.precision + ' %', 'Puntería'], ['+' + d.xp, 'XP']],
      texto: `Saqué ${d.bajas} invasores y ${d.puntos} puntos en Combate en Casa de Faayu. ¿Me ganás?`,
    });
  }
}
async function empezarSolo() {
  modoJuego = 'solo';
  const p = await pedirPermisos();
  await cargarMotor().catch((e) => { aviso('Este teléfono no pudo abrir el 3D'); throw e; });
  if (p.giro) motor.activarGiro();
  motor.verCuarto(!p.camara);
  body.classList.add('modo-solo'); body.classList.remove('modo-red');
  ver(null);
  $('marcador').textContent = '';
  armaVista = armaId; ponerVista(armaId);
  motor.accion('empezar', { arma: ARMAS[armaId].motor });
  soloInicio = ahora(); clearInterval(soloTimer);
  soloTimer = setInterval(() => ponerReloj(ahora() - soloInicio), 500);
  if (!p.giro) aviso('Arrastrá el dedo en la pantalla para apuntar', true, 3500);
}
// sin giroscopio (compu): arrastrar para mirar
let arrastre = null;
addEventListener('pointerdown', (e) => { if (modoJuego === 'solo' && !permisos?.giro && e.target.tagName === 'CANVAS') arrastre = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => {
  if (!arrastre) return;
  motor?.accion('mirar', { dx: e.clientX - arrastre.x, dy: e.clientY - arrastre.y }); arrastre = { x: e.clientX, y: e.clientY };
});
addEventListener('pointerup', () => { arrastre = null; });

// ───────── CÁMARA + TRAJE (práctica y partida) ─────────
let landmarker = null, cargandoPose = null;
function cargarPose() {
  if (cargandoPose) return cargandoPose;
  cargandoPose = (async () => {
    const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
    const vision = await import(`${V}/vision_bundle.mjs`);
    const files = await vision.FilesetResolver.forVisionTasks(`${V}/wasm`);
    const opciones = (delegate) => ({
      baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', delegate },
      runningMode: 'VIDEO', numPoses: 3, minPoseDetectionConfidence: 0.7, minPosePresenceConfidence: 0.7, minTrackingConfidence: 0.6,
    });
    try { landmarker = await vision.PoseLandmarker.createFromOptions(files, opciones('GPU')); }
    catch { landmarker = await vision.PoseLandmarker.createFromOptions(files, opciones('CPU')); }
  })();
  return cargandoPose;
}

const lienzo = $('pvp'); const ctx = lienzo.getContext('2d');
let W = 0, H = 0, dpr = 1;
function medir() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; lienzo.width = W * dpr; lienzo.height = H * dpr; }
addEventListener('resize', medir); medir();

let poses = [], ultimaPose = 0, suaves = [];
// ?debug sin cámara: usa una foto de prueba para revisar el traje
let fotoPrueba = null;
function prepararFoto() {
  if (!DEBUG || permisos?.camara || fotoPrueba) return;
  fotoPrueba = new Image(); fotoPrueba.src = './img/prueba.jpg';
  fotoPrueba.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:cover;z-index:1';
  fotoPrueba.id = 'fotoPrueba'; document.body.appendChild(fotoPrueba);
}
function detectar(t) {
  const fuente = fotoPrueba && fotoPrueba.complete ? fotoPrueba : video;
  if (!landmarker || (fuente === video && video.readyState < 2) || t - ultimaPose < 45) return;
  ultimaPose = t;
  try {
    const r = landmarker.detectForVideo(fuente, t);
    const vw = fuente.videoWidth || fuente.naturalWidth, vh = fuente.videoHeight || fuente.naturalHeight; if (!vw) return;
    const s = Math.max(W / vw, H / vh), ox = (W - vw * s) / 2, oy = (H - vh * s) / 2;
    const nuevas = (r.landmarks || []).map((lm) => lm.map((p) => ({ x: ox + p.x * vw * s, y: oy + p.y * vh * s, v: p.visibility ?? 1 })));
    // suaviza contra la pose más cercana del cuadro anterior
    poses = nuevas.map((p) => {
      const c = p[11] && p[12] ? { x: (p[11].x + p[12].x) / 2, y: (p[11].y + p[12].y) / 2 } : p[0];
      let mejor = null, md = 1e9;
      for (const q of suaves) { const d = Math.hypot(q.c.x - c.x, q.c.y - c.y); if (d < md) { md = d; mejor = q; } }
      if (mejor && md < 160) return { c, p: p.map((pt, i) => ({ x: mejor.p[i].x * 0.45 + pt.x * 0.55, y: mejor.p[i].y * 0.45 + pt.y * 0.55, v: pt.v })) };
      return { c, p };
    });
    suaves = poses;
    if (DEBUG && t - (detectar.ultNota || 0) > 2000) { detectar.ultNota = t; nota(`personas: ${poses.length} · fuente ${vw}x${vh}`); }
  } catch (e) {
    if (DEBUG) {
      if (!detectar.fallo) { detectar.fallo = true; nota('detectar: ' + e.message + ' → uso una pose de muestra'); }
      // pose de muestra (persona parada al centro-izquierda) para revisar el traje sin cámara
      const N = [[.42,.30],[.43,.28],[.43,.28],[.44,.28],[.41,.28],[.41,.28],[.40,.28],[.455,.30],[.395,.30],[.43,.33],[.41,.33],
        [.47,.40],[.37,.40],[.49,.52],[.34,.52],[.50,.63],[.33,.62],[.5,.6],[.33,.6],[.5,.6],[.33,.6],[.5,.6],[.33,.6],
        [.455,.66],[.385,.66],[.46,.82],[.38,.82],[.465,.97],[.375,.97],[.46,.99],[.38,.99],[.47,1],[.37,1]];
      const bob = Math.sin(t / 500) * 6;
      poses = [{ c: { x: W * .42, y: H * .4 }, p: N.map(([x, y]) => ({ x: x * W, y: y * H + bob, v: 1 })) }];
    }
  }
}

const GRAFITO = '#2B2E34', GRAF2 = '#3A3E46', OSCURO = '#17191C';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const ve = (p, ...i) => i.every((k) => p[k] && p[k].v > 0.35);
// solo cuenta como persona si se ve bien: cara y hombros claros, tamaño razonable y hombros arriba de las caderas
function esPersona(p) {
  const claro = (k) => p[k] && p[k].v > 0.6;
  if (!claro(0) || !claro(11) || !claro(12)) return false;
  const sw = dist(p[11], p[12]);
  if (sw < Math.min(W, H) * 0.07) return false;
  const cad = [23, 24].filter((k) => p[k] && p[k].v > 0.5);
  if (cad.length && cad.some((k) => p[k].y < Math.min(p[11].y, p[12].y))) return false;
  if (p[0].y > Math.max(p[11].y, p[12].y) + sw * 0.2) return false; // la cabeza va arriba de los hombros
  return true;
}
function traje(p, color, nombre) {
  if (!esPersona(p)) return null;
  const sw = dist(p[11], p[12]);
  const formas = { cabeza: null, torso: null, miembros: [] };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // piernas y brazos: piezas de armadura con brillo
  const segs = [[23, 25, 0.44], [25, 27, 0.38], [24, 26, 0.44], [26, 28, 0.38], [11, 13, 0.36], [13, 15, 0.32], [12, 14, 0.36], [14, 16, 0.32]];
  for (const [a, b, g] of segs) {
    if (!ve(p, a, b)) continue;
    const w = sw * g, A = p[a], B = p[b];
    const ang = Math.atan2(B.y - A.y, B.x - A.x), L = Math.hypot(B.x - A.x, B.y - A.y);
    ctx.save(); ctx.translate(A.x, A.y); ctx.rotate(ang);
    const gl = ctx.createLinearGradient(0, -w / 2, 0, w / 2); gl.addColorStop(0, '#4B5059'); gl.addColorStop(0.45, GRAFITO); gl.addColorStop(1, OSCURO);
    ctx.fillStyle = gl; ctx.strokeStyle = OSCURO; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-w * 0.1, -w / 2, L + w * 0.2, w, w / 2); ctx.fill(); ctx.stroke();
    // placa central y franja del equipo
    ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.roundRect(L * 0.18, -w * 0.36, L * 0.56, w * 0.42, w * 0.18); ctx.fill();
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(L * 0.22, w * 0.12, L * 0.46, Math.max(2.5, w * 0.13), 2); ctx.fill();
    ctx.restore();
    formas.miembros.push({ a: A, b: B, w });
  }
  for (const k of [13, 14, 25, 26]) if (ve(p, k)) {
    const rr = sw * 0.17, gk = ctx.createRadialGradient(p[k].x - rr * 0.3, p[k].y - rr * 0.3, 1, p[k].x, p[k].y, rr);
    gk.addColorStop(0, '#5A606A'); gk.addColorStop(1, GRAFITO);
    ctx.fillStyle = gk; ctx.beginPath(); ctx.arc(p[k].x, p[k].y, rr, 0, 7); ctx.fill(); ctx.strokeStyle = OSCURO; ctx.lineWidth = 2; ctx.stroke();
  }
  for (const k of [15, 16]) if (ve(p, k)) { ctx.fillStyle = OSCURO; ctx.beginPath(); ctx.arc(p[k].x, p[k].y, sw * 0.13, 0, 7); ctx.fill(); }
  // torso (si no se ven las caderas, se alarga)
  const abajo = (h, s) => (ve(p, h) ? p[h] : { x: p[s].x, y: p[s].y + sw * 1.35 });
  const c23 = abajo(23, 11), c24 = abajo(24, 12);
  const ensancha = (q, r, f) => ({ x: q.x + (q.x - r.x) * f, y: q.y + (q.y - r.y) * f });
  const t = [ensancha(p[11], p[12], 0.12), ensancha(p[12], p[11], 0.12), ensancha(c24, c23, 0.05), ensancha(c23, c24, 0.05)];
  const g = ctx.createLinearGradient(t[0].x, t[0].y, t[3].x, t[3].y); g.addColorStop(0, GRAF2); g.addColorStop(1, GRAFITO);
  ctx.fillStyle = g; ctx.strokeStyle = OSCURO; ctx.lineWidth = 3;
  ctx.beginPath(); t.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill(); ctx.stroke();
  formas.torso = t;
  // placa del pecho y la "V" del equipo
  const m = { x: (t[0].x + t[1].x) / 2, y: (t[0].y + t[1].y) / 2 }, mb = { x: (t[2].x + t[3].x) / 2, y: (t[2].y + t[3].y) / 2 };
  const pc = { x: m.x + (mb.x - m.x) * 0.38, y: m.y + (mb.y - m.y) * 0.38 };
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(3, sw * 0.07);
  ctx.beginPath(); ctx.moveTo(m.x - sw * 0.28, m.y + sw * 0.1); ctx.lineTo(pc.x, pc.y); ctx.lineTo(m.x + sw * 0.28, m.y + sw * 0.1); ctx.stroke();
  // cinturón y bolsas del chaleco
  ctx.fillStyle = OSCURO; ctx.beginPath(); ctx.roundRect(mb.x - sw * 0.5, mb.y - sw * 0.2, sw, sw * 0.14, 3); ctx.fill();
  ctx.fillStyle = '#41454D'; ctx.strokeStyle = OSCURO; ctx.lineWidth = 1.5;
  for (const dx of [-0.32, -0.1, 0.12]) { ctx.beginPath(); ctx.roundRect(mb.x + sw * dx, mb.y - sw * 0.46, sw * 0.19, sw * 0.24, 3); ctx.fill(); ctx.stroke(); }
  // hombreras
  for (const k of [11, 12]) { ctx.fillStyle = GRAF2; ctx.beginPath(); ctx.arc(p[k].x, p[k].y, sw * 0.23, 0, 7); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke(); }
  // casco: tapa toda la cara
  const pts = [0, 7, 8].filter((k) => ve(p, k)).map((k) => p[k]);
  const hc = pts.length ? { x: pts.reduce((s, q) => s + q.x, 0) / pts.length, y: pts.reduce((s, q) => s + q.y, 0) / pts.length - sw * 0.04 } : { x: m.x, y: m.y - sw * 0.55 };
  const r = Math.max(sw * 0.36, ve(p, 7, 8) ? dist(p[7], p[8]) * 0.8 : 0);
  ctx.fillStyle = OSCURO; ctx.beginPath(); ctx.ellipse(hc.x, hc.y + r * 0.95, r * 0.45, r * 0.4, 0, 0, 7); ctx.fill();
  const gh = ctx.createRadialGradient(hc.x - r * 0.35, hc.y - r * 0.45, r * 0.1, hc.x, hc.y, r * 1.1); gh.addColorStop(0, '#4A4F58'); gh.addColorStop(1, '#1E2126');
  ctx.fillStyle = gh; ctx.beginPath(); ctx.arc(hc.x, hc.y, r, 0, 7); ctx.fill(); ctx.strokeStyle = OSCURO; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#2E3238';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.roundRect(hc.x + sx * r * 0.82 - r * 0.2, hc.y - r * 0.1, r * 0.4, r * 0.55, r * 0.15); ctx.fill(); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = Math.max(2, r * 0.1); ctx.beginPath(); ctx.arc(hc.x, hc.y, r * 0.78, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  const vw2 = r * 1.5, vh2 = r * 0.56, vx = hc.x - vw2 / 2, vy = hc.y - vh2 * 0.35;
  const gv = ctx.createLinearGradient(0, vy, 0, vy + vh2); gv.addColorStop(0, '#0B0C0E'); gv.addColorStop(1, '#2A2D33');
  ctx.fillStyle = gv; ctx.beginPath(); ctx.roundRect(vx, vy, vw2, vh2, vh2 / 2); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, r * 0.08); ctx.beginPath(); ctx.moveTo(vx + vh2 * 0.5, vy + vh2 * 0.5); ctx.lineTo(vx + vw2 - vh2 * 0.5, vy + vh2 * 0.5); ctx.stroke();
  formas.cabeza = { x: hc.x, y: hc.y, r: r * 1.05 };
  // etiqueta con el nombre
  if (nombre) {
    ctx.font = '900 13px NS900, sans-serif'; const tw = ctx.measureText(nombre).width;
    const ex = hc.x - (tw + 34) / 2, ey = hc.y - r - 36;
    ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.beginPath(); ctx.roundRect(ex, ey, tw + 34, 26, 13); ctx.fill();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(ex + 13, ey + 13, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#1D1D1F'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(nombre, ex + 26, ey + 13.5);
  }
  return formas;
}
function dentroPoli(x, y, pol) {
  let d = false;
  for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
    const a = pol[i], b = pol[j];
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) d = !d;
  }
  return d;
}
function distSeg(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}
function queToca(f, x, y) {
  if (!f) return null;
  if (f.cabeza && Math.hypot(x - f.cabeza.x, y - f.cabeza.y) < f.cabeza.r) return 'cabeza';
  if (f.torso && dentroPoli(x, y, f.torso)) return 'cuerpo';
  for (const m of f.miembros) if (distSeg(x, y, m.a, m.b) < m.w / 2 + 4) return 'cuerpo';
  return null;
}

// ───────── estado de la partida con cámara ─────────
const P = { vida: 100, balas: 12, recargando: 0, ultimoTiro: 0, golpe: 0, fogonazo: 0, marca: 0, nums: [], disparos: 0, aciertos: 0, cabezas: 0, bajas: 0,
  muertoHasta: 0, fin: 0, rival: 100, piso: 0, cajas: [] };
let yaDisparo = false, formasVisibles = [];
function empezarPvp() {
  const a = ARMAS[armaId];
  Object.assign(P, { vida: 100, balas: a.carg, recargando: 0, golpe: 0, nums: [], disparos: 0, aciertos: 0, cabezas: 0, bajas: 0, muertoHasta: 0, rival: 100, piso: 0 });
  ponerVida(100); ponerBalas(a.carg, a.carg, a.nombre);
  armaVista = armaId; ponerVista(armaId);
  $('jefe').classList.add('oculto'); $('muerto').classList.add('oculto');
  body.classList.add('modo-red'); body.classList.remove('modo-solo');
  ver(null);
  prepararFoto();
  if (!landmarker) aviso('Cargando el detector de personas…', true, 4000);
  cargarPose().then(() => aviso('Apuntale a alguien: le sale el traje', true)).catch(() => aviso('No se pudo cargar el detector'));
}
function recargarPvp() {
  const a = ARMAS[armaId];
  if (P.recargando > 0 || P.balas === a.carg) return;
  P.recargando = a.recarga; sonido.recarga(a.recarga); ponerBalas('…', a.carg, a.nombre);
}
function disparar(t) {
  const a = ARMAS[armaId];
  if (P.vida <= 0 || P.recargando > 0 || t - P.ultimoTiro < 1000 / a.cad) return;
  if (!a.auto && yaDisparo) return;
  yaDisparo = true;
  if (P.balas <= 0) { sonido.vacio(); aviso('Sin balas · Apuntá al piso para agarrar más', true); return; }
  P.ultimoTiro = t; P.balas--; P.disparos++; retroceso();
  sonido.disparo(a.son); navigator.vibrate?.(18);
  ponerBalas(P.balas, a.carg, a.nombre);
  let parte = null;
  for (const f of formasVisibles) { parte = queToca(f, W / 2, H / 2); if (parte) break; }
  if (!parte) return;
  const danio = parte === 'cabeza' ? a.cabeza : a.danio;
  P.aciertos++; if (parte === 'cabeza') P.cabezas++;
  P.marca = 1; sonido.impacto();
  P.nums.push({ x: W / 2 + 26, y: H / 2 - 30, txt: '+' + danio, t: 0, cab: parte === 'cabeza' });
  if (modoJuego === 'practica') {
    P.rival -= danio;
    if (P.rival <= 0) { P.bajas++; P.rival = 100; feed(`Eliminaste al rival · ${P.bajas}`); sonido.aviso(); }
    $('marcador').textContent = `Bajas ${P.bajas}`;
  } else mandarTiro(parte, danio);
}
function golpeado(danio) {
  P.golpe = 1; sonido.golpeJugador(); navigator.vibrate?.(140);
  if (modoJuego !== 'red') return;
  aviso(`¡Te dieron! −${danio}`, false, 1400);
}

// ───────── dibujo de cada cuadro ─────────
let ultimo = ahora();
function cuadro(t) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
  if (!body.classList.contains('jugando') || modoJuego === 'solo' || !modoJuego) return;
  detectar(t);
  const a = ARMAS[armaId];
  if (gatillo) disparar(t);
  if (P.recargando > 0) { P.recargando -= dt; if (P.recargando <= 0) { P.recargando = 0; P.balas = a.carg; ponerBalas(P.balas, a.carg, a.nombre); } }
  // balas del piso
  const piso = mirandoPiso();
  const falta = P.balas < a.carg && P.recargando <= 0;
  if (piso && falta) { P.piso += dt; if (P.piso > 0.7) { P.piso = 0; P.balas = a.carg; sonido.agarrar(); ponerBalas(P.balas, a.carg, a.nombre); aviso(`+${a.carg} balas`, false, 1000); } }
  else P.piso = 0;
  $('bRecargar').classList.toggle('prende', P.balas === 0 && P.recargando <= 0);
  if (modoJuego === 'practica' && P.fin) ponerReloj(P.fin - t);
  if (modoJuego === 'red' && red.fin) ponerReloj(red.fin - t);
  if (modoJuego === 'practica' && P.fin && t >= P.fin) { P.fin = 0; finPractica(); return; }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
  // trajes
  formasVisibles = [];
  const enemigoNombre = modoJuego === 'practica' ? 'Rival' : nombreObjetivo();
  const colorEnemigo = modoJuego === 'red' && red.modo === 'equipos' ? (miEquipo() === 'r' ? '#2563EB' : '#E5262E') : '#E5262E';
  for (const q of poses) { const f = traje(q.p, colorEnemigo, enemigoNombre); if (f) formasVisibles.push(f); }
  // cajas de balas cuando mirás al piso
  if (piso && falta) {
    const k = Math.min(1, P.piso / 0.7);
    for (const [dx, dy] of [[-160, 70], [0, 40], [150, 85]]) {
      const x = W / 2 + dx, y = H / 2 + dy;
      ctx.fillStyle = 'rgba(229,38,46,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 18, 46, 14, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#E5262E'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#5B5F3E'; ctx.strokeStyle = '#2E301F'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x - 30, y - 18, 60, 34, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#F2B705'; ctx.fillRect(x - 12, y - 6, 24, 6);
    }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(W / 2, H / 2, 30, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
  }
  // golpe recibido
  P.golpe = Math.max(0, P.golpe - dt * 1.6);
  const bajo = P.vida > 0 && P.vida < 30 ? 0.3 + 0.12 * Math.sin(t / 180) : 0;
  const rojo = Math.max(P.golpe * 0.75, bajo);
  if (rojo > 0.01) {
    const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
    gr.addColorStop(0, 'rgba(229,38,46,0)'); gr.addColorStop(1, `rgba(229,38,46,${rojo})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  }
  // mira
  const cx = W / 2, cy = H / 2;
  const sobre = formasVisibles.some((f) => queToca(f, cx, cy));
  const col = sobre ? '#E5262E' : '#FFFFFF';
  ctx.lineCap = 'round';
  const trazo = () => { ctx.beginPath(); ctx.arc(cx, cy, 13, 0, 7); ctx.moveTo(cx, cy - 24); ctx.lineTo(cx, cy - 16); ctx.moveTo(cx, cy + 16); ctx.lineTo(cx, cy + 24); ctx.moveTo(cx - 24, cy); ctx.lineTo(cx - 16, cy); ctx.moveTo(cx + 16, cy); ctx.lineTo(cx + 24, cy); ctx.stroke(); };
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 4; trazo(); ctx.strokeStyle = col; ctx.lineWidth = 2; trazo();
  ctx.fillStyle = '#E5262E'; ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, 7); ctx.fill();
  if (P.marca > 0) {
    P.marca = Math.max(0, P.marca - dt * 4);
    ctx.strokeStyle = `rgba(229,38,46,${P.marca})`; ctx.lineWidth = 3;
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.beginPath(); ctx.moveTo(cx + sx * 8, cy + sy * 8); ctx.lineTo(cx + sx * 17, cy + sy * 17); ctx.stroke(); }
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  P.nums = P.nums.filter((n) => (n.t += dt) < 0.9);
  for (const n of P.nums) {
    ctx.globalAlpha = 1 - n.t / 0.9; ctx.font = `900 ${n.cab ? 22 : 18}px NS900, sans-serif`;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(n.txt, n.x, n.y - n.t * 40);
    ctx.fillStyle = n.cab ? '#FFC24A' : '#FFFFFF'; ctx.fillText(n.txt, n.x, n.y - n.t * 40);
  }
  ctx.globalAlpha = 1;
  // muerto
  const muerto = modoJuego === 'red' && P.vida <= 0;
  $('muerto').classList.toggle('oculto', !muerto);
  if (muerto) $('muertoT').textContent = `Volvés en ${Math.max(1, Math.ceil((P.muertoHasta - t) / 1000))}`;
}
requestAnimationFrame(cuadro);

// ───────── PRÁCTICA (un teléfono) ─────────
async function empezarPractica() {
  modoJuego = 'practica';
  await pedirPermisos();
  empezarPvp();
  P.fin = ahora() + DURACION;
  $('marcador').textContent = 'Bajas 0';
}
function finPractica() {
  mostrarFin({
    titulo: '¡Se acabó!', rojo: true, sub: 'Práctica con un solo teléfono',
    tabla: [{ nombre: miNombre(), team: 'r', bajas: P.bajas, extra: `${P.bajas} bajas` }],
    stats: [[P.bajas, 'Bajas'], [P.cabezas, 'A la cabeza'], [(P.disparos ? Math.round(P.aciertos / P.disparos * 100) : 0) + ' %', 'Puntería']],
    texto: `Hice ${P.bajas} bajas en Combate en Casa de Faayu. ¿Quién se apunta?`,
  });
}

// ───────── PARTIDA ENTRE TELÉFONOS ─────────
// Demo: los teléfonos se hablan por un servidor MQTT público de prueba (sin conexión directa, funciona en cualquier wifi o datos).
// En la app final esto va por LiveKit en el servidor de Faayu, con el mismo tipo de mensajes.
const red = { cli: null, anfitrion: false, yo: null, codigo: '', modo: 'equipos', jugadores: [], fin: 0, jugando: false, timer: 0, base: '' };
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const BROKER = 'wss://broker.emqx.io:8084/mqtt';
const miJugador = () => red.jugadores.find((j) => j.id === red.yo);
const miEquipo = () => miJugador()?.team || 'r';
function nombreObjetivo() {
  const yo = miJugador(); if (!yo) return 'Enemigo';
  const en = red.jugadores.filter((j) => j.id !== yo.id && (red.modo === 'ffa' || j.team !== yo.team));
  return en.length === 1 ? en[0].nombre : 'Enemigo';
}
const publicar = (tema, msg) => red.cli?.connected && red.cli.publish(`${red.base}/${tema}`, JSON.stringify(msg), { qos: 0 });
function difundir(msg) { publicar('todos', msg); recibir(msg); }
function conectar(alListo, will) {
  if (typeof mqtt === 'undefined') { alert('No cargó la conexión. Revisá el internet y volvé a intentar.'); return false; }
  red.base = 'faayu/combate/v1/' + red.codigo;
  red.cli = mqtt.connect(BROKER, { clientId: 'fcc_' + Math.random().toString(36).slice(2, 10), clean: true, reconnectPeriod: 2000, connectTimeout: 8000, will });
  let primera = true;
  const nota1 = $('salaNota');
  const textoNota = () => (red.anfitrion ? 'Todos en la misma casa. Cada quien abre este mismo link y pone el código.' : 'Esperando a que empiece la partida…');
  nota1.textContent = 'Conectando…';
  const lento = setTimeout(() => { if (primera) nota1.textContent = 'No se pudo conectar. Revisá el internet o probá con datos.'; }, 10000);
  red.cli.on('connect', () => { nota('mqtt conectado'); nota1.textContent = textoNota(); if (primera) { primera = false; clearTimeout(lento); alListo(); } });
  red.cli.on('offline', () => { nota('mqtt sin conexión'); });
  red.cli.on('message', (tema, datos) => {
    let d; try { d = JSON.parse(datos.toString()); } catch { return; }
    if (tema.endsWith('/anfitrion')) { if (red.anfitrion) alAnfitrion(d.id, d); }
    else recibir(d);
  });
  red.cli.on('error', (e) => nota('mqtt: ' + e.message));
  return true;
}
function crearPartida() {
  red.anfitrion = true; red.yo = 'anfitrion';
  red.codigo = Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
  red.jugadores = [{ id: 'anfitrion', nombre: miNombre(), team: 'r', vida: 100, bajas: 0, muertes: 0, muertoHasta: 0 }];
  const ok = conectar(() => { red.cli.subscribe(`${red.base}/anfitrion`); difundirSala(); });
  if (ok) verSala();
}
function unirme() {
  const codigo = ($('codigoIn').value || '').trim().toUpperCase();
  if (codigo.length !== 4) { alert('Escribí el código de 4 letras'); return; }
  red.codigo = codigo; red.anfitrion = false; red.yo = 'j' + Math.random().toString(36).slice(2, 9);
  const base = 'faayu/combate/v1/' + codigo;
  const ok = conectar(() => {
    red.cli.subscribe([`${red.base}/todos`, `${red.base}/a/${red.yo}`], () => publicar('anfitrion', { t: 'unir', id: red.yo, nombre: miNombre() }));
    setTimeout(() => { if (!red.jugadores.length) { alert(`No encontré la partida ${codigo}. Revisá el código o que la otra persona siga en la sala.`); location.href = location.pathname; } }, 9000);
  }, { topic: `${base}/anfitrion`, payload: JSON.stringify({ t: 'salir', id: red.yo }), qos: 0 });
  if (ok) verSala();
}
function difundirSala() { difundir({ t: 'sala', jugadores: red.jugadores, modo: red.modo }); }
function alAnfitrion(id, d) {
  if (d.t === 'unir') {
    if (!id) return;
    if (red.jugadores.some((j) => j.id === id)) { publicar('a/' + id, { t: 'bienvenida', id }); difundirSala(); return; }
    if (red.jugadores.length >= 8) { publicar('a/' + id, { t: 'lleno' }); return; }
    const r = red.jugadores.filter((j) => j.team === 'r').length, a = red.jugadores.length - r;
    red.jugadores.push({ id, nombre: String(d.nombre || 'Jugador').slice(0, 14), team: r <= a ? (r < a ? 'r' : 'a') : 'a', vida: 100, bajas: 0, muertes: 0, muertoHasta: 0 });
    publicar('a/' + id, { t: 'bienvenida', id });
    difundirSala();
    if (red.jugando) publicar('a/' + id, { t: 'empieza', dur: Math.max(0, red.finEn - Date.now()), modo: red.modo, jugadores: red.jugadores });
  } else if (d.t === 'tiro') aplicarTiro(id, d.parte, d.danio);
  else if (d.t === 'salir') { red.jugadores = red.jugadores.filter((j) => j.id !== id); difundirSala(); if (red.jugando) difundirEstado(); }
}
function aplicarTiro(de, parte, danio) {
  if (!red.jugando) return;
  const t = Date.now();
  const tirador = red.jugadores.find((j) => j.id === de);
  if (!tirador || tirador.vida <= 0) return;
  const en = red.jugadores.filter((j) => j.id !== de && j.vida > 0 && (red.modo === 'ffa' || j.team !== tirador.team));
  if (!en.length) return;
  const obj = en.length === 1 ? en[0] : en[Math.floor(Math.random() * en.length)];
  const d = Math.max(1, Math.min(60, Number(danio) || 10));
  obj.vida = Math.max(0, obj.vida - d);
  difundir({ t: 'herido', a: obj.id, de: tirador.id, danio: d, parte });
  if (obj.vida <= 0) {
    tirador.bajas++; obj.muertes++; obj.muertoHasta = t + 5000;
    difundir({ t: 'feed', texto: `${tirador.nombre} eliminó a ${obj.nombre}` });
  }
  difundirEstado();
}
function difundirEstado() {
  const t = Date.now();
  difundir({ t: 'estado', jugadores: red.jugadores.map((j) => ({ ...j, restante: Math.max(0, j.muertoHasta - t) })) });
}
function empezarRed() {
  if (!red.anfitrion || red.jugadores.length < 2) return;
  red.jugadores.forEach((j) => Object.assign(j, { vida: 100, bajas: 0, muertes: 0, muertoHasta: 0 }));
  difundir({ t: 'empieza', dur: DURACION, modo: red.modo, jugadores: red.jugadores });
  const finEn = Date.now() + DURACION; red.finEn = finEn;
  clearInterval(red.timer);
  red.timer = setInterval(() => {
    const t = Date.now(); let cambio = false;
    for (const j of red.jugadores) if (j.vida <= 0 && t >= j.muertoHasta) { j.vida = 100; cambio = true; }
    if (cambio) difundirEstado();
    if (t >= finEn) { clearInterval(red.timer); difundir({ t: 'fin', jugadores: red.jugadores, modo: red.modo }); }
  }, 300);
}
function mandarTiro(parte, danio) {
  if (red.anfitrion) aplicarTiro('anfitrion', parte, danio);
  else publicar('anfitrion', { t: 'tiro', id: red.yo, parte, danio });
}
function recibir(d) {
  switch (d.t) {
    case 'bienvenida': red.yo = d.id; break;
    case 'lleno': alert('La partida ya tiene 8 jugadores'); location.href = location.pathname; break;
    case 'sala': red.jugadores = d.jugadores; red.modo = d.modo; pintarSala(); break;
    case 'empieza':
      red.jugadores = d.jugadores; red.modo = d.modo; red.jugando = true; red.fin = ahora() + d.dur;
      modoJuego = 'red'; empezarPvp(); pintarMarcador(); aviso('¡Empezó la partida!', false, 1500); sonido.aviso();
      break;
    case 'estado': {
      red.jugadores = d.jugadores;
      const yo = miJugador();
      if (yo) {
        const antes = P.vida; P.vida = yo.vida; ponerVida(yo.vida);
        if (yo.vida <= 0) P.muertoHasta = ahora() + yo.restante;
        if (antes <= 0 && yo.vida > 0) { const a = ARMAS[armaId]; P.balas = a.carg; ponerBalas(P.balas, a.carg, a.nombre); aviso('¡De vuelta!', false, 1000); }
      }
      pintarMarcador();
      break;
    }
    case 'herido': if (d.a === red.yo) golpeado(d.danio); break;
    case 'feed': feed(d.texto); break;
    case 'fin': red.jugando = false; red.fin = 0; red.jugadores = d.jugadores; finRed(); break;
    default: break;
  }
}
function pintarMarcador() {
  if (red.modo === 'equipos') {
    const s = (e) => red.jugadores.filter((j) => j.team === e).reduce((n, j) => n + j.bajas, 0);
    $('marcador').innerHTML = `<span style="width:10px;height:10px;border-radius:50%;background:#E5262E"></span>${s('r')}<small style="font:12px NS800;margin:0 6px">vs</small>${s('a')}<span style="width:10px;height:10px;border-radius:50%;background:#2563EB"></span>`;
  } else $('marcador').textContent = `Tus bajas ${miJugador()?.bajas || 0}`;
}
function verSala() {
  ver('sala');
  $('salaCodigo').textContent = red.codigo;
  $('bEmpezar').classList.toggle('oculto', !red.anfitrion);
  $('modosSala').classList.toggle('oculto', !red.anfitrion);
  if (red.cli?.connected) $('salaNota').textContent = red.anfitrion
    ? 'Todos en la misma casa. Cada quien abre este mismo link y pone el código.'
    : 'Esperando a que empiece la partida…';
  pintarSala();
}
function pintarSala() {
  const cont = $('salaJug');
  const fila = (j) => `<div class="jug ${red.modo === 'ffa' ? 'n' : j.team}"><i>${(j.nombre[0] || '?').toUpperCase()}</i><div>${j.nombre}<small>${j.id === 'anfitrion' ? 'Creó la partida' : 'Listo para jugar'}${j.id === red.yo ? ' · vos' : ''}</small></div></div>`;
  cont.classList.toggle('ffa', red.modo === 'ffa');
  if (red.modo === 'ffa') cont.innerHTML = `<div><div class="ma" style="font-size:14px">Jugadores (${red.jugadores.length} de 8)</div>${red.jugadores.map(fila).join('')}</div>`;
  else {
    const col = (e, t) => `<div><div class="ma" style="font-size:14px;display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:50%;background:${e === 'r' ? '#E5262E' : '#2563EB'}"></span>${t}</div>${red.jugadores.filter((j) => j.team === e).map(fila).join('')}</div>`;
    cont.innerHTML = col('r', 'Equipo Rojo') + col('a', 'Equipo Azul');
  }
  document.querySelectorAll('#modosSala .chip').forEach((b) => b.classList.toggle('si', b.dataset.m === red.modo));
  const n = red.jugadores.length;
  $('bEmpezar').disabled = n < 2;
  $('bEmpezar').textContent = n < 2 ? 'Esperando jugadores (mínimo 2)' : `Empezar (${n} de 8)`;
}
document.querySelectorAll('#modosSala .chip').forEach((b) => { b.onclick = () => { red.modo = b.dataset.m; difundirSala(); }; });
$('bEmpezar').onclick = empezarRed;
$('bSalirSala').onclick = () => { location.href = location.pathname; };
$('bInvitar').onclick = () => {
  const url = `${location.origin}${location.pathname}?codigo=${red.codigo}`;
  const texto = `Vení a jugar Combate en Casa conmigo. Código ${red.codigo}`;
  if (navigator.share) navigator.share({ title: 'Combate en Casa', text: texto, url }).catch(() => {});
  else navigator.clipboard?.writeText(`${texto} ${url}`).then(() => alert('Link copiado'));
};
function finRed() {
  const yo = miJugador() || { bajas: 0, team: 'r', id: red.yo };
  let gano, sub;
  if (red.modo === 'equipos') {
    const s = (e) => red.jugadores.filter((j) => j.team === e).reduce((n, j) => n + j.bajas, 0);
    const r = s('r'), a = s('a');
    gano = (yo.team === 'r' ? r > a : a > r);
    sub = r === a ? `Empate ${r} a ${a}` : `Equipo ${r > a ? 'Rojo' : 'Azul'} ganó ${Math.max(r, a)} a ${Math.min(r, a)}`;
  } else {
    const max = Math.max(...red.jugadores.map((j) => j.bajas));
    gano = yo.bajas === max && max > 0; sub = 'Todos contra todos';
  }
  mostrarFin({
    titulo: gano ? '¡Victoria!' : 'Derrota', rojo: gano, sub,
    tabla: [...red.jugadores].sort((x, y) => y.bajas - x.bajas).map((j) => ({ nombre: j.nombre + (j.id === red.yo ? ' (vos)' : ''), team: red.modo === 'ffa' ? 'n' : j.team, bajas: j.bajas, extra: `${j.bajas} bajas` })),
    stats: [[yo.bajas, 'Bajas'], [P.cabezas, 'A la cabeza'], [(P.disparos ? Math.round(P.aciertos / P.disparos * 100) : 0) + ' %', 'Puntería']],
    texto: `Hice ${yo.bajas} bajas en Combate en Casa de Faayu. ¿Quién se apunta para la revancha?`,
  });
}

// ───────── fin ─────────
let textoCompartir = '';
function mostrarFin(o) {
  gatillo = false; motor?.accion('gatillo', { on: false });
  $('finTitulo').textContent = o.titulo; $('finTitulo').style.color = o.rojo ? '#E5262E' : '#1D1D1F';
  $('finSub').textContent = o.sub;
  $('finTabla').innerHTML = o.tabla.map((j, i) => `<div class="jug ${j.team}"><i>${i + 1}</i><div>${j.nombre}</div><b>${j.extra}</b></div>`).join('');
  $('finStats').innerHTML = o.stats.map(([n, l]) => `<div><b>${n}</b><small>${l}</small></div>`).join('');
  textoCompartir = o.texto;
  $('muerto').classList.add('oculto');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, lienzo.width, lienzo.height);
  ver('fin');
}
$('bCompartir').onclick = () => {
  if (navigator.share) navigator.share({ title: 'Combate en Casa', text: textoCompartir, url: location.origin + location.pathname }).catch(() => {});
  else navigator.clipboard?.writeText(textoCompartir).then(() => alert('Copiado'));
};
$('bOtra').onclick = () => {
  if (modoJuego === 'solo') empezarSolo();
  else if (modoJuego === 'practica') empezarPractica();
  else if (red.cli) { verSala(); if (red.anfitrion) difundirSala(); }
};
$('bSalirFin').onclick = () => { location.href = location.pathname; };

// ───────── botones del inicio ─────────
// iPhone dentro de Safari: las barras tapan media pantalla. Se explica una vez por visita cómo abrirlo completo.
const enSafariIphone = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
let avisoCompletoVisto = false;
function pedirCompleta() {
  if (!enSafariIphone || avisoCompletoVisto) return Promise.resolve();
  avisoCompletoVisto = true;
  return new Promise((ok) => { $('completa').classList.remove('oculto'); $('bSeguir').onclick = () => { $('completa').classList.add('oculto'); ok(); }; });
}
$('bSolo').onclick = async () => { miNombre(); await pedirCompleta(); empezarSolo().catch((e) => { nota('solo: ' + (e.stack || e.message)); alert('No arrancó el modo Solo: ' + e.message); }); };
$('bPractica').onclick = async () => { miNombre(); await pedirCompleta(); empezarPractica(); };
$('bCrear').onclick = async () => { miNombre(); modoJuego = 'red'; await pedirPermisos(); cargarPose().catch(() => {}); crearPartida(); };
$('bUnirse').onclick = async () => { miNombre(); modoJuego = 'red'; await pedirPermisos(); cargarPose().catch(() => {}); unirme(); };
