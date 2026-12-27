// Combate en Casa · motor de la Invasión (basado en el motor de Comando Catracho).
// Robots que entran a la casa, se cubren detrás de barricadas y se asoman a disparar, con drones de apoyo.
// Robot de prueba: RobotExpressive de Quaternius (CC0). Se cambia por los personajes comprados.
// Mundo anclado al giroscopio del teléfono (3 ejes). Sin cámara, se dibuja un cuarto.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as MOD from '../../comando/js/modelos.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const ENEMIGOS = {
  avispa: { crea: MOD.avispa, vida: 60, puntos: 100, vel: 2.6, dist: [4.5, 8], alto: [-0.2, 1.8], cada: [2.4, 3.8], carga: 0.7, rafaga: 1, danio: 7, puntería: 0.42 },
  centinela: { crea: MOD.centinela, vida: 170, puntos: 250, vel: 1.6, dist: [6, 9.5], alto: [0.4, 2.4], cada: [3.2, 4.6], carga: 0.9, rafaga: 3, danio: 6, puntería: 0.34 },
  robot: { robot: true, vida: 130, puntos: 150, vel: 1.5, cada: [2.0, 3.2], carga: 0.55, rafaga: 2, danio: 4, puntería: 0.3, color: 0x5C6352, acento: 0x2A2C2E },
  robotPlata: { robot: true, vida: 180, puntos: 220, vel: 1.9, cada: [1.8, 2.8], carga: 0.5, rafaga: 3, danio: 4, puntería: 0.32, color: 0xB8BDC4, acento: 0x1C1E21 },
  titan: { robot: true, titan: true, vida: 1300, puntos: 1500, vel: 0.9, cada: [2.2, 3.0], carga: 0.9, rafaga: 4, danio: 5, puntería: 0.33, jefe: true, nombre: 'El Titán', escala: 1.22, color: 0xD99A1E, acento: 0x232323 },
  halcon: { crea: MOD.halcon, vida: 1800, puntos: 1500, vel: 1.1, dist: [7.5, 10], alto: [1.4, 3.2], cada: [2.6, 3.6], carga: 1.1, rafaga: 4, danio: 6, puntería: 0.38, jefe: true, nombre: 'El Halcón' },
};
const OLEADAS = [
  { titulo: 'Oleada 1', cola: ['robot', 'robot', 'avispa', 'robot', 'avispa', 'robot'], max: 3 },
  { titulo: 'Oleada 2', cola: ['robot', 'robotPlata', 'avispa', 'robot', 'centinela', 'robotPlata', 'robot'], max: 4 },
  { titulo: 'Jefe final', cola: ['titan', 'robot', 'robotPlata'], max: 3, jefe: true },
];
const VISTA = { // dónde va el arma frente a la cámara
  pistola: [0.14, -0.13, -0.38],
  rifle: [0.2, -0.19, -0.26],
  escopeta: [0.2, -0.19, -0.26],
  francotirador: [0.2, -0.2, -0.26],
};
const OJO = 1.45; // altura de los ojos sobre el piso
const az = (a, b) => a + Math.random() * (b - a);
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

// junta las piezas fijas en pocas mallas (más rápido en teléfonos)
function fusionar(raiz, conservar) {
  raiz.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert();
  const porMat = new Map();
  const quitar = [];
  raiz.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p && p !== raiz; p = p.parent) if (conservar.has(p)) return;
    let g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!porMat.has(o.material)) porMat.set(o.material, []);
    porMat.get(o.material).push(g);
    quitar.push(o);
  });
  quitar.forEach((o) => { o.parent.remove(o); o.geometry.dispose(); });
  for (const [mat, gs] of porMat) {
    const g = mergeGeometries(gs, false);
    gs.forEach((x) => x.dispose());
    if (g) raiz.add(new THREE.Mesh(g, mat));
  }
  return raiz;
}

function textura(t, dibujar) {
  const c = document.createElement('canvas'); c.width = c.height = t;
  dibujar(c.getContext('2d'), t);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}
function radial(x, t, paradas) {
  const g = x.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
  paradas.forEach(([p, c]) => g.addColorStop(p, c));
  x.fillStyle = g; x.fillRect(0, 0, t, t);
}

export function crearMotor({ lienzo, capa, enviar, sonido, render: renderPrueba }) {
  // ───── render ─────
  const render = renderPrueba || new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'high-performance' });
  render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  render.toneMapping = THREE.ACESFilmicToneMapping;
  render.toneMappingExposure = 1.05;
  render.outputColorSpace = THREE.SRGBColorSpace;
  render.autoClear = false;
  render.setClearColor(0x000000, 0);

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 220);
  camara.rotation.order = 'YXZ';
  const escenaArma = new THREE.Scene();
  const camaraArma = new THREE.PerspectiveCamera(52, 16 / 9, 0.01, 10);
  if (!renderPrueba) {
    const pmrem = new THREE.PMREMGenerator(render);
    const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    escena.environment = entorno; escenaArma.environment = entorno;
  }
  escena.add(new THREE.HemisphereLight(0xffffff, 0x6b6b70, 0.7));
  const sol = new THREE.DirectionalLight(0xffffff, 1.6); sol.position.set(3, 6, 2); escena.add(sol);
  escenaArma.add(new THREE.HemisphereLight(0xffffff, 0x404048, 0.8));
  const luzArma = new THREE.DirectionalLight(0xffffff, 1.8); luzArma.position.set(-1, 2, 1.5); escenaArma.add(luzArma);
  const fogonazoLuz = new THREE.PointLight(0xffb060, 0, 2.5, 2); escenaArma.add(fogonazoLuz);
  const destello = new THREE.PointLight(0xff8a30, 0, 14, 2); escena.add(destello);

  const M = MOD.materiales();

  // ───── robots (personaje 3D con huesos y animaciones) ─────
  const ROBOT = { escena: null, anims: [], escala: 1, alto: 1 };
  new GLTFLoader().load(new URL('../modelos/robot.glb', import.meta.url).href, (g) => {
    ROBOT.escena = g.scene; ROBOT.anims = g.animations;
    // alto real medido con los huesos (la caja del modelo con esqueleto no es confiable)
    g.scene.updateMatrixWorld(true);
    let lo = Infinity, hi = -Infinity; const v = new THREE.Vector3();
    g.scene.traverse((o) => { if (o.isBone) { o.getWorldPosition(v); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } });
    const h = (hi - lo) * 1.12;
    ROBOT.alto = 1.9; ROBOT.escala = 0.44 * ROBOT.alto / (h > 0.01 ? h : 4.4); // 0.44: los huesos de este robot de prueba no llegan a la punta de la cabeza
  });
  const matsRobot = new Map();
  function pintarRobot(obj, def) {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      const clave = def.color + ':' + o.material.name;
      if (!matsRobot.has(clave)) {
        const m = o.material.clone();
        if (m.name === 'Main') { m.color.setHex(def.color); m.metalness = 0.55; m.roughness = 0.45; }
        else if (m.name === 'Grey') { m.color.setHex(def.acento); m.metalness = 0.6; m.roughness = 0.5; }
        else { m.color.setHex(0x0B0B0C); m.emissive = new THREE.Color(0xE5262E); m.emissiveIntensity = 0.35; }
        matsRobot.set(clave, m);
      }
      o.material = matsRobot.get(clave);
      if (o.name === 'Head' || o.parent?.name === 'Head') o.userData.critico = true;
    });
  }

  // ───── sombra de contacto: pega los pies al piso de la casa ─────
  const texSombra = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.55, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  })();
  const matSombra = new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false });
  const geoSombra = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function sombraPiso(radio, ancho = 1) {
    const m = new THREE.Mesh(geoSombra, matSombra); m.scale.set(radio * 2 * ancho, 1, radio * 2); m.position.y = -OJO + 0.012; m.renderOrder = -1;
    escena.add(m); return m;
  }

  // ───── barricadas de la casa (donde se esconden los robots) ─────
  let barricadas = [];
  const matConcreto = new THREE.MeshStandardMaterial({ color: 0x2B2E34, roughness: 0.55, metalness: 0.5 });
  const matFranja = new THREE.MeshStandardMaterial({ color: 0x1a0506, emissive: 0xE5262E, emissiveIntensity: 1.6, roughness: 0.4 });
  function ponerBarricadas() {
    barricadas.forEach((b) => { escena.remove(b.obj); escena.remove(b.sombra); }); barricadas = [];
    const base = yawVista();
    [-0.95, -0.35, 0.3, 0.9].forEach((da) => {
      const ang = base + da * 1.1 + az(-0.08, 0.08), d = az(3.2, 4.6);
      const g = new THREE.Group();
      const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 0.34), matConcreto); cuerpo.position.y = 0.475; g.add(cuerpo);
      const pie = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.6), matConcreto); pie.position.y = 0.09; g.add(pie);
      const franja = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 0.36), matFranja); franja.position.y = 0.82; g.add(franja);
      g.position.set(Math.sin(ang) * d, -OJO, -Math.cos(ang) * d);
      g.lookAt(0, -OJO, 0);
      g.userData.barricada = true;
      escena.add(g);
      const sb = sombraPiso(0.55, 1.9); sb.position.x = g.position.x; sb.position.z = g.position.z; sb.rotation.y = g.rotation.y;
      barricadas.push({ obj: g, ang, d, ocupada: null, sombra: sb });
    });
  }
  const ctx = capa.getContext('2d');

  // texturas hechas a mano
  const TX = {
    fuego: textura(128, (x, t) => radial(x, t, [[0, 'rgba(255,255,235,1)'], [0.18, 'rgba(255,214,120,1)'], [0.45, 'rgba(255,120,30,0.85)'], [0.75, 'rgba(150,40,10,0.35)'], [1, 'rgba(60,10,0,0)']])),
    humo: textura(128, (x, t) => {
      for (let i = 0; i < 14; i++) {
        const r = t * az(0.12, 0.3), cx = t / 2 + az(-0.18, 0.18) * t, cy = t / 2 + az(-0.18, 0.18) * t;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, 'rgba(70,70,72,0.35)'); g.addColorStop(1, 'rgba(70,70,72,0)');
        x.fillStyle = g; x.fillRect(0, 0, t, t);
      }
    }),
    chispa: textura(32, (x, t) => radial(x, t, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,220,140,1)'], [1, 'rgba(255,140,40,0)']])),
    boca: textura(128, (x, t) => {
      radial(x, t, [[0, 'rgba(255,255,230,1)'], [0.2, 'rgba(255,210,110,0.95)'], [0.5, 'rgba(255,130,30,0.35)'], [1, 'rgba(255,90,0,0)']]);
      x.translate(t / 2, t / 2); x.fillStyle = 'rgba(255,230,160,0.9)';
      for (let i = 0; i < 5; i++) { x.rotate(Math.PI * 2 / 5); x.beginPath(); x.moveTo(-5, 0); x.lineTo(0, -t * 0.48); x.lineTo(5, 0); x.fill(); }
    }),
    laser: textura(32, (x, t) => radial(x, t, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,60,50,1)'], [1, 'rgba(255,0,0,0)']])),
    anillo: textura(128, (x, t) => { x.strokeStyle = 'rgba(255,190,60,0.9)'; x.lineWidth = 6; x.beginPath(); x.arc(t / 2, t / 2, t * 0.4, 0, Math.PI * 2); x.stroke(); }),
  };
  const matSprite = (map, aditivo = true, op = 1) => new THREE.SpriteMaterial({ map, transparent: true, opacity: op, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending });

  // ───── cuarto de reserva (cuando no hay cámara) ─────
  const cuarto = new THREE.Group();
  {
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: 0x9c8c78, roughness: 0.8 }));
    piso.rotation.x = -Math.PI / 2; piso.position.y = -OJO; cuarto.add(piso);
    const pared = new THREE.MeshStandardMaterial({ color: 0xe9e4dc, roughness: 0.95 });
    [[0, -7, 0], [0, 7, Math.PI], [-7, 0, Math.PI / 2], [7, 0, -Math.PI / 2]].forEach(([x, z, r]) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.2), pared); p.position.set(x, 2.1 - OJO, z); p.rotation.y = r; cuarto.add(p);
    });
    const techo = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), pared); techo.rotation.x = Math.PI / 2; techo.position.y = 4.2 - OJO; cuarto.add(techo);
    const ventana = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.6), new THREE.MeshStandardMaterial({ color: 0xbfe0ff, emissive: 0xa9d4ff, emissiveIntensity: 1.2 }));
    ventana.position.set(0, 1.9 - OJO, -6.98); cuarto.add(ventana);
    const tela = new THREE.MeshStandardMaterial({ color: 0x8a3b2e, roughness: 0.9 });
    const sofa = new THREE.Group();
    sofa.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.9), tela));
    const resp = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.22), tela); resp.position.set(0, 0.45, 0.34); sofa.add(resp);
    sofa.position.set(-3.2, 0.22 - OJO, -4.5); sofa.rotation.y = 0.5; cuarto.add(sofa);
    const mesa = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.7), new THREE.MeshStandardMaterial({ color: 0x6a4527, roughness: 0.6 }));
    mesa.position.set(2.5, 0.75 - OJO, -3.5); cuarto.add(mesa);
    const foco = new THREE.PointLight(0xfff1d6, 18, 16, 2); foco.position.set(0, 3.6 - OJO, -2); cuarto.add(foco);
    cuarto.visible = false;
    escena.add(cuarto);
  }

  // ───── mirada: giroscopio + arrastre ─────
  const giro = { activo: false, q: new THREE.Quaternion(), meta: new THREE.Quaternion(), giroOffset: 0 };
  const arrastre = { yaw: 0, pitch: 0 };
  const _e = new THREE.Euler(), _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), _z = new THREE.Vector3(0, 0, 1), _arr = new THREE.Vector3();
  const _qYaw = new THREE.Quaternion(), _qPitch = new THREE.Quaternion(), _Y = new THREE.Vector3(0, 1, 0), _X = new THREE.Vector3(1, 0, 0);
  function orientacionPantalla() {
    const a = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0);
    return THREE.MathUtils.degToRad(a);
  }
  function alGirar(ev) {
    if (ev.alpha == null && ev.beta == null) return;
    const a = THREE.MathUtils.degToRad(ev.alpha || 0), b = THREE.MathUtils.degToRad(ev.beta || 0), g = THREE.MathUtils.degToRad(ev.gamma || 0);
    _e.set(b, a, -g, 'YXZ');
    giro.meta.setFromEuler(_e).multiply(_q1).multiply(_q0.setFromAxisAngle(_z, -orientacionPantalla()));
    // seguro: si el teléfono reporta mal de qué lado está acostado, la imagen saldría de cabeza; se endereza sola
    _arr.set(0, 1, 0).applyQuaternion(giro.meta);
    if (_arr.y < -0.25) giro.volteo = !giro.volteo ? true : giro.volteo;
    if (giro.volteo) {
      giro.meta.multiply(_q0.setFromAxisAngle(_z, Math.PI));
      _arr.set(0, 1, 0).applyQuaternion(giro.meta);
      if (_arr.y < -0.25) { giro.volteo = false; giro.meta.multiply(_q0.setFromAxisAngle(_z, Math.PI)); }
    }
    if (!giro.activo) { giro.activo = true; giro.q.copy(giro.meta); centrar(); }
  }
  function centrar() { // lo que el jugador ve ahora queda como "al frente"
    if (giro.activo) {
      const v = new THREE.Vector3(0, 0, -1).applyQuaternion(giro.q);
      giro.giroOffset = -Math.atan2(-v.x, -v.z);
      arrastre.yaw = 0;
    } else { arrastre.yaw = 0; arrastre.pitch = 0; }
  }
  function activarGiro() { window.addEventListener('deviceorientation', alGirar); }
  function mirar(dx, dy) { // en píxeles de pantalla
    const k = 0.0042 * (zoom ? 0.3 : 1);
    arrastre.yaw -= dx * k;
    if (!giro.activo) arrastre.pitch = lim(arrastre.pitch - dy * k, -1.2, 1.2);
  }

  // ───── estado del juego ─────
  let jugando = false, pausado = false, terminado = false;
  let vida = 100, tiempoSinGolpe = 0, puntos = 0, bajas = 0, disparos = 0, aciertos = 0, tiempo = 0;
  let granadas = 2;
  let oleada = 0, cola = [], esperaSpawn = 0, descanso = 0, jefeVivo = null, ayudantes = 0;
  const enemigos = [];
  const efectos = [];
  const numeros = [];
  let cajas = [];
  let golpeRojo = 0, golpeAng = null, marca = 0, marcaFuerte = false, apuntaEnemigo = false, apuntaCaja = null;

  // armas en mano
  const armas = {}; // id -> {def, obj, cargador, reserva, boca}
  let armaId = 'pistola', principal = 'rifle', disparando = false, yaDisparo = false, proximo = 0, recargando = 0, cambiando = 0, retroceso = 0, abrir = 0, zoom = false;
  const soporte = new THREE.Group(); escenaArma.add(soporte); // se mueve con el balanceo
  const flashBoca = new THREE.Sprite(matSprite(TX.boca)); flashBoca.visible = false; flashBoca.renderOrder = 5;
  const casquillos = [];
  const geoCasquillo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.02, 8);

  function prepararArma(id) {
    if (armas[id]) return armas[id];
    const def = { ...MOD.ARMAS[id], reserva: Infinity, ...(id === 'escopeta' ? { alcance: 20, dispersion: 0.05, danio: 16 } : {}), ...(id === 'pistola' ? { danio: 34 } : {}) };
    const obj = def.crea(M);
    const boca = obj.userData.boca.clone();
    obj.userData = {};
    fusionar(obj, new Set());
    obj.visible = false;
    soporte.add(obj);
    armas[id] = { def, obj, boca, cargador: def.cargador, reserva: def.reserva };
    return armas[id];
  }
  function ponerArma(id) {
    Object.values(armas).forEach((a) => { a.obj.visible = false; });
    armaId = id;
    const a = prepararArma(id);
    a.obj.visible = true;
    a.obj.position.set(...VISTA[id]);
    a.obj.add(flashBoca); flashBoca.position.copy(a.boca); flashBoca.scale.setScalar(id === 'pistola' ? 0.11 : 0.17);
    zoom = false;
  }

  // ───── enemigos ─────
  function crearEnemigo(tipo) {
    if (ENEMIGOS[tipo].robot && !ROBOT.escena) tipo = ENEMIGOS[tipo].jefe ? 'halcon' : 'avispa'; // si el robot aún no cargó
    if (ENEMIGOS[tipo].robot) return crearRobot(tipo);
    const def = ENEMIGOS[tipo];
    const obj = def.crea(M);
    const { rotores, punto, torre, radio } = obj.userData;
    obj.userData = {};
    fusionar(obj, new Set([...rotores, punto, ...(torre ? [torre] : [])]));
    punto.userData.critico = true;
    const ang = az(-1.1, 1.1) + yawVista();
    const e = {
      tipo, def, obj, rotores, punto, torre, radio,
      vida: def.vida, estado: 'entrando', t: 0,
      ang, dist: az(...def.dist), alto: az(...def.alto),
      prox: az(1.6, 3), carga: 0, quedan: 0, entreTiros: 0, cambio: az(2, 4), vel: new THREE.Vector3(), herido: 0,
    };
    obj.position.set(Math.sin(e.ang) * 16, e.alto + 4, -Math.cos(e.ang) * 16);
    escena.add(obj);
    enemigos.push(e);
    if (def.jefe) { jefeVivo = e; enviar('aviso', { texto: `¡Llegó ${def.nombre}!` }); sonido.aviso(); }
    return e;
  }
  function crearRobot(tipo) {
    const def = ENEMIGOS[tipo];
    const obj = SkeletonUtils.clone(ROBOT.escena);
    const esc = ROBOT.escala * (def.escala || 1);
    obj.scale.setScalar(esc);
    pintarRobot(obj, def);
    const mixer = new THREE.AnimationMixer(obj);
    const acc = {};
    for (const clip of ROBOT.anims) acc[clip.name] = mixer.clipAction(clip);
    ['Death', 'Sitting', 'Standing', 'Jump'].forEach((n) => { if (acc[n]) { acc[n].setLoop(THREE.LoopOnce); acc[n].clampWhenFinished = true; } });
    const punto = new THREE.Object3D(); let mano = null;
    obj.traverse((o) => { if (!mano && o.isBone && /Hand\.?R|HandR|Hand_R/.test(o.name)) mano = o; });
    (mano || obj).add(punto);
    const libre = barricadas.filter((b) => !b.ocupada);
    const cub = def.titan || !libre.length ? null : libre[Math.floor(Math.random() * libre.length)];
    const angEntrada = (cub ? cub.ang : yawVista() + az(-0.9, 0.9)) + az(-0.5, 0.5);
    const e = {
      tipo, def, obj, rotores: [], punto, torre: null, radio: 0.9, robot: true, mixer, acc, anim: null, altura: ROBOT.alto * (def.escala || 1), sombra: sombraPiso(0.75 * (def.escala || 1)),
      vida: def.vida, estado: 'entrando', t: 0, cub, fase: 'caminando', tf: 0, lado: Math.random() < 0.5 ? -1 : 1,
      ang: cub ? cub.ang : yawVista() + az(-0.6, 0.6), dist: cub ? cub.d + 0.65 : az(5.8, 6.6), alto: 0,
      prox: az(1.2, 2.2), carga: 0, quedan: 0, entreTiros: 0, cambio: az(4, 7), vel: new THREE.Vector3(), herido: 0,
    };
    if (cub) cub.ocupada = e;
    obj.position.set(Math.sin(angEntrada) * 9, -OJO, -Math.cos(angEntrada) * 9);
    escena.add(obj);
    enemigos.push(e);
    animar(e, 'Running');
    if (def.jefe) { jefeVivo = e; enviar('aviso', { texto: `¡Llegó ${def.nombre}!` }); sonido.aviso(); }
    else if (Math.random() < 0.5) enviar('aviso', { texto: 'Entraron robots a la casa' });
    return e;
  }
  function animar(e, nombre, fundido = 0.25) {
    if (e.anim === nombre || !e.acc[nombre]) return;
    const nueva = e.acc[nombre];
    nueva.reset().setEffectiveWeight(1).fadeIn(fundido).play();
    if (e.anim && e.acc[e.anim]) e.acc[e.anim].fadeOut(fundido);
    e.anim = nombre;
  }
  const _m = new THREE.Vector3(), _l = new THREE.Vector3();
  function metaRobot(e) {
    // detrás de la barricada (más lejos del jugador); al asomarse sale de lado
    const lat = e.fase === 'asomado' ? e.lado * 0.95 : 0;
    const a = e.ang, d = e.dist;
    return _m.set(Math.sin(a) * d + Math.cos(a) * lat, -OJO, -Math.cos(a) * d + Math.sin(a) * lat);
  }
  function moverRobot(e, dt) {
    const o = e.obj; e.t += dt; e.mixer.update(dt);
    e.sombra.position.x = o.position.x; e.sombra.position.z = o.position.z;
    e.herido = Math.max(0, e.herido - dt);
    if (e.estado === 'cayendo') {
      animar(e, 'Death', 0.15);
      if (e.t > (e.def.jefe ? 2.4 : 1.9)) {
        explosion(o.position.clone().add(_l.set(0, e.altura * 0.5, 0)), e.def.jefe ? 2.2 : 0.9);
        if (e.cub && e.cub.ocupada === e) e.cub.ocupada = null;
        quitarEnemigo(e);
      }
      return;
    }
    const meta = metaRobot(e);
    _l.subVectors(meta, o.position); _l.y = 0;
    const lejos = _l.length();
    const vmax = e.estado === 'entrando' ? e.def.vel * 1.6 : e.def.vel;
    if (lejos > 0.08) {
      const paso = Math.min(lejos, vmax * dt);
      o.position.addScaledVector(_l.normalize(), paso);
      if (e.fase === 'caminando' || e.estado === 'entrando') animar(e, lejos > 2 ? 'Running' : 'Walking');
    }
    // siempre mira al jugador cuando está cerca de su puesto; si corre, mira hacia donde va
    if (lejos > 1.2) o.lookAt(o.position.x + _l.x, o.position.y, o.position.z + _l.z);
    else o.lookAt(0, -OJO, 0);
    if (e.estado === 'entrando') {
      if (lejos < 0.25) { e.estado = 'vivo'; e.fase = e.cub ? 'cubierto' : 'asomado'; e.tf = az(1.2, 2.4); animar(e, e.cub ? 'Sitting' : 'Idle'); }
      return;
    }
    // turnos: cubierto (agachado detrás) ↔ asomado (sale de lado y dispara)
    e.tf -= dt;
    if (e.cub) {
      if (e.fase === 'cubierto') {
        if (lejos < 0.15) animar(e, 'Sitting');
        if (e.tf <= 0) { e.fase = 'asomado'; e.tf = az(1.8, 2.8); e.lado = Math.random() < 0.5 ? -1 : 1; e.prox = az(0.2, 0.6); animar(e, 'Walking'); }
      } else {
        if (lejos < 0.15 && e.anim !== 'Punch') animar(e, 'Idle');
        if (e.tf <= 0) {
          // a veces se cambia de barricada para que no sea predecible
          const libre = barricadas.filter((b) => !b.ocupada);
          if (libre.length && Math.random() < 0.25) {
            e.cub.ocupada = null; e.cub = libre[Math.floor(Math.random() * libre.length)]; e.cub.ocupada = e;
            e.ang = e.cub.ang; e.dist = e.cub.d + 0.65; e.fase = 'caminando'; e.estado = 'entrando';
          } else { e.fase = 'cubierto'; e.tf = az(1.4, 2.8); animar(e, 'Walking'); }
          return;
        }
      }
    } else {
      // sin barricada (el Titán): avanza despacio y se mueve de lado
      e.cambio -= dt;
      if (e.cambio <= 0) { e.cambio = az(3, 5); e.ang += az(-0.5, 0.5); e.dist = Math.max(5.4, e.dist - az(0, 0.4)); }
      if (lejos < 0.15 && e.anim !== 'Punch') animar(e, 'Idle');
      if (lejos >= 0.15) animar(e, 'Walking');
    }
    // dispara solo cuando está asomado
    if (e.fase !== 'asomado' && e.cub) return;
    if (e.quedan > 0) {
      e.entreTiros -= dt;
      if (e.entreTiros <= 0) { tiroEnemigo(e); e.quedan--; e.entreTiros = 0.18; }
      return;
    }
    if (e.carga > 0) { e.carga -= dt; if (e.carga <= 0) { e.quedan = e.def.rafaga; e.entreTiros = 0; animar(e, 'Punch', 0.1); setTimeout(() => { if (e.anim === 'Punch') animar(e, 'Idle'); }, 700); } return; }
    e.prox -= dt;
    if (e.prox <= 0) { e.prox = az(...e.def.cada); e.carga = e.def.carga; if (e.def.jefe) sonido.aviso(); }
  }
  function yawVista() { const v = new THREE.Vector3(); camara.getWorldDirection(v); return Math.atan2(v.x, -v.z); }

  function quitarEnemigo(e) {
    escena.remove(e.obj);
    if (e.robot) { escena.remove(e.sombra); e.mixer.stopAllAction(); if (e.cub && e.cub.ocupada === e) e.cub.ocupada = null; }
    else e.obj.traverse((o) => { if (o.isMesh && !o.userData.critico) o.geometry.dispose(); });
    enemigos.splice(enemigos.indexOf(e), 1);
  }

  function herir(e, danio, punto, critico) {
    if (e.estado !== 'vivo' && e.estado !== 'entrando') return;
    e.vida -= danio; e.herido = 2.5;
    numeros.push({ p: punto.clone(), txt: String(Math.round(danio)), t: 0, critico });
    chispas(punto, critico ? 14 : 7);
    marca = 0.16; marcaFuerte = critico;
    sonido[critico ? 'marca' : 'impacto']();
    if (e.vida <= 0) matar(e);
  }
  function matar(e) {
    e.estado = 'cayendo'; e.t = 0;
    puntos += e.def.puntos; bajas++;
    marca = 0.3; marcaFuerte = true;
    e.vel.set(az(-1, 1), 1.2, az(-1, 1));
    if (e === jefeVivo) jefeVivo = null;
    if (e.tipo === 'avispa' && oleada === 2) ayudantes = Math.max(0, ayudantes - 1);
  }

  // ───── efectos ─────
  function sprite(map, pos, escala, aditivo, vida, upd, op = 1) {
    const s = new THREE.Sprite(matSprite(map, aditivo, op));
    s.position.copy(pos); s.scale.setScalar(escala); s.material.rotation = Math.random() * 6.28;
    escena.add(s);
    efectos.push({ s, t: 0, vida, upd });
  }
  function chispas(p, n) {
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(az(-1, 1), az(-0.4, 1.2), az(-1, 1)).normalize().multiplyScalar(az(2, 6));
      sprite(TX.chispa, p, 0.05, true, az(0.18, 0.4), (f, dt) => { f.s.position.addScaledVector(v, dt); v.y -= 9 * dt; f.s.material.opacity = 1 - f.t / f.vida; });
    }
  }
  function explosion(p, fuerza = 1) {
    sonido.explosion(fuerza);
    if (navigator.vibrate) navigator.vibrate(fuerza > 1 ? [60, 30, 90] : 45);
    destello.position.copy(p); destello.intensity = 60 * fuerza;
    for (let i = 0; i < 9 * fuerza; i++) {
      const v = new THREE.Vector3(az(-1, 1), az(-0.5, 1), az(-1, 1)).multiplyScalar(az(0.6, 2.2) * fuerza);
      const base = az(0.5, 0.9) * fuerza;
      sprite(TX.fuego, p.clone().addScaledVector(v, 0.12), base, true, az(0.45, 0.8), (f, dt) => {
        f.s.position.addScaledVector(v, dt); v.multiplyScalar(1 - 3 * dt);
        const k = f.t / f.vida; f.s.scale.setScalar(base * (1 + k * 1.6)); f.s.material.opacity = 1 - k * k;
      });
    }
    for (let i = 0; i < 7 * fuerza; i++) {
      const v = new THREE.Vector3(az(-0.6, 0.6), az(0.2, 1.1), az(-0.6, 0.6)).multiplyScalar(fuerza);
      const base = az(0.6, 1.1) * fuerza;
      sprite(TX.humo, p.clone(), base, false, az(1.6, 2.6), (f, dt) => {
        f.s.position.addScaledVector(v, dt); f.s.material.rotation += dt * 0.4;
        const k = f.t / f.vida; f.s.scale.setScalar(base * (1 + k * 2.2)); f.s.material.opacity = 0.85 * (1 - k);
      }, 0.85);
    }
    chispas(p, Math.round(16 * fuerza));
    // pedazos
    for (let i = 0; i < 8 * fuerza; i++) {
      const pz = new THREE.Mesh(new THREE.BoxGeometry(az(0.02, 0.06), az(0.01, 0.03), az(0.02, 0.07)), i % 2 ? M.carcasa : M.motor);
      pz.position.copy(p); escena.add(pz);
      const v = new THREE.Vector3(az(-1, 1), az(0, 1.4), az(-1, 1)).multiplyScalar(az(2, 5));
      const w = new THREE.Vector3(az(-9, 9), az(-9, 9), az(-9, 9));
      efectos.push({ s: pz, t: 0, vida: 1.6, compartido: true, upd: (f, dt) => {
        pz.position.addScaledVector(v, dt); v.y -= 9.8 * dt;
        pz.rotation.x += w.x * dt; pz.rotation.y += w.y * dt; pz.rotation.z += w.z * dt;
        if (pz.position.y < -OJO) { pz.position.y = -OJO; v.multiplyScalar(0.3); v.y = Math.abs(v.y); }
      } });
    }
  }
  function rayo(desde, hasta, color = 'laser', ancho = 0.035, vida = 0.12) {
    const d = hasta.clone().sub(desde), largo = d.length();
    const geo = new THREE.CylinderGeometry(ancho, ancho, largo, 6, 1, true);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: color === 'laser' ? 0xff3328 : 0xffe2a0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(desde).addScaledVector(d, 0.5); m.lookAt(hasta);
    escena.add(m);
    efectos.push({ s: m, t: 0, vida, upd: (f) => { mat.opacity = 0.9 * (1 - f.t / f.vida); } });
  }

  // ───── cajas de tiros ─────
  function ponerCaja() {
    const obj = MOD.cajaTiros(M); obj.userData = {};
    fusionar(obj, new Set());
    const a = yawVista() + az(-0.7, 0.7), d = az(2.2, 3);
    obj.position.set(Math.sin(a) * d, -OJO, -Math.cos(a) * d);
    obj.rotation.y = az(0, 6.28);
    const aro = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: TX.anillo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    aro.rotation.x = -Math.PI / 2; aro.position.y = 0.01; obj.add(aro);
    escena.add(obj);
    cajas.push({ obj, aro, t: 0 });
    enviar('aviso', { texto: 'Caja de tiros en el piso' });
  }
  function agarrar() {
    if (!apuntaCaja) return;
    const c = apuntaCaja;
    escena.remove(c.obj); cajas = cajas.filter((x) => x !== c);
    Object.values(armas).forEach((a) => {
      if (a.def.reserva !== Infinity) a.reserva = Math.floor(Math.min(a.def.reserva * 1.5, a.reserva + a.def.cargador * 3));
    });
    granadas = Math.min(3, granadas + 1);
    vida = Math.min(100, vida + 25);
    sonido.agarrar();
    enviar('aviso', { texto: '+ balas  + 1 granada  + 25 vida' });
    apuntaCaja = null;
  }

  // ───── disparar ─────
  const ray = new THREE.Raycaster();
  const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
  const bocaPantalla = { x: 0.24, y: -0.1 };
  function disparar() {
    const a = armas[armaId]; const def = a.def;
    a.cargador--; disparos++;
    camara.getWorldPosition(_o);
    const blancos = enemigos.filter((e) => e.estado === 'vivo' || e.estado === 'entrando');
    const objs = [...blancos.map((e) => e.obj), ...barricadas.map((b) => b.obj)];
    let acerto = false;
    for (let i = 0; i < def.perdigones; i++) {
      const disp = def.dispersion * (zoom ? 0.15 : 1) * (1 + abrir);
      _d.set(az(-1, 1) * disp, az(-1, 1) * disp, -1).normalize().applyQuaternion(camara.quaternion);
      ray.set(_o, _d); ray.far = def.alcance;
      const hits = ray.intersectObjects(objs, true);
      let e = null, punto = null, critico = false, dist = 0;
      if (hits.length) {
        const h = hits[0];
        e = blancos.find((b) => { let p = h.object; while (p && p !== b.obj) p = p.parent; return p === b.obj; });
        punto = h.point; dist = h.distance;
        critico = !!h.object.userData.critico;
        if (!e) { chispas(punto, 5); sonido.impacto(); } // le pegó a la barricada
      } else { // ayudita de puntería: si pasa muy cerca, cuenta (no a los robots agachados)
        let mejor = Infinity;
        for (const b of blancos) {
          if (b.robot && b.fase === 'cubierto') continue;
          const centro = b.robot ? _l.copy(b.obj.position).add(_m.set(0, b.altura * 0.55, 0)) : b.obj.position;
          const t = _p.copy(centro).sub(_o).dot(_d);
          if (t < 0 || t > def.alcance) continue;
          const cerca = _p.copy(_o).addScaledVector(_d, t).distanceTo(centro);
          const r = b.robot ? 0.32 * (b.def.escala || 1) : b.radio * 0.55 * b.obj.scale.x;
          if (cerca < r && t < mejor) { mejor = t; e = b; punto = _p.clone(); dist = t; }
        }
      }
      if (e) {
        acerto = true;
        let danio = def.danio * (critico ? 1.8 : 1);
        if (def.perdigones > 1) danio *= lim(1.15 - dist / def.alcance, 0.25, 1);
        herir(e, danio, punto, critico);
      }
      if (i < 2) {
        const fin = punto ? punto.clone() : _o.clone().addScaledVector(_d, Math.min(def.alcance, 25));
        // la bala sale de la punta del cañón que se ve en pantalla y va a la mira
        const desde = _p.set(bocaPantalla.x, bocaPantalla.y, 0.5).unproject(camara).sub(_o).normalize().multiplyScalar(0.75).add(_o).clone();
        rayo(desde, fin, 'bala', 0.011, 0.07);
      }
    }
    if (acerto) aciertos++;
    // retroceso y efectos del arma
    retroceso = Math.min(1.4, retroceso + 1);
    abrir = Math.min(1.5, abrir + (def.auto ? 0.18 : 0.5));
    flashBoca.visible = true; flashBoca.material.rotation = Math.random() * 6.28; fogonazoLuz.intensity = 3;
    a.obj.updateMatrixWorld(); fogonazoLuz.position.copy(a.boca).applyMatrix4(a.obj.matrixWorld);
    setTimeout(() => { flashBoca.visible = false; fogonazoLuz.intensity = 0; }, 45);
    if (armaId !== 'escopeta') casquillo(a);
    sonido.disparo(armaId);
    if (navigator.vibrate) navigator.vibrate(def.retroceso > 0.1 ? 28 : 12);
    if (a.cargador <= 0 && a.reserva > 0) setTimeout(recargar, 220);
  }
  function casquillo(a) {
    const c = new THREE.Mesh(geoCasquillo, M.laton);
    a.obj.updateMatrixWorld();
    c.position.set(0.02, 0.03, 0.02).applyMatrix4(a.obj.matrixWorld);
    c.rotation.set(az(0, 3), az(0, 3), az(0, 3));
    escenaArma.add(c);
    casquillos.push({ c, v: new THREE.Vector3(az(0.6, 1), az(0.8, 1.3), az(0, 0.3)), t: 0 });
  }
  function recargar() {
    const a = armas[armaId];
    if (!a || recargando > 0 || cambiando > 0) return;
    if (a.cargador >= a.def.cargador || a.reserva <= 0) return;
    recargando = a.def.recarga; zoom = false;
    sonido.recarga(a.def.recarga);
  }
  function terminarRecarga() {
    const a = armas[armaId];
    const falta = a.def.cargador - a.cargador;
    const toma = Math.min(falta, a.reserva);
    a.cargador += toma; if (a.reserva !== Infinity) a.reserva -= toma;
  }
  function cambiarArma() {
    if (principal === 'pistola' || cambiando > 0) return;
    recargando = 0;
    cambiando = 0.45;
    setTimeout(() => ponerArma(armaId === 'pistola' ? principal : 'pistola'), 220);
  }

  // ───── granadas ─────
  function lanzarGranada() {
    if (granadas <= 0 || !jugando) return;
    granadas--;
    sonido.lanzar();
    const g = MOD.granada(M); g.scale.setScalar(1.6);
    camara.getWorldPosition(_o); camara.getWorldDirection(_d);
    g.position.copy(_o).addScaledVector(_d, 0.4).add(new THREE.Vector3(0, -0.15, 0));
    escena.add(g);
    const v = _d.clone().multiplyScalar(12).add(new THREE.Vector3(0, 2.6, 0));
    efectos.push({ s: g, t: 0, vida: 1.5, granada: true, upd: (f, dt) => {
      g.position.addScaledVector(v, dt); v.y -= 9.8 * dt; g.rotation.x += 8 * dt; g.rotation.z += 5 * dt;
      if (g.position.y < -OJO + 0.05) { g.position.y = -OJO + 0.05; v.multiplyScalar(0.4); v.y = Math.abs(v.y); }
      const cerca = enemigos.some((e) => e.estado === 'vivo' && e.obj.position.distanceTo(g.position) < e.radio * e.obj.scale.x + 0.3);
      if (cerca && f.t > 0.15) f.t = f.vida;
    }, alFin: () => {
      explosion(g.position, 1.2);
      for (const e of [...enemigos]) {
        const d = e.obj.position.distanceTo(g.position);
        if (d < 3.4) herir(e, 230 * (1 - d / 3.4) + 20, e.obj.position, false);
      }
    } });
  }

  // ───── jugador golpeado ─────
  function golpear(e, danio) {
    vida -= danio; tiempoSinGolpe = 0; golpeRojo = 1;
    _p.copy(e.obj.position).project(camara);
    const atras = _p.z > 1;
    golpeAng = Math.atan2(atras ? _p.y : -_p.y, atras ? -_p.x : _p.x);
    sonido.golpeJugador();
    if (navigator.vibrate) navigator.vibrate(70);
    if (vida <= 0) { vida = 0; acabar(false); }
  }

  // ───── ciclo ─────
  let antes = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (ahora - antes) / 1000 || 0.016); antes = ahora;
    if (giro.activo) {
      giro.q.slerp(giro.meta, 0.55);
      _qYaw.setFromAxisAngle(_Y, giro.giroOffset + arrastre.yaw);
      camara.quaternion.copy(_qYaw).multiply(giro.q);
    } else {
      camara.rotation.set(arrastre.pitch, arrastre.yaw, 0, 'YXZ');
    }
    // retroceso de la cámara
    if (retroceso > 0) camara.quaternion.multiply(_qPitch.setFromAxisAngle(_X, retroceso * (armas[armaId]?.def.retroceso || 0.05) * 0.35));
    camara.updateMatrixWorld();
    if (jugando && !pausado) actualizar(dt);
    animarArma(dt);
    pintar();
    dibujarCapa(dt);
  }
  function actualizar(dt) {
    tiempo += dt; tiempoSinGolpe += dt;
    if (tiempoSinGolpe > 4 && vida < 100) vida = Math.min(100, vida + 9 * dt);
    // disparar
    const a = armas[armaId];
    if (disparando && recargando <= 0 && cambiando <= 0 && tiempo >= proximo) {
      if (a.cargador > 0) {
        if (a.def.auto || !yaDisparo) { disparar(); yaDisparo = true; proximo = tiempo + 1 / a.def.cadencia; }
      } else if (!yaDisparo) { sonido.vacio(); yaDisparo = true; if (a.reserva > 0) recargar(); }
    }
    if (recargando > 0) { recargando -= dt; if (recargando <= 0) { recargando = 0; terminarRecarga(); } }
    if (cambiando > 0) cambiando = Math.max(0, cambiando - dt);
    retroceso = Math.max(0, retroceso - dt * 7);
    abrir = Math.max(0, abrir - dt * (disparando ? 1.2 : 3.5));
    // oleadas
    if (descanso > 0) {
      descanso -= dt;
      if (descanso <= 0) empezarOleada(oleada + 1);
    } else {
      esperaSpawn -= dt;
      const vivos = enemigos.filter((e) => e.estado !== 'cayendo').length;
      if (cola.length && esperaSpawn <= 0 && vivos < OLEADAS[oleada].max) { crearEnemigo(cola.shift()); esperaSpawn = az(1.2, 2.2); }
      if (OLEADAS[oleada].jefe && jefeVivo) { // refuerzos del jefe
        if (!cola.length && esperaSpawn <= 0 && vivos < 3 && ayudantes < 2) { crearEnemigo(Math.random() < 0.5 ? 'robot' : 'avispa'); ayudantes++; esperaSpawn = az(7, 10); }
      }
      if (!cola.length && !enemigos.length && !terminado) {
        if (oleada >= OLEADAS.length - 1) acabar(true);
        else { descanso = 5; enviar('aviso', { texto: `${OLEADAS[oleada].titulo} superada` }); sonido.aviso(); ponerCaja(); }
      }
    }
    // enemigos
    camara.getWorldPosition(_o);
    for (const e of [...enemigos]) moverEnemigo(e, dt);
    // efectos
    for (const f of [...efectos]) {
      f.t += dt; f.upd?.(f, dt);
      if (f.t >= f.vida) {
        f.alFin?.();
        escena.remove(f.s);
        if (f.s.isSprite) f.s.material.dispose(); else if (f.s.isMesh) { f.s.geometry.dispose(); if (!f.compartido) f.s.material.dispose(); }
        efectos.splice(efectos.indexOf(f), 1);
      }
    }
    destello.intensity = Math.max(0, destello.intensity - dt * 220);
    for (const n of numeros) n.t += dt;
    while (numeros.length && numeros[0].t > 0.9) numeros.shift();
    // cajas
    for (const c of cajas) { c.t += dt; c.aro.material.opacity = 0.55 + 0.45 * Math.sin(c.t * 4); }
    cajas = cajas.filter((c) => { if (c.t > 30) { escena.remove(c.obj); return false; } return true; });
    // a qué está apuntando
    camara.getWorldDirection(_d);
    ray.set(_o, _d); ray.far = 60;
    const vivosObj = enemigos.filter((e) => e.estado !== 'cayendo').map((e) => e.obj);
    apuntaEnemigo = ray.intersectObjects(vivosObj, true).length > 0;
    ray.far = 6;
    const hc = ray.intersectObjects(cajas.map((c) => c.obj), true)[0];
    apuntaCaja = hc ? cajas.find((c) => { let p = hc.object; while (p && p !== c.obj) p = p.parent; return p === c.obj; }) : null;
    // zumbido de drones
    let cerca = 0;
    for (const e of enemigos) if (!e.def.jefe && !e.robot) cerca = Math.max(cerca, lim(1 - e.obj.position.length() / 12, 0, 1));
    sonido.zumbidos(cerca, jefeVivo && !jefeVivo.robot ? 1 : 0);
    golpeRojo = Math.max(0, golpeRojo - dt * 1.6);
    marca = Math.max(0, marca - dt);
    avisarEstado();
  }
  function moverEnemigo(e, dt) {
    if (e.robot) { moverRobot(e, dt); return; }
    const o = e.obj; e.t += dt;
    e.rotores.forEach((r, i) => { r.rotation.y += (i % 2 ? 1 : -1) * 55 * dt; });
    e.herido = Math.max(0, e.herido - dt);
    if (e.estado === 'cayendo') {
      e.vel.y -= 9.8 * dt;
      o.position.addScaledVector(e.vel, dt);
      o.rotation.x += 3 * dt; o.rotation.z += 5 * dt;
      if (Math.random() < 0.6) sprite(TX.humo, o.position, 0.35, false, 1, (f, d) => { f.s.position.y += 0.4 * d; f.s.material.opacity = 0.7 * (1 - f.t); f.s.scale.setScalar(0.35 + f.t * 0.6); }, 0.7);
      if (e.t > (e.def.jefe ? 1.3 : 0.7) || o.position.y < -OJO + 0.2) {
        explosion(o.position.clone(), e.def.jefe ? 2.2 : 1);
        quitarEnemigo(e);
      }
      return;
    }
    // a dónde quiere ir
    e.cambio -= dt;
    if (e.cambio <= 0) {
      e.cambio = az(2, 4.5);
      e.ang += az(-0.7, 0.7);
      const va = yawVista(); // que no se aleje demasiado de la vista
      let dif = Math.atan2(Math.sin(e.ang - va), Math.cos(e.ang - va));
      if (Math.abs(dif) > 1.9) e.ang = va + Math.sign(dif) * 1.6;
      e.dist = az(...e.def.dist); e.alto = az(...e.def.alto);
    }
    const meta = _p.set(Math.sin(e.ang) * e.dist, e.alto + Math.sin(e.t * 1.7) * 0.15, -Math.cos(e.ang) * e.dist);
    const hacia = meta.sub(o.position);
    const lejos = hacia.length();
    const vmax = e.estado === 'entrando' ? e.def.vel * 2.2 : e.def.vel;
    const deseo = hacia.multiplyScalar(lejos > 0.001 ? Math.min(vmax, lejos * 1.5) / lejos : 0);
    e.vel.lerp(deseo, Math.min(1, dt * 2.5));
    o.position.addScaledVector(e.vel, dt);
    if (e.estado === 'entrando' && lejos < 1.5) e.estado = 'vivo';
    // mira al jugador y se inclina al moverse
    o.lookAt(0, 0, 0); o.rotateY(Math.PI);
    const local = e.vel.clone().applyQuaternion(o.quaternion.clone().invert());
    o.rotateX(lim(-local.z * 0.08, -0.35, 0.35)); o.rotateZ(lim(local.x * 0.08, -0.35, 0.35));
    if (e.torre) { e.torre.rotation.x = lim(Math.atan2(o.position.y, o.position.length()) * 0.5, -0.5, 0.5); }
    // disparo
    if (e.estado !== 'vivo') return;
    if (e.quedan > 0) {
      e.entreTiros -= dt;
      if (e.entreTiros <= 0) { tiroEnemigo(e); e.quedan--; e.entreTiros = 0.16; }
      return;
    }
    if (e.carga > 0) {
      e.carga -= dt;
      e.punto.material = (Math.floor(e.carga * 14) % 2) ? M.ledRojo : M.lente;
      if (e.carga <= 0) { e.punto.material = e.def.jefe ? M.nucleo : (e.tipo === 'centinela' ? M.ledRojo : M.lente); e.quedan = e.def.rafaga; e.entreTiros = 0; }
      return;
    }
    e.prox -= dt;
    if (e.prox <= 0) { e.prox = az(...e.def.cada); e.carga = e.def.carga; if (e.def.jefe) sonido.aviso(); }
  }
  function tiroEnemigo(e) {
    sonido.laser();
    e.obj.updateMatrixWorld();
    const desde = new THREE.Vector3(); e.punto.getWorldPosition(desde);
    const pega = Math.random() < e.def.puntería;
    const fin = new THREE.Vector3(az(-1, 1), az(-0.6, 0.6), az(-1, 1)).normalize().multiplyScalar(pega ? 0.15 : az(0.6, 1.1));
    rayo(desde, fin, 'laser', e.def.jefe ? 0.03 : 0.018, 0.14);
    if (pega) golpear(e, e.def.danio);
  }

  // ───── balanceo y animación del arma ─────
  const qAntes = new THREE.Quaternion();
  const bal = { x: 0, y: 0 };
  function animarArma(dt) {
    const a = armas[armaId]; if (!a) return;
    // cuánto giró la cámara
    const dq = qAntes.clone().invert().multiply(camara.quaternion);
    const de = new THREE.Euler().setFromQuaternion(dq, 'YXZ');
    qAntes.copy(camara.quaternion);
    bal.x = THREE.MathUtils.lerp(bal.x, lim(de.y * 6, -0.06, 0.06), dt * 8);
    bal.y = THREE.MathUtils.lerp(bal.y, lim(de.x * 6, -0.05, 0.05), dt * 8);
    const t = performance.now() / 1000;
    const base = VISTA[armaId];
    let bajar = 0, girar = 0;
    if (recargando > 0) { const k = 1 - recargando / a.def.recarga; const s = Math.sin(Math.PI * k); bajar = s * 0.09; girar = s * 0.7; }
    if (cambiando > 0) { const k = 1 - cambiando / 0.45; bajar = Math.sin(Math.PI * k) * 0.25; }
    a.obj.position.set(base[0] + bal.x * 0.5, base[1] - bajar + Math.sin(t * 1.6) * 0.0025 + bal.y * 0.4, base[2] + retroceso * a.def.retroceso * 0.5);
    a.obj.rotation.set(retroceso * a.def.retroceso * 1.6 - bajar * 1.2, 0.03 + bal.x * 2, girar);
    soporte.visible = !zoom;
    for (const c of [...casquillos]) {
      c.t += dt; c.c.position.addScaledVector(c.v, dt); c.v.y -= 6 * dt; c.c.rotation.x += 14 * dt; c.c.rotation.y += 9 * dt;
      if (c.t > 0.7) { escenaArma.remove(c.c); casquillos.splice(casquillos.indexOf(c), 1); }
    }
  }
  function pintar() {
    camara.fov = zoom ? 16 : fovBase; camara.updateProjectionMatrix();
    render.clear();
    render.render(escena, camara);
    // el arma en mano ahora es la imagen con manos que pone la página (juego.js)
  }

  // ───── capa 2D: mira, marcas, números, flechas ─────
  let W = 1, H = 1, dpr = 1, fovBase = 60;
  function tam() {
    W = window.innerWidth; H = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
    render.setSize(W, H, false);
    capa.width = W * dpr; capa.height = H * dpr;
    const asp = W / H;
    // ancho de visión parecido al de la cámara trasera del teléfono
    fovBase = asp >= 1 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(32)) / asp)) : 62;
    camara.aspect = asp; camara.fov = fovBase; camara.updateProjectionMatrix();
    camaraArma.aspect = asp; camaraArma.fov = asp >= 1 ? 50 : 70; camaraArma.updateProjectionMatrix();
  }
  function dibujarCapa() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!jugando) return;
    const cx = W / 2, cy = H / 2;
    // golpe: orilla roja y flecha hacia quien disparó
    const bajo = vida < 30 ? 0.35 + 0.15 * Math.sin(performance.now() / 180) : 0;
    const rojo = Math.max(golpeRojo * 0.75, bajo);
    if (rojo > 0.01) {
      const g = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.35, cx, cy, Math.max(W, H) * 0.7);
      g.addColorStop(0, 'rgba(229,38,46,0)'); g.addColorStop(1, `rgba(229,38,46,${rojo})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    if (golpeRojo > 0.05 && golpeAng != null) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(golpeAng);
      ctx.strokeStyle = `rgba(229,38,46,${golpeRojo})`; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, Math.min(W, H) * 0.22, -0.35, 0.35); ctx.stroke(); ctx.restore();
    }
    // drones: marca encima, barra de vida y flechas en la orilla
    const v = new THREE.Vector3();
    for (const e of enemigos) {
      if (e.estado === 'cayendo') continue;
      v.copy(e.obj.position); v.y += e.robot ? e.altura + 0.12 : 0.35 * e.obj.scale.y * (e.def.jefe ? 2.2 : 1);
      v.project(camara);
      const dentro = v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.92;
      if (dentro) {
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        if (!e.def.jefe && e.herido > 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x - 22, y - 12, 44, 5);
          ctx.fillStyle = '#E5262E'; ctx.fillRect(x - 22, y - 12, 44 * Math.max(0, e.vida / e.def.vida), 5);
        }
        ctx.fillStyle = e.carga > 0 ? '#FFB020' : '#E5262E';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y - 8); ctx.lineTo(x + 6, y - 8); ctx.closePath(); ctx.fill();
      } else flecha(v, e.carga > 0 ? '#FFB020' : '#E5262E');
    }
    for (const c of cajas) {
      v.copy(c.obj.position); v.y += 0.3; v.project(camara);
      if (v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.92) {
        const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
        ctx.font = '800 12px NS800, sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText('Caja de tiros', x + 1, y - 6 + 1);
        ctx.fillStyle = '#FFC24A'; ctx.fillText('Caja de tiros', x, y - 6);
      } else flecha(v, '#FFC24A');
    }
    // números de daño
    ctx.textAlign = 'center';
    for (const n of numeros) {
      v.copy(n.p).project(camara); if (v.z > 1) continue;
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H - n.t * 40;
      ctx.globalAlpha = 1 - n.t / 0.9;
      ctx.font = `900 ${n.critico ? 22 : 16}px NS900, sans-serif`;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(n.txt, x, y);
      ctx.fillStyle = n.critico ? '#FFC24A' : '#FFFFFF'; ctx.fillText(n.txt, x, y);
    }
    ctx.globalAlpha = 1;
    // mira
    if (zoom) mirilla(cx, cy); else cruz(cx, cy);
    if (marca > 0) {
      ctx.strokeStyle = marcaFuerte ? '#E5262E' : '#FFFFFF'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      const r1 = 9, r2 = 16;
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sy]) => { ctx.beginPath(); ctx.moveTo(cx + sx * r1, cy + sy * r1); ctx.lineTo(cx + sx * r2, cy + sy * r2); ctx.stroke(); });
    }
  }
  function flecha(v, color) {
    // dirección hacia el dron en la pantalla (si está atrás, se invierte)
    let x = v.x, y = v.y;
    if (v.z > 1) { x = -x; y = -y; }
    const a = Math.atan2(-y, x);
    const rx = W / 2 - 46, ry = H / 2 - 40;
    const px = W / 2 + Math.cos(a) * rx, py = H / 2 + Math.sin(a) * ry;
    ctx.save(); ctx.translate(px, py); ctx.rotate(a);
    ctx.fillStyle = color; ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 4;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-6, -10); ctx.lineTo(-2, 0); ctx.lineTo(-6, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function cruz(cx, cy) {
    const a = armas[armaId];
    const color = apuntaEnemigo ? '#E5262E' : '#FFFFFF';
    ctx.lineCap = 'round';
    const dibuja = (fn) => { ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 5.5; fn(); ctx.strokeStyle = color; ctx.lineWidth = 2.6; fn(); };
    if (armaId === 'escopeta') {
      const r = 26 + abrir * 10;
      dibuja(() => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); });
    } else {
      const g = (a?.def.auto ? 10 : 8) + abrir * 14, l = 12;
      dibuja(() => {
        ctx.beginPath();
        ctx.moveTo(cx - g - l, cy); ctx.lineTo(cx - g, cy); ctx.moveTo(cx + g, cy); ctx.lineTo(cx + g + l, cy);
        ctx.moveTo(cx, cy - g - l); ctx.lineTo(cx, cy - g); ctx.moveTo(cx, cy + g); ctx.lineTo(cx, cy + g + l);
        ctx.stroke();
      });
    }
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E5262E'; ctx.beginPath(); ctx.arc(cx, cy, 2.8, 0, Math.PI * 2); ctx.fill();
  }
  function mirilla(cx, cy) {
    const r = Math.min(W, H) * 0.44;
    ctx.save();
    ctx.fillStyle = '#050505';
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, r, 0, Math.PI * 2, true); ctx.fill('evenodd');
    const g = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(10,10,10,0.95)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(cx - r, cy); ctx.lineTo(cx - r * 0.35, cy); ctx.moveTo(cx + r * 0.35, cy); ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy + r * 0.35); ctx.lineTo(cx, cy + r); ctx.stroke();
    ctx.fillStyle = 'rgba(10,10,10,0.95)';
    for (let i = 1; i <= 4; i++) { ctx.fillRect(cx - 1.5 + i * r * 0.07, cy - 1.5, 3, 3); ctx.fillRect(cx - 1.5 - i * r * 0.07, cy - 1.5, 3, 3); ctx.fillRect(cx - 1.5, cy - 1.5 + i * r * 0.07, 3, 3); }
    ctx.fillStyle = apuntaEnemigo ? '#E5262E' : '#FF3B30'; ctx.beginPath(); ctx.arc(cx, cy, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ───── avisos a Lynx ─────
  let ultimoEstado = '', ultimaVez = 0;
  function avisarEstado(forzar) {
    const ahora = performance.now();
    if (!forzar && ahora - ultimaVez < 90) return;
    const a = armas[armaId];
    const est = {
      vida: Math.ceil(vida), arma: armaId, nombreArma: a?.def.nombre || '', cargador: a?.cargador ?? 0, max: a?.def.cargador ?? 0,
      reserva: a ? (a.reserva === Infinity ? -1 : a.reserva) : 0,
      recargando: recargando > 0, granadas, oleada: oleada + 1, oleadas: OLEADAS.length, titulo: OLEADAS[oleada]?.titulo || '',
      quedan: cola.length + enemigos.filter((e) => e.estado !== 'cayendo').length, puntos,
      jefe: jefeVivo ? { nombre: jefeVivo.def.nombre, vida: Math.max(0, Math.ceil(jefeVivo.vida)), max: jefeVivo.def.vida } : null,
      zoom, puedeZoom: !!a?.def.mira, caja: !!apuntaCaja, dosArmas: principal !== 'pistola', descanso: descanso > 0 ? Math.ceil(descanso) : 0,
    };
    const s = JSON.stringify(est);
    if (s !== ultimoEstado || forzar) { ultimoEstado = s; ultimaVez = ahora; enviar('estado', est); }
  }

  // ───── empezar y terminar ─────
  function limpiar() {
    [...enemigos].forEach(quitarEnemigo);
    efectos.forEach((f) => escena.remove(f.s)); efectos.length = 0;
    cajas.forEach((c) => escena.remove(c.obj)); cajas = [];
    numeros.length = 0;
    casquillos.forEach((c) => escenaArma.remove(c.c)); casquillos.length = 0;
    jefeVivo = null; ayudantes = 0;
    barricadas.forEach((b) => { escena.remove(b.obj); escena.remove(b.sombra); }); barricadas = [];
  }
  function empezarOleada(n) {
    oleada = n; cola = [...OLEADAS[n].cola]; esperaSpawn = 1.5;
    enviar('aviso', { texto: OLEADAS[n].titulo, grande: true });
    sonido.aviso();
  }
  function empezar(d = {}) {
    limpiar();
    principal = MOD.ARMAS[d.arma] ? d.arma : 'rifle';
    Object.keys(armas).forEach((k) => { const a = armas[k]; a.cargador = a.def.cargador; a.reserva = a.def.reserva; });
    prepararArma('pistola'); prepararArma(principal);
    ponerArma(principal);
    vida = 100; puntos = 0; bajas = 0; disparos = 0; aciertos = 0; tiempo = 0; granadas = 2; tiempoSinGolpe = 0;
    descanso = 0; terminado = false; pausado = false; jugando = true; disparando = false; recargando = 0; cambiando = 0; zoom = false;
    centrar();
    camara.updateMatrixWorld();
    ponerBarricadas();
    empezarOleada(0);
    avisarEstado(true);
  }
  function acabar(gano) {
    if (terminado) return;
    terminado = true; jugando = false; disparando = false; zoom = false;
    sonido.zumbidos(0, 0);
    if (gano) sonido.aviso();
    const precision = disparos ? Math.round(aciertos / disparos * 100) : 0;
    const bono = gano ? 1000 + Math.max(0, Math.round(vida)) * 5 : 0;
    const total = puntos + bono;
    enviar('fin', { gano, puntos: total, bajas, precision, tiempo: Math.round(tiempo), xp: Math.round(total / 10), oleada: oleada + 1 });
    setTimeout(limpiar, 400);
  }

  // ───── acciones que manda la interfaz ─────
  function accion(n, d = {}) {
    switch (n) {
      case 'empezar': empezar(d); break;
      case 'gatillo': disparando = !!d.on; if (!d.on) yaDisparo = false; break;
      case 'recargar': recargar(); break;
      case 'granada': lanzarGranada(); break;
      case 'cambiarArma': cambiarArma(); break;
      case 'mira': if (armas[armaId]?.def.mira && recargando <= 0) zoom = d.on ?? !zoom; avisarEstado(true); break;
      case 'agarrar': agarrar(); break;
      case 'mirar': mirar(d.dx || 0, d.dy || 0); break;
      case 'centrar': centrar(); break;
      case 'boca': bocaPantalla.x = d.x; bocaPantalla.y = d.y; break;
      case 'pausa': pausado = true; disparando = false; sonido.zumbidos(0, 0); break;
      case 'seguir': pausado = false; break;
      case 'salir': jugando = false; pausado = false; terminado = true; disparando = false; zoom = false; sonido.zumbidos(0, 0); limpiar(); break;
      case 'sonido': sonido.activar(!!d.on); break;
      default: break;
    }
  }

  function verCuarto(on) { cuarto.visible = on; }
  window.addEventListener('resize', tam);
  tam();
  requestAnimationFrame(cuadro);
  return { accion, activarGiro, verCuarto, tam, giro, _prueba: { cuadro, cajas: () => cajas, enemigos, armas, camara, get vida() { return vida; }, get oleada() { return oleada; }, get terminado() { return terminado; }, get jugando() { return jugando; } } };
}
