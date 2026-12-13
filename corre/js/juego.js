// CORRÉ, CIPOTE · juego de prueba para la tele (Faayu)
// La tele muestra el juego; el cel hace de cámara (cel.html) y manda los movimientos por PeerJS.
// Sin cel se puede jugar con las flechas del teclado (← → para cambiar de carril, ↑ brincar, ↓ agacharse).
import * as THREE from '../lib/three.module.min.js';
import qrcode from '../lib/qrcode.mjs';

const $ = (id) => document.getElementById(id);
const CARRIL = 2.4;            // ancho de cada carril
const ROJO = 0xE5262E;

// ---------------- render y escena ----------------
const canvas = $('juego');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
} catch (e) {
  setTimeout(() => aviso('Este navegador no puede mostrar el juego en 3D. Probá con Chrome o Edge.'), 0);
}
const escena = new THREE.Scene();
const CIELO = new THREE.Color(0x9ED8F2);
escena.background = fondoCielo();
escena.fog = new THREE.Fog(0xBFE4F5, 45, 140);
const camara = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 300);
escena.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 1.35));
const sol = new THREE.DirectionalLight(0xfff1d6, 1.6); sol.position.set(-6, 14, 6); escena.add(sol);

function fondoCielo() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5DB7EA'); gr.addColorStop(0.55, '#A9DDF4'); gr.addColorStop(1, '#E9F6FB');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function tex(w, h, dibujar, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; dibujar(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const mat = (o) => new THREE.MeshLambertMaterial(o);

// ---------------- calle, aceras y cerros ----------------
const LARGO = 220;
const texCalle = tex(256, 256, (g, w, h) => {
  g.fillStyle = '#5B5E66'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  g.fillStyle = '#F4F1E8'; [w / 3, (2 * w) / 3].forEach((x) => g.fillRect(x - 3, 20, 6, 100));
  g.fillStyle = '#FFD23F'; g.fillRect(4, 0, 6, h); g.fillRect(w - 10, 0, 6, h);
}, [1, LARGO / 12]);
const calle = new THREE.Mesh(new THREE.PlaneGeometry(CARRIL * 3 + 0.6, LARGO), mat({ map: texCalle }));
calle.rotation.x = -Math.PI / 2; calle.position.set(0, 0, -LARGO / 2 + 20); escena.add(calle);
const texAcera = tex(128, 128, (g, w, h) => {
  g.fillStyle = '#D9D2C3'; g.fillRect(0, 0, w, h); g.strokeStyle = '#BDB3A1'; g.lineWidth = 3;
  for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
}, [1, LARGO / 4]);
for (const lado of [-1, 1]) {
  const a = new THREE.Mesh(new THREE.BoxGeometry(4, 0.25, LARGO), mat({ map: texAcera }));
  a.position.set(lado * (CARRIL * 1.5 + 0.3 + 2), 0.12, -LARGO / 2 + 20); escena.add(a);
  const cordon = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.3, LARGO), mat({ color: 0xF4F1E8 }));
  cordon.position.set(lado * (CARRIL * 1.5 + 0.42), 0.15, -LARGO / 2 + 20); escena.add(cordon);
}
// cerros de Tegus al fondo
for (let i = 0; i < 9; i++) {
  const r = 22 + Math.random() * 20;
  const cerro = new THREE.Mesh(new THREE.ConeGeometry(r, r * 0.75, 7), mat({ color: [0x5FA65A, 0x4E9A55, 0x6DB362][i % 3], flatShading: true }));
  cerro.position.set(-90 + i * 23 + Math.random() * 6, r * 0.3, -175 - Math.random() * 20); escena.add(cerro);
  // casitas en el cerro
  for (let k = 0; k < 6; k++) {
    const ca = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.2), mat({ color: [0xF7B2B7, 0xFFD166, 0xA0C4FF, 0xffffff, 0x8FD3C8][k % 5] }));
    ca.position.set(cerro.position.x + (Math.random() - 0.5) * r * 0.9, 1 + Math.random() * r * 0.25, cerro.position.z + r * 0.55);
    escena.add(ca);
  }
}

// ---------------- casas de la colonia (se reciclan) ----------------
const COLORES = ['#F7A8B8', '#8FD3C8', '#FFD166', '#A0C4FF', '#FFB38A', '#C9B6E4', '#B5E48C', '#F4F1E8'];
const ROTULOS = ['Pulpería Doña Toña', 'Baleadas La Chele', 'Barbería El Flaco', 'Llantera Don Chepe', 'Pulpería La Bendición', 'Comedor Mi Tierra', 'Ferretería El Tornillo', 'Tortillería Lupita', '', '', ''];
function texCasa(color, rotulo) {
  return tex(256, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, h - 26, w, 26);
    const ventana = (x, y) => { g.fillStyle = '#3B4A5C'; g.fillRect(x, y, 56, 52); g.strokeStyle = '#2A2A2A'; g.lineWidth = 3; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + i * 11.2, y); g.lineTo(x + i * 11.2, y + 52); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(x - 4, y + 52, 64, 5); };
    ventana(24, 96); ventana(w - 80, 96);
    g.fillStyle = '#7A4A2B'; g.fillRect(w / 2 - 26, 120, 52, h - 120); g.fillStyle = '#5C3620'; g.fillRect(w / 2 - 26, 120, 52, 6);
    if (rotulo) {
      g.fillStyle = '#fff'; g.fillRect(14, 22, w - 28, 50); g.strokeStyle = '#E5262E'; g.lineWidth = 5; g.strokeRect(14, 22, w - 28, 50);
      g.fillStyle = '#E5262E'; g.font = '900 24px "Nunito Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(rotulo, w / 2, 48, w - 44);
    }
  });
}
const variantes = COLORES.map((c, i) => mat({ map: texCasa(c, ROTULOS[i % ROTULOS.length]) }));
const matTecho = [mat({ color: 0xC8553D }), mat({ color: 0x9AA3AD }), mat({ color: 0xB5462F })];
const casas = [];
function nuevaCasa(lado, z) {
  const ancho = 6 + Math.random() * 3, alto = 3.6 + Math.random() * 2.6, fondo = 6;
  const grupo = new THREE.Group();
  const frente = variantes[Math.floor(Math.random() * variantes.length)];
  const liso = mat({ color: frente.map.image.getContext('2d').getImageData(2, 2, 1, 1).data.slice(0, 3).reduce((a, v) => a * 256 + v, 0) });
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(fondo, alto, ancho), [lado < 0 ? frente : liso, lado < 0 ? liso : frente, liso, liso, liso, liso]);
  cuerpo.position.y = alto / 2; grupo.add(cuerpo);
  const techo = new THREE.Mesh(new THREE.BoxGeometry(fondo + 0.6, 0.35, ancho + 0.4), matTecho[Math.floor(Math.random() * 3)]);
  techo.position.y = alto + 0.15; grupo.add(techo);
  if (Math.random() < 0.35) { // palmera
    const p = new THREE.Group();
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 5, 6), mat({ color: 0x8B6A47 })); tronco.position.y = 2.5; p.add(tronco);
    for (let k = 0; k < 6; k++) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.6, 4), mat({ color: 0x3E9B4F, flatShading: true })); h.position.y = 5; h.rotation.z = Math.PI / 2.4; h.rotation.y = (k / 6) * Math.PI * 2; h.position.x = Math.cos(h.rotation.y) * 0.9; h.position.z = -Math.sin(h.rotation.y) * 0.9; p.add(h); }
    p.position.set(-lado * (fondo / 2 + 1.2), 0, ancho / 2 - 0.5); grupo.add(p);
  }
  grupo.position.set(lado * (CARRIL * 1.5 + 4.4 + fondo / 2), 0, z - ancho / 2);
  grupo.userData = { ancho }; escena.add(grupo); casas.push(grupo);
  return grupo;
}
for (const lado of [-1, 1]) { let z = 18; while (z > -150) { const c = nuevaCasa(lado, z); z -= c.userData.ancho + 0.3; } }
// postes de luz con cables
const postes = [];
for (let i = 0; i < 8; i++) {
  const p = new THREE.Group();
  const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 7, 6), mat({ color: 0x7B6B5A })); palo.position.y = 3.5; p.add(palo);
  const travesano = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), mat({ color: 0x7B6B5A })); travesano.position.y = 6.6; p.add(travesano);
  p.position.set((i % 2 ? 1 : -1) * (CARRIL * 1.5 + 1.2), 0, -i * 22); escena.add(p); postes.push(p);
}

// ---------------- el cipote ----------------
const piel = mat({ color: 0xC98E63 }), camisa = mat({ color: ROJO }), jeans = mat({ color: 0x3B6EA8 }), tenis = mat({ color: 0xffffff }), gorra = mat({ color: 0xffffff });
const jugador = new THREE.Group(); escena.add(jugador);
const cuerpoJ = new THREE.Group(); jugador.add(cuerpoJ);
const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.78, 0.42), camisa); torso.position.y = 1.18; cuerpoJ.add(torso);
const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), mat({ map: tex(64, 64, (g) => { g.fillStyle = '#E5262E'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.font = '900 46px "Montserrat Alternates", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', 32, 35); }) }));
const mochila = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.22), mat({ color: 0xFFD23F })); mochila.position.set(0, 1.22, 0.32); cuerpoJ.add(mochila);
logo.position.set(0, 1.22, 0.44); cuerpoJ.add(logo); // la F de Faayu en la mochila (lo que ve la cámara)
const cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), piel); cabeza.position.y = 1.86; cuerpoJ.add(cabeza);
const pelo = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat({ color: 0x2A1A12 })); pelo.position.y = 1.88; cuerpoJ.add(pelo);
const copa = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), camisa); copa.position.y = 1.95; cuerpoJ.add(copa);
const visera = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.36), gorra); visera.position.set(0, 1.98, -0.3); cuerpoJ.add(visera);
function extremidad(material, largo, ancho) {
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, largo, ancho), material); m.position.y = -largo / 2; g.add(m); return g;
}
const brazoI = extremidad(piel, 0.66, 0.17), brazoD = extremidad(piel, 0.66, 0.17);
brazoI.position.set(-0.46, 1.52, 0); brazoD.position.set(0.46, 1.52, 0); cuerpoJ.add(brazoI, brazoD);
const mangaI = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.26, 0.21), camisa); mangaI.position.y = -0.1; brazoI.add(mangaI);
const mangaD = mangaI.clone(); brazoD.add(mangaD);
const piernaI = extremidad(jeans, 0.78, 0.24), piernaD = extremidad(jeans, 0.78, 0.24);
piernaI.position.set(-0.18, 0.8, 0); piernaD.position.set(0.18, 0.8, 0); cuerpoJ.add(piernaI, piernaD);
for (const p of [piernaI, piernaD]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.14, 0.38), tenis); t.position.set(0, -0.8, -0.05); p.add(t); }
const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 }));
sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.02; escena.add(sombra);

// ---------------- obstáculos y monedas ----------------
const texBus = tex(512, 128, (g, w, h) => {
  g.fillStyle = '#F4F4F6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1E5AA8'; g.fillRect(0, h - 34, w, 16); g.fillStyle = ROJO_HEX(); g.fillRect(0, h - 18, w, 10);
  g.fillStyle = '#2E3A4A'; for (let x = 16; x < w - 40; x += 62) g.fillRect(x, 16, 50, 40);
  g.fillStyle = '#1E5AA8'; g.font = '900 26px "Nunito Sans", sans-serif'; g.fillText('RAPIDITO  ·  Kennedy – Centro', 18, 86);
});
function ROJO_HEX() { return '#E5262E'; }
const texFrenteBus = tex(128, 128, (g, w, h) => {
  g.fillStyle = '#F4F4F6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2E3A4A'; g.fillRect(10, 12, w - 20, 50);
  g.fillStyle = '#FFE58A'; g.fillRect(12, 92, 22, 14); g.fillRect(w - 34, 92, 22, 14);
  g.fillStyle = '#1E5AA8'; g.fillRect(0, 72, w, 10); g.fillStyle = '#111'; g.font = '900 16px sans-serif'; g.textAlign = 'center'; g.fillText('RUTA 7', w / 2, 120);
});
const matBusLado = mat({ map: texBus }), matBusFrente = mat({ map: texFrenteBus }), matBusTecho = mat({ color: 0xE2E2E6 });
const texValla = tex(256, 64, (g, w, h) => {
  for (let x = -64; x < w + 64; x += 32) { g.fillStyle = (x / 32) % 2 ? '#E5262E' : '#ffffff'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 64, h); g.lineTo(x + 32, h); g.fill(); }
});
const matValla = mat({ map: texValla }), matPalo = mat({ color: 0x4B4B52 });
const texMoneda = tex(128, 128, (g, w) => {
  const gr = g.createRadialGradient(44, 40, 8, 64, 64, 64); gr.addColorStop(0, '#FFE9A0'); gr.addColorStop(0.6, '#F5B70A'); gr.addColorStop(1, '#C98800');
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#C98800'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 48, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#9A6500'; g.font = '900 64px "Nunito Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('L', w / 2, 68);
});
texMoneda.center.set(0.5, 0.5); texMoneda.rotation = Math.PI / 2;
const geoMoneda = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 24); geoMoneda.rotateX(Math.PI / 2);
const matMoneda = [mat({ color: 0xE0A206 }), new THREE.MeshLambertMaterial({ map: texMoneda, emissive: 0x442e00 }), new THREE.MeshLambertMaterial({ map: texMoneda, emissive: 0x442e00 })];
const ROPA = [0xE5262E, 0x1E5AA8, 0xFFD23F, 0x16A34A, 0xF7A8B8, 0xffffff];

let objetos = [];   // {m, tipo, carril, largo, vz, z}
function quitar(o) { escena.remove(o.m); }
function crearBus(carril, z, mueve) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.9, 9), [matBusLado, matBusLado, matBusTecho, matBusTecho, matBusFrente, matBusFrente]);
  m.position.set(carril * CARRIL, 1.55, z);
  const ruedas = new THREE.Group();
  for (const dz of [-3, 3]) for (const dx of [-1.06, 1.06]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), mat({ color: 0x222222 })); r.rotation.z = Math.PI / 2; r.position.set(dx, -1.35, dz); ruedas.add(r); }
  m.add(ruedas); escena.add(m);
  objetos.push({ m, tipo: 'bus', carril, largo: 9, vz: mueve ? 9 : 0 });
}
function crearValla(carril, z) {
  const g = new THREE.Group();
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 0.14), [matPalo, matPalo, matPalo, matPalo, matValla, matValla]); tabla.position.y = 0.72; g.add(tabla);
  for (const dx of [-0.85, 0.85]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), matPalo); p.position.set(dx, 0.45, 0); g.add(p); const pie = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.6), matPalo); pie.position.set(dx, 0.04, 0); g.add(pie); }
  g.position.set(carril * CARRIL, 0, z); escena.add(g);
  objetos.push({ m: g, tipo: 'valla', carril, largo: 0.6, vz: 0 });
}
function crearCarreta(carril, z) {
  const g = new THREE.Group();
  const caja = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 1.3), mat({ color: 0x2F8F5B })); caja.position.y = 0.75; g.add(caja);
  const letrero = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), mat({ map: tex(256, 64, (c, w, h) => { c.fillStyle = '#FFD23F'; c.fillRect(0, 0, w, h); c.fillStyle = '#7A2E00'; c.font = '900 34px "Nunito Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ELOTES  L 15', w / 2, h / 2 + 2); }) }));
  letrero.position.set(0, 0.8, 0.66); g.add(letrero);
  for (const dx of [-0.75, 0.75]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 14), mat({ color: 0x3A2A1A })); r.rotation.z = Math.PI / 2; r.position.set(dx, 0.36, 0); g.add(r); }
  g.position.set(carril * CARRIL, 0, z); escena.add(g);
  objetos.push({ m: g, tipo: 'valla', carril, largo: 1.3, vz: 0 });
}
function crearTendedero(z) {   // ropa tendida de lado a lado: hay que agacharse
  const g = new THREE.Group();
  for (const dx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 6), mat({ color: 0x8B6A47 })); p.position.set(dx * (CARRIL * 1.5 + 0.2), 1.3, 0); g.add(p); }
  const mecate = new THREE.Mesh(new THREE.BoxGeometry(CARRIL * 3 + 0.4, 0.04, 0.04), mat({ color: 0xEDE6D6 })); mecate.position.y = 2.45; g.add(mecate);
  for (let x = -CARRIL * 1.5 + 0.3; x < CARRIL * 1.5 - 0.2; x += 0.62) {
    const camisaR = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.85 + Math.random() * 0.3, 0.05), mat({ color: ROPA[Math.floor(Math.random() * ROPA.length)] }));
    camisaR.position.set(x, 2.45 - camisaR.geometry.parameters.height / 2, 0); camisaR.rotation.z = (Math.random() - 0.5) * 0.12; g.add(camisaR);
  }
  g.position.z = z; escena.add(g);
  objetos.push({ m: g, tipo: 'ropa', carril: 9, largo: 0.4, vz: 0 });
}
function crearMonedas(carril, z, n, arco) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geoMoneda, matMoneda);
    const y = arco ? 1 + Math.sin((i / (n - 1)) * Math.PI) * 1.4 : 1;
    m.position.set(carril * CARRIL, y, z - i * 2.2); escena.add(m);
    objetos.push({ m, tipo: 'moneda', carril, largo: 0.5, vz: 0 });
  }
}

// ---------------- estado del juego ----------------
let estado = 'espera';           // espera · cuenta · jugando · pausa · fin
let velocidad = 14, distancia = 0, puntos = 0, monedas = 0, mult = 1, tiempo = 0;
let carrilObj = 0, x = 0, y = 0, vy = 0, agachado = false, agachaHasta = 0, celAgachado = false;
let siguienteSpawn = 30, golpe = 0, temblor = 0;
let record = Number(localStorage.getItem('corre-record') || 0);

function reiniciar() {
  objetos.forEach(quitar); objetos = [];
  velocidad = 14; distancia = 0; puntos = 0; monedas = 0; mult = 1; tiempo = 0;
  carrilObj = 0; x = 0; y = 0; vy = 0; agachado = false; siguienteSpawn = 30; golpe = 0;
  jugador.rotation.z = 0; cuerpoJ.rotation.x = 0;
  crearMonedas(0, -12, 6, false);
  actualizarHUD();
}
function generar(zBase) {
  const r = Math.random();
  const libres = [-1, 0, 1];
  if (r < 0.14 && distancia > 120) { crearTendedero(zBase); crearMonedas([-1, 0, 1][Math.floor(Math.random() * 3)], zBase + 6, 3, false); return 26; }
  const bloquea = Math.random() < 0.5 ? 1 : 2;
  const carriles = libres.sort(() => Math.random() - 0.5).slice(0, bloquea);
  carriles.forEach((c) => {
    const t = Math.random();
    if (t < 0.45) crearBus(c, zBase - 4, distancia > 300 && Math.random() < 0.35);
    else if (t < 0.75) { crearValla(c, zBase); if (Math.random() < 0.5) crearMonedas(c, zBase + 4.4, 5, true); }
    else crearCarreta(c, zBase);
  });
  const libre = [-1, 0, 1].find((c) => !carriles.includes(c));
  if (libre !== undefined && Math.random() < 0.8) crearMonedas(libre, zBase + 8, 6, false);
  return 22 + Math.random() * 10 - Math.min(8, velocidad / 4);
}

// ---------------- control ----------------
function izq() { if (estado === 'jugando') carrilObj = Math.max(-1, carrilObj - 1); }
function der() { if (estado === 'jugando') carrilObj = Math.min(1, carrilObj + 1); }
function brincar() { if (estado === 'jugando' && y <= 0.001) { vy = 9.4; sonido('salto'); } }
function agacharse(seg = 0.8) { if (estado === 'jugando') { agachaHasta = tiempo + seg; if (y > 0) vy = -14; } }
function empezarOtra() {
  if (estado === 'espera' || estado === 'fin') { $('inicio').classList.add('oculto'); $('fin').classList.add('oculto'); reiniciar(); cuenta(); }
  else if (estado === 'pausa') { estado = 'jugando'; aviso(''); }
}
function pausar() { if (estado === 'jugando') { estado = 'pausa'; aviso('En pausa · levantá las dos manos para seguir'); } else if (estado === 'pausa') { estado = 'jugando'; aviso(''); } }
addEventListener('keydown', (e) => {
  audioListo();
  if (e.key === 'ArrowLeft') izq(); else if (e.key === 'ArrowRight') der();
  else if (e.key === 'ArrowUp' || e.key === ' ') brincar(); else if (e.key === 'ArrowDown') agacharse();
  else if (e.key === 'Enter') empezarOtra(); else if (e.key === 'p' || e.key === 'Escape') pausar();
});
$('btnTeclado').onclick = () => { audioListo(); empezarOtra(); };
$('btnOtra').onclick = () => { audioListo(); empezarOtra(); };
$('btnPausa').onclick = pausar;
// tocar la pantalla (tele táctil o compu): deslizar
let toque = null;
canvas.addEventListener('pointerdown', (e) => { toque = [e.clientX, e.clientY]; audioListo(); });
canvas.addEventListener('pointerup', (e) => { if (!toque) return; const dx = e.clientX - toque[0], dy = e.clientY - toque[1]; toque = null; if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) (dx < 0 ? izq() : der()); else if (dy < -30) brincar(); else if (dy > 30) agacharse(); });

function cuenta() {
  estado = 'cuenta'; let n = 3; const el = $('cuenta'); el.classList.remove('oculto'); el.textContent = n; sonido('tic');
  const t = setInterval(() => { n--; if (n === 0) { el.textContent = '¡Ya!'; sonido('ya'); } else if (n < 0) { clearInterval(t); el.classList.add('oculto'); estado = 'jugando'; } else { el.textContent = n; sonido('tic'); } }, 800);
}
function aviso(t) { const a = $('aviso'); a.textContent = t; a.style.display = t ? 'block' : 'none'; }

// ---------------- sonidos (generados, sin archivos) ----------------
let ac = null;
function audioListo() { if (!ac) { try { ac = new AudioContext(); } catch { /* sin audio */ } } else if (ac.state === 'suspended') ac.resume(); }
function sonido(tipo) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination); const t = ac.currentTime;
  const s = { moneda: [988, 1319, 0.12, 'square', 0.06], salto: [300, 620, 0.18, 'triangle', 0.12], golpe: [180, 60, 0.4, 'sawtooth', 0.18], tic: [660, 660, 0.12, 'sine', 0.12], ya: [880, 1320, 0.3, 'sine', 0.14] }[tipo];
  o.type = s[3]; o.frequency.setValueAtTime(s[0], t); o.frequency.exponentialRampToValueAtTime(s[1], t + s[2]);
  g.gain.setValueAtTime(s[4], t); g.gain.exponentialRampToValueAtTime(0.001, t + s[2] + 0.05); o.start(t); o.stop(t + s[2] + 0.06);
}

// ---------------- HUD ----------------
function actualizarHUD() {
  $('puntos').textContent = String(Math.floor(puntos)).padStart(5, '0');
  $('monedas').textContent = monedas; $('mult').textContent = 'x' + mult;
}
function perder(que) {
  estado = 'fin'; golpe = 1; temblor = 0.5; sonido('golpe');
  const p = Math.floor(puntos); const nuevo = p > record; if (nuevo) { record = p; localStorage.setItem('corre-record', String(p)); }
  const titulos = { bus: '¡Te agarró el rapidito!', valla: '¡Te tropezaste, cipote!', ropa: '¡Te enredaste en la ropa!' };
  setTimeout(() => {
    $('finTitulo').textContent = nuevo ? '¡Récord nuevo!' : titulos[que];
    $('finSub').textContent = `Hiciste ${p.toLocaleString('es-HN')} puntos y agarraste ${monedas} monedas · Récord: ${record.toLocaleString('es-HN')}`;
    $('fin').classList.remove('oculto');
    enviar({ t: 'fin', puntos: p, monedas, nuevo });
  }, 900);
}

// ---------------- ciclo ----------------
let antes = performance.now();
function ciclo(ahora) {
  const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora;
  const w = innerWidth, h = innerHeight;
  if (renderer && (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio()))) { renderer.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix(); }

  const corriendo = estado === 'jugando';
  const v = corriendo ? velocidad : estado === 'espera' ? 7 : 0;
  if (corriendo) {
    tiempo += dt; distancia += v * dt;
    velocidad = Math.min(30, 14 + distancia / 120);
    mult = Math.min(9, 1 + Math.floor(tiempo / 20));
    puntos += v * dt * mult;
    siguienteSpawn -= v * dt;
    if (siguienteSpawn <= 0) siguienteSpawn = generar(-110);
  }
  if (estado === 'espera' && Math.random() < 0.01 && objetos.length < 10) generar(-110);

  // mover el mundo
  texCalle.offset.y += (v * dt) / 12; texAcera.offset.y += (v * dt) / 4;
  for (const c of casas) { c.position.z += v * dt; if (c.position.z > 25) { let minZ = Infinity; for (const o of casas) if (Math.sign(o.position.x) === Math.sign(c.position.x)) minZ = Math.min(minZ, o.position.z - o.userData.ancho / 2); c.position.z = minZ - c.userData.ancho / 2 - 0.3; } }
  for (const p of postes) { p.position.z += v * dt; if (p.position.z > 20) p.position.z -= 176; }

  // jugador
  agachado = (tiempo < agachaHasta || celAgachado) && corriendo;
  x += (carrilObj * CARRIL - x) * Math.min(1, dt * 12);
  if (corriendo || estado === 'espera') { vy -= 28 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0; }
  jugador.position.set(x, y, 0);
  sombra.position.x = x; sombra.scale.setScalar(1 - Math.min(0.5, y / 3));
  const fase = performance.now() / 1000 * (v ? 9 + v * 0.25 : 0);
  const paso = v && y === 0 ? Math.sin(fase) : 0;
  piernaI.rotation.x = paso * 0.9; piernaD.rotation.x = -paso * 0.9; brazoI.rotation.x = -paso * 0.8; brazoD.rotation.x = paso * 0.8;
  if (y > 0) { piernaI.rotation.x = -0.9; piernaD.rotation.x = 0.4; brazoI.rotation.x = brazoD.rotation.x = -2.4; }
  cuerpoJ.scale.y += ((agachado ? 0.55 : 1) - cuerpoJ.scale.y) * Math.min(1, dt * 18);
  cuerpoJ.rotation.x = agachado ? -0.35 : 0;
  jugador.rotation.z = (carrilObj * CARRIL - x) * -0.08;
  if (estado === 'fin') { jugador.rotation.x = Math.min(1.4, jugador.rotation.x + dt * 4); } else jugador.rotation.x = 0;

  // objetos
  for (const o of objetos) {
    o.m.position.z += (v + (corriendo ? o.vz : 0)) * dt;
    if (o.tipo === 'moneda') o.m.rotation.y += dt * 4;
  }
  if (corriendo) {
    for (const o of objetos) {
      const dz = Math.abs(o.m.position.z);
      if (dz > o.largo / 2 + 0.35) continue;
      const mismo = o.carril === 9 || Math.abs(o.carril * CARRIL - x) < 1.1;
      if (!mismo) continue;
      if (o.tipo === 'moneda') { if (Math.abs(o.m.position.y - (y + 1)) < 1.3) { o.cogida = true; monedas++; puntos += 10 * mult; sonido('moneda'); } }
      else if (o.tipo === 'bus') { perder('bus'); break; }
      else if (o.tipo === 'valla' && y < 0.75) { perder('valla'); break; }
      else if (o.tipo === 'ropa' && !agachado) { perder('ropa'); break; }
    }
  }
  objetos = objetos.filter((o) => { if (o.cogida || o.m.position.z > 18) { quitar(o); return false; } return true; });

  // cámara detrás del cipote
  temblor = Math.max(0, temblor - dt);
  const tx = x * 0.55 + (Math.random() - 0.5) * temblor * 0.6;
  camara.position.set(tx, 4.6 + y * 0.35, 7.8);
  camara.lookAt(x * 0.45, 1.4 + y * 0.2, -8);
  if (renderer) renderer.render(escena, camara);
  if (corriendo || estado === 'fin') actualizarHUD();
  requestAnimationFrame(ciclo);
}
requestAnimationFrame(ciclo);

// ---------------- conexión con el cel (PeerJS) ----------------
let conexion = null;
function enviar(m) { try { conexion?.open && conexion.send(m); } catch { /* nada */ } }
const esq = $('esqueleto'), eg = esq.getContext('2d');
function dibujarEsqueleto(p) {
  esq.style.display = 'block'; eg.clearRect(0, 0, 140, 180);
  const P = (i) => [p[i * 2] * 140, p[i * 2 + 1] * 180];
  const lineas = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [1, 7], [2, 8], [7, 8], [7, 9], [8, 10], [9, 11], [10, 12]];
  eg.strokeStyle = '#fff'; eg.lineWidth = 4; eg.lineCap = 'round';
  for (const [a, b] of lineas) { const A = P(a), B = P(b); if (A[0] < 0 || B[0] < 0) continue; eg.beginPath(); eg.moveTo(A[0], A[1]); eg.lineTo(B[0], B[1]); eg.stroke(); }
  const c = P(0); if (c[0] >= 0) { eg.fillStyle = '#E5262E'; eg.beginPath(); eg.arc(c[0], c[1], 9, 0, Math.PI * 2); eg.fill(); }
}
function alMensaje(m) {
  audioListo();
  if (m.t === 'carril') { if (estado === 'jugando') carrilObj = m.v; }
  else if (m.t === 'izq') izq(); else if (m.t === 'der') der();
  else if (m.t === 'salto') brincar();
  else if (m.t === 'agacha') { if (m.v === undefined) agacharse(); else celAgachado = !!m.v; }
  else if (m.t === 'manos' || m.t === 'jugar') empezarOtra();
  else if (m.t === 'pausa') pausar();
  else if (m.t === 'esq') dibujarEsqueleto(m.p);
  else if (m.t === 'listo') aviso('');
  else if (m.t === 'aviso') aviso(m.v);
}
function estadoCel(on, texto) { $('estadoCel').classList.toggle('on', on); $('estadoTxt').textContent = texto; }
function conectar(intento = 0) {
  const codigo = String(1000 + Math.floor(Math.random() * 9000));
  const peer = new window.Peer('faayu-corre-' + codigo);
  peer.on('open', () => {
    $('codigo').textContent = codigo;
    const url = new URL('cel.html', location.href); url.searchParams.set('c', codigo);
    const qr = qrcode(0, 'M'); qr.addData(url.href); qr.make();
    $('qr').src = qr.createDataURL(8, 2);
    $('link').textContent = url.host + url.pathname.replace(/[^/]*$/, '') + 'cel.html';
  });
  peer.on('connection', (c) => {
    conexion?.close(); conexion = c;
    c.on('open', () => { estadoCel(true, 'Cel conectado'); enviar({ t: 'hola', estado }); });
    c.on('data', alMensaje);
    c.on('close', () => { estadoCel(false, 'Se desconectó el cel'); esq.style.display = 'none'; if (estado === 'jugando') pausar(); });
  });
  peer.on('disconnected', () => peer.reconnect());
  peer.on('error', (e) => { if (e.type === 'unavailable-id' && intento < 5) { peer.destroy(); conectar(intento + 1); } else { estadoCel(false, 'Sin conexión con el servidor de prueba · revisá el internet'); $('codigo').textContent = 'sin red'; } });
}
conectar();
reiniciar();
