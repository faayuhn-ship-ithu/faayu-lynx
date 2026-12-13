// CORRÉ, CIPOTE · el cel hace de cámara (o de control) y le manda los movimientos a la tele.
// Detección del cuerpo con MediaPipe Pose (Google, Apache 2.0) corriendo en el mismo cel: no se manda video, solo movimientos.
import { FilesetResolver, PoseLandmarker } from '../lib/vision_bundle.mjs';

const $ = (id) => document.getElementById(id);
const MODELO = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const ver = (id) => { for (const p of document.querySelectorAll('.pant')) p.classList.toggle('oculto', p.id !== id); };

// ---------- 1. código ----------
const cajas = [...$('cajas').querySelectorAll('input')];
const codigo = () => cajas.map((c) => c.value).join('');
cajas.forEach((c, i) => {
  c.addEventListener('input', () => { c.value = c.value.replace(/\D/g, '').slice(-1); if (c.value && cajas[i + 1]) cajas[i + 1].focus(); $('btnConectar').disabled = codigo().length !== 4; });
  c.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !c.value && cajas[i - 1]) cajas[i - 1].focus(); });
});
$('btnConectar').onclick = () => conectar(codigo());
const deUrl = new URLSearchParams(location.search).get('c');
if (deUrl && /^\d{4}$/.test(deUrl)) { deUrl.split('').forEach((d, i) => (cajas[i].value = d)); conectar(deUrl); } else cajas[0].focus();

// ---------- conexión ----------
let conexion = null, peer = null, codigoActual = '';
function enviar(m) { try { if (conexion?.open) conexion.send(m); } catch { /* nada */ } }
function conectar(c) {
  codigoActual = c; $('err1').textContent = ''; $('btnConectar').disabled = true; $('btnConectar').textContent = 'Conectando…';
  peer?.destroy(); peer = new window.Peer();
  peer.on('open', () => {
    conexion = peer.connect('faayu-corre-' + c, { serialization: 'json' });
    const espera = setTimeout(() => fallo('No encontramos esa tele. Revisá el número.'), 9000);
    conexion.on('open', () => { clearTimeout(espera); if ($('pCodigo').classList.contains('oculto')) return; ver('pModo'); });
    conexion.on('close', () => { $('conTxt').textContent = 'Se desconectó · reconectando…'; $('puntoCon').style.background = '#C9C8CE'; setTimeout(() => reconectar(), 1500); });
    conexion.on('data', (m) => { if (m.t === 'fin') vibrar([80, 60, 160]); });
  });
  peer.on('error', (e) => fallo(e.type === 'peer-unavailable' ? 'No encontramos esa tele. Revisá el número.' : 'No hay conexión. Revisá el internet del cel.'));
}
function reconectar() {
  if (conexion?.open) return;
  conexion = peer.connect('faayu-corre-' + codigoActual, { serialization: 'json' });
  conexion.on('open', () => { $('conTxt').textContent = 'Conectado a la tele'; $('puntoCon').style.background = '#16A34A'; });
  conexion.on('close', () => setTimeout(reconectar, 2000));
}
function fallo(t) { if (!$('pCodigo').classList.contains('oculto')) { $('err1').textContent = t; $('btnConectar').disabled = codigo().length !== 4; $('btnConectar').textContent = 'Conectar'; } }
const vibrar = (p) => navigator.vibrate?.(p);
async function noApagar() { try { await navigator.wakeLock?.request('screen'); } catch { /* nada */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) noApagar(); });

// ---------- 4. modo botones ----------
$('btnBotones').onclick = () => { ver('pBotones'); noApagar(); };
for (const b of document.querySelectorAll('[data-m]')) b.addEventListener('pointerdown', (e) => { e.preventDefault(); enviar({ t: b.dataset.m }); vibrar(15); });
let toque = null;
$('pBotones').addEventListener('touchstart', (e) => { toque = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
$('pBotones').addEventListener('touchend', (e) => {
  if (!toque) return; const t = e.changedTouches[0]; const dx = t.clientX - toque[0], dy = t.clientY - toque[1]; toque = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
  enviar({ t: Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'izq' : 'der') : dy < 0 ? 'salto' : 'agacha' }); vibrar(15);
});

// ---------- 3. modo cámara ----------
let detector = null, video = $('video'), frente = true, flujo = null;
$('btnCamara').onclick = async () => {
  $('err2').textContent = '';
  try { ver('pCam'); noApagar(); await abrirCamara(); await cargarDetector(); requestAnimationFrame(cuadro); }
  catch (e) { ver('pModo'); $('err2').textContent = e?.name === 'NotAllowedError' ? 'Sin permiso de cámara. Activalo en los ajustes del navegador.' : 'No se pudo abrir la cámara o el detector: ' + (e?.message || e); }
};
$('btnGirar').onclick = async () => { frente = !frente; await abrirCamara(); base = null; };
async function abrirCamara() {
  flujo?.getTracks().forEach((t) => t.stop());
  flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: frente ? 'user' : 'environment', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  video.srcObject = flujo; video.style.transform = frente ? 'scaleX(-1)' : 'none'; await video.play();
}
async function cargarDetector() {
  $('guiaT').textContent = 'Preparando el detector…'; $('guiaS').textContent = 'Solo la primera vez tarda un poquito.';
  const archivos = await FilesetResolver.forVisionTasks(new URL('../lib/wasm', import.meta.url).href);
  const opciones = (delegate) => ({ baseOptions: { modelAssetPath: MODELO, delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
  try { detector = await PoseLandmarker.createFromOptions(archivos, opciones('GPU')); }
  catch { detector = await PoseLandmarker.createFromOptions(archivos, opciones('CPU')); }
}

// lógica del cuerpo
const trazo = $('trazo'), tg = trazo.getContext('2d');
let base = null, calibrando = 0, carril = 0, brincando = false, agachado = false, manosDesde = 0, ultimoEsq = 0, ultimoVideo = -1;
const IDX = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const prom = (...v) => v.reduce((a, b) => a + b, 0) / v.length;
function chip(id, on) { $(id).classList.toggle('on', on); }
function guia(t, s) { $('guiaT').textContent = t; $('guiaS').textContent = s; }

function cuadro() {
  requestAnimationFrame(cuadro);
  if (!detector || video.readyState < 2 || video.currentTime === ultimoVideo) return;
  ultimoVideo = video.currentTime;
  const r = detector.detectForVideo(video, performance.now());
  const w = trazo.clientWidth, h = trazo.clientHeight;
  if (trazo.width !== w) { trazo.width = w; trazo.height = h; }
  tg.clearRect(0, 0, w, h);
  const L = r.landmarks?.[0];
  if (!L) { guia('No te veo', 'Pará el cel frente a vos, a unos 2 metros.'); calibrando = 0; $('calib').style.width = '0'; return; }
  // espejo: lo que el niño ve como su izquierda queda a la izquierda
  const P = L.map((p) => ({ x: frente ? 1 - p.x : p.x, y: p.y, v: p.visibility ?? 1 }));
  dibujar(P, w, h);
  const vis = (i) => P[i].v > 0.5;
  const completo = [11, 12, 23, 24, 27, 28].every(vis);
  const cx = prom(P[11].x, P[12].x, P[23].x, P[24].x);
  const hombros = prom(P[11].y, P[12].y), caderas = prom(P[23].y, P[24].y);
  const tronco = Math.max(0.05, caderas - hombros);

  // manos arriba = jugar / seguir
  const manos = P[15].y < P[0].y - 0.04 && P[16].y < P[0].y - 0.04 && vis(15) && vis(16);
  if (manos) { if (!manosDesde) manosDesde = performance.now(); else if (performance.now() - manosDesde > 600) { enviar({ t: 'manos' }); vibrar(40); manosDesde = performance.now() + 2500; } } else manosDesde = 0;

  if (!base) {
    if (!completo) { guia('Alejate un poquito', 'Se tiene que ver todo tu cuerpo, de la cabeza a los pies.'); calibrando = 0; $('calib').style.width = '0'; return; }
    calibrando++; $('calib').style.width = Math.min(100, calibrando * 3) + '%';
    guia('Quedate quieto', 'Estamos midiendo dónde estás parado…');
    if (calibrando > 34) { base = { cx, hombros, caderas, tronco }; enviar({ t: 'listo' }); vibrar([30, 40, 30]); guia('¡Listo! Levantá las dos manos para jugar', 'Movete a los lados para cambiar de carril. Brincá y agachate.'); }
    return;
  }
  // carril según dónde está parado (con margen para que no tiemble)
  const umbral = Math.max(0.07, base.tronco * 0.45), d = cx - base.cx;
  let nuevo = carril;
  if (carril === 0) nuevo = d < -umbral ? -1 : d > umbral ? 1 : 0;
  else if (carril === -1) nuevo = d > -umbral * 0.6 ? (d > umbral ? 1 : 0) : -1;
  else nuevo = d < umbral * 0.6 ? (d < -umbral ? -1 : 0) : 1;
  if (nuevo !== carril) { carril = nuevo; enviar({ t: 'carril', v: carril }); vibrar(12); }
  // brinco: las caderas suben de golpe
  const sube = base.caderas - caderas;
  if (!brincando && sube > base.tronco * 0.28) { brincando = true; enviar({ t: 'salto' }); vibrar(20); }
  else if (brincando && sube < base.tronco * 0.12) brincando = false;
  // agachado: los hombros bajan
  const baja = hombros - base.hombros;
  const ag = agachado ? baja > base.tronco * 0.25 : baja > base.tronco * 0.42;
  if (ag !== agachado) { agachado = ag; enviar({ t: 'agacha', v: agachado }); }
  // se acomoda despacito si el niño se corre un poco hacia adelante o atrás
  if (!brincando && !agachado) { base.caderas += (caderas - base.caderas) * 0.01; base.hombros += (hombros - base.hombros) * 0.01; base.tronco += (tronco - base.tronco) * 0.01; }
  chip('cI', carril === -1); chip('cC', carril === 0); chip('cD', carril === 1); chip('cS', brincando); chip('cA', agachado);
  // esqueleto para el cuadrito de la tele (10 veces por segundo)
  if (performance.now() - ultimoEsq > 100) {
    ultimoEsq = performance.now();
    const p = []; for (const i of IDX) { const q = P[i]; p.push(q.v > 0.4 ? +q.x.toFixed(3) : -1, +q.y.toFixed(3)); }
    enviar({ t: 'esq', p });
  }
}
function dibujar(P, w, h) {
  // el video llena la pantalla (object-fit: cover): pasar de coordenadas del video a la pantalla
  const vw = video.videoWidth, vh = video.videoHeight, k = Math.max(w / vw, h / vh), ox = (w - vw * k) / 2, oy = (h - vh * k) / 2;
  const S = (i) => [ox + P[i].x * vw * k, oy + P[i].y * vh * k];
  const lineas = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
  tg.lineWidth = 6; tg.lineCap = 'round'; tg.strokeStyle = 'rgba(255,255,255,.9)';
  for (const [a, b] of lineas) { if (P[a].v < 0.4 || P[b].v < 0.4) continue; const A = S(a), B = S(b); tg.beginPath(); tg.moveTo(A[0], A[1]); tg.lineTo(B[0], B[1]); tg.stroke(); }
  if (P[0].v > 0.4) { const c = S(0); tg.fillStyle = '#E5262E'; tg.beginPath(); tg.arc(c[0], c[1], 12, 0, Math.PI * 2); tg.fill(); }
}
