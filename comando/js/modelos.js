// Comando Catracho · modelos 3D hechos con código (sin archivos de terceros).
// Armas y drones realistas con materiales PBR (metal, polímero, madera, vidrio).
// Se usan en el juego (navegador) y para sacar fotos de las armas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function materiales() {
  const M = (o) => new THREE.MeshStandardMaterial(o);
  return {
    acero: M({ color: 0x2a2c30, metalness: 0.9, roughness: 0.32 }),
    aceroClaro: M({ color: 0x5b5f66, metalness: 0.95, roughness: 0.25 }),
    pavon: M({ color: 0x17181b, metalness: 0.8, roughness: 0.42 }),
    polimero: M({ color: 0x1c1d1f, metalness: 0.05, roughness: 0.72 }),
    arena: M({ color: 0x6f6450, metalness: 0.05, roughness: 0.78 }),
    madera: M({ color: 0x5a3519, metalness: 0.0, roughness: 0.55 }),
    goma: M({ color: 0x101011, metalness: 0.0, roughness: 0.95 }),
    vidrio: M({ color: 0x0a1420, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.85 }),
    puntoRojo: M({ color: 0xff2a2a, emissive: 0xff1010, emissiveIntensity: 3 }),
    oliva: M({ color: 0x4a4d34, metalness: 0.2, roughness: 0.6 }),
    laton: M({ color: 0xb08a3c, metalness: 1, roughness: 0.3 }),
    // drones
    carcasa: M({ color: 0x3a3d42, metalness: 0.55, roughness: 0.38 }),
    carcasaOscura: M({ color: 0x1e2024, metalness: 0.5, roughness: 0.45 }),
    blindaje: M({ color: 0x55585e, metalness: 0.75, roughness: 0.3 }),
    motor: M({ color: 0x111214, metalness: 0.85, roughness: 0.35 }),
    helice: M({ color: 0x0c0c0d, metalness: 0.1, roughness: 0.5, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
    lente: M({ color: 0x050506, metalness: 0.9, roughness: 0.04 }),
    ledRojo: M({ color: 0xff2020, emissive: 0xff1515, emissiveIntensity: 4 }),
    ledAmbar: M({ color: 0xffa020, emissive: 0xff8a00, emissiveIntensity: 3 }),
    nucleo: M({ color: 0xff4a1a, emissive: 0xff3a10, emissiveIntensity: 5 }),
  };
}

// piezas
function caja(w, h, d, mat, x = 0, y = 0, z = 0, r = 0.003) {
  const rr = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, rr), mat);
  m.position.set(x, y, z);
  return m;
}
function tubo(r1, r2, largo, mat, x = 0, y = 0, z = 0, eje = 'z', seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, largo, seg), mat);
  if (eje === 'z') m.rotation.x = Math.PI / 2;
  if (eje === 'x') m.rotation.z = Math.PI / 2;
  m.position.set(x, y, z);
  return m;
}
function grupo(...hijos) { const g = new THREE.Group(); hijos.forEach((h) => h && g.add(h)); return g; }
function rot(o, x = 0, y = 0, z = 0) { o.rotation.set(x, y, z); return o; }
function en(o, x, y, z) { o.position.set(x, y, z); return o; }

// riel picatinny encima
function riel(M, largo, y, z0) {
  const g = new THREE.Group();
  g.add(caja(0.022, 0.006, largo, M.pavon, 0, y, z0));
  const n = Math.floor(largo / 0.01);
  for (let i = 0; i < n; i++) g.add(caja(0.024, 0.004, 0.005, M.pavon, 0, y + 0.004, z0 - largo / 2 + 0.006 + i * 0.01, 0.001));
  return g;
}

// ───── ARMAS (el cañón apunta a -Z, el agarre queda cerca del origen) ─────
export function pistola(M) {
  const g = new THREE.Group();
  g.add(caja(0.03, 0.033, 0.19, M.acero, 0, 0.03, -0.045, 0.004)); // corredera
  for (let i = 0; i < 7; i++) g.add(caja(0.031, 0.022, 0.0025, M.pavon, 0, 0.032, 0.035 - i * 0.006, 0.0005)); // estrías
  g.add(caja(0.012, 0.012, 0.04, M.pavon, 0.0105, 0.036, -0.06, 0.001)); // ventana de expulsión
  g.add(caja(0.028, 0.022, 0.165, M.polimero, 0, 0.004, -0.04, 0.004)); // armazón
  g.add(riel(M, 0.04, -0.008, -0.1));
  g.add(rot(caja(0.029, 0.115, 0.048, M.polimero, 0, -0.052, 0.028, 0.008), -0.28)); // empuñadura
  for (let i = 0; i < 6; i++) g.add(rot(caja(0.0295, 0.004, 0.04, M.goma, 0, -0.03 - i * 0.014, 0.03 + i * 0.004, 0.001), -0.28));
  const guarda = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0028, 8, 20, Math.PI), M.polimero);
  guarda.rotation.set(0, Math.PI / 2, Math.PI); guarda.position.set(0, -0.007, -0.022); g.add(guarda);
  g.add(rot(caja(0.005, 0.02, 0.006, M.acero, 0, -0.012, -0.02, 0.001), 0.25)); // gatillo
  g.add(tubo(0.0065, 0.0065, 0.012, M.pavon, 0, 0.03, -0.142)); // boca
  g.add(caja(0.006, 0.006, 0.006, M.pavon, 0, 0.05, -0.13, 0.001)); // mira delantera
  g.add(caja(0.022, 0.007, 0.008, M.pavon, 0, 0.05, 0.035, 0.001)); // mira trasera
  g.userData.boca = new THREE.Vector3(0, 0.03, -0.15);
  return g;
}

export function rifle(M) {
  const g = new THREE.Group();
  g.add(caja(0.036, 0.05, 0.24, M.arena, 0, 0.02, -0.02, 0.005)); // receptor superior
  g.add(caja(0.034, 0.04, 0.17, M.arena, 0, -0.022, 0.0, 0.005)); // receptor inferior
  g.add(riel(M, 0.42, 0.049, -0.17));
  g.add(caja(0.004, 0.022, 0.06, M.pavon, 0.0185, 0.022, -0.02, 0.001)); // ventana de expulsión
  g.add(tubo(0.006, 0.006, 0.01, M.pavon, 0.02, 0.03, 0.04, 'x')); // asistente
  g.add(caja(0.03, 0.01, 0.02, M.pavon, 0, 0.042, 0.1, 0.003)); // manija de carga
  g.add(caja(0.04, 0.03, 0.08, M.arena, 0, -0.045, -0.05, 0.006)); // brocal del cargador
  g.add(caja(0.006, 0.02, 0.006, M.acero, 0, -0.045, 0.048, 0.001)); // gatillo
  // guardamanos con ranuras
  g.add(caja(0.046, 0.046, 0.3, M.polimero, 0, 0.02, -0.29, 0.008));
  for (let i = 0; i < 5; i++) {
    g.add(caja(0.0475, 0.012, 0.03, M.pavon, 0, 0.012, -0.18 - i * 0.05, 0.002));
  }
  g.add(tubo(0.0085, 0.0085, 0.16, M.acero, 0, 0.02, -0.52)); // cañón
  g.add(tubo(0.0135, 0.0135, 0.055, M.pavon, 0, 0.02, -0.615)); // freno de boca
  for (let i = 0; i < 3; i++) g.add(caja(0.029, 0.004, 0.006, M.motor, 0, 0.026, -0.6 - i * 0.014, 0.001));
  // cargador curvo
  for (let i = 0; i < 4; i++) {
    g.add(rot(caja(0.024, 0.05, 0.062, M.polimero, 0, -0.06 - i * 0.042, -0.05 - i * 0.01, 0.004), 0.12 + i * 0.07));
  }
  g.add(rot(caja(0.03, 0.1, 0.042, M.polimero, 0, -0.07, 0.085, 0.008), -0.32)); // empuñadura
  const guarda = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.003, 8, 20, Math.PI), M.arena);
  guarda.rotation.set(0, Math.PI / 2, Math.PI); guarda.position.set(0, -0.045, 0.045); g.add(guarda);
  // culata
  g.add(tubo(0.014, 0.014, 0.16, M.pavon, 0, 0.015, 0.18));
  const cu = caja(0.036, 0.1, 0.15, M.polimero, 0, -0.012, 0.27, 0.012); cu.rotation.x = -0.12; g.add(cu);
  g.add(caja(0.03, 0.03, 0.1, M.polimero, 0, 0.03, 0.24, 0.008));
  g.add(caja(0.038, 0.115, 0.02, M.goma, 0, -0.005, 0.345, 0.006));
  // mira de punto rojo
  g.add(caja(0.026, 0.016, 0.05, M.pavon, 0, 0.062, -0.03, 0.003));
  g.add(tubo(0.02, 0.02, 0.07, M.pavon, 0, 0.088, -0.03));
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.003, 8, 24), M.aceroClaro);
  anillo.position.set(0, 0.088, 0.006); g.add(anillo);
  const lenteM = new THREE.Mesh(new THREE.CircleGeometry(0.017, 24), M.vidrio);
  lenteM.position.set(0, 0.088, 0.0055); g.add(lenteM);
  const punto = new THREE.Mesh(new THREE.SphereGeometry(0.0016, 8, 8), M.puntoRojo);
  punto.position.set(0, 0.088, 0.0); g.add(punto);
  g.userData.boca = new THREE.Vector3(0, 0.02, -0.65);
  return g;
}

export function escopeta(M) {
  const g = new THREE.Group();
  g.add(caja(0.042, 0.06, 0.2, M.acero, 0, 0.012, 0.0, 0.006)); // receptor
  g.add(tubo(0.0105, 0.0105, 0.5, M.pavon, 0, 0.03, -0.35)); // cañón
  g.add(tubo(0.012, 0.012, 0.4, M.acero, 0, 0.002, -0.3)); // tubo de cartuchos
  g.add(caja(0.006, 0.006, 0.01, M.laton, 0, 0.044, -0.59, 0.001)); // mira de bolita
  // bomba de madera con estrías
  g.add(caja(0.05, 0.046, 0.16, M.madera, 0, 0.004, -0.2, 0.01));
  for (let i = 0; i < 8; i++) g.add(caja(0.052, 0.04, 0.004, M.goma, 0, 0.004, -0.14 - i * 0.017, 0.001));
  g.add(rot(caja(0.034, 0.1, 0.05, M.madera, 0, -0.055, 0.12, 0.01), -0.4)); // empuñadura
  const culata = caja(0.04, 0.1, 0.27, M.madera, 0, -0.03, 0.3, 0.012);
  culata.rotation.x = -0.09; g.add(culata);
  g.add(caja(0.042, 0.125, 0.022, M.goma, 0, -0.045, 0.44, 0.008));
  const guarda = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.003, 8, 20, Math.PI), M.acero);
  guarda.rotation.set(0, Math.PI / 2, Math.PI); guarda.position.set(0, -0.02, 0.06); g.add(guarda);
  g.userData.boca = new THREE.Vector3(0, 0.03, -0.6);
  return g;
}

export function francotirador(M) {
  const g = new THREE.Group();
  g.add(caja(0.04, 0.05, 0.22, M.pavon, 0, 0.015, -0.02, 0.006)); // cerrojo
  const manija = tubo(0.003, 0.003, 0.05, M.acero, 0.03, 0.02, 0.04, 'x'); g.add(manija);
  g.add(en(new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 12), M.acero), 0.056, 0.02, 0.04));
  g.add(tubo(0.011, 0.0085, 0.62, M.acero, 0, 0.018, -0.44)); // cañón
  for (let i = 0; i < 6; i++) g.add(caja(0.024, 0.003, 0.08, M.pavon, 0, 0.018, -0.25 - i * 0.07, 0.001)); // estrías
  g.add(tubo(0.015, 0.015, 0.06, M.pavon, 0, 0.018, -0.78)); // freno
  // culata de chasis
  g.add(caja(0.05, 0.05, 0.42, M.oliva, 0, -0.02, -0.08, 0.012));
  g.add(rot(caja(0.036, 0.11, 0.05, M.oliva, 0, -0.08, 0.1, 0.012), -0.3));
  g.add(caja(0.045, 0.13, 0.24, M.oliva, 0, -0.04, 0.27, 0.015));
  g.add(caja(0.036, 0.03, 0.12, M.goma, 0, 0.04, 0.26, 0.01)); // apoya mejilla
  g.add(caja(0.047, 0.14, 0.025, M.goma, 0, -0.04, 0.4, 0.008));
  // mira telescópica
  g.add(caja(0.02, 0.025, 0.03, M.pavon, 0, 0.055, -0.08, 0.003));
  g.add(caja(0.02, 0.025, 0.03, M.pavon, 0, 0.055, 0.04, 0.003));
  g.add(tubo(0.016, 0.016, 0.3, M.pavon, 0, 0.085, -0.02));
  g.add(tubo(0.026, 0.016, 0.06, M.pavon, 0, 0.085, -0.2));
  g.add(tubo(0.026, 0.026, 0.03, M.pavon, 0, 0.085, -0.245));
  g.add(tubo(0.02, 0.016, 0.05, M.pavon, 0, 0.085, 0.15));
  const l1 = new THREE.Mesh(new THREE.CircleGeometry(0.023, 24), M.vidrio); l1.position.set(0, 0.085, -0.261); l1.rotation.y = Math.PI; g.add(l1);
  g.add(tubo(0.008, 0.008, 0.02, M.aceroClaro, 0, 0.11, -0.02, 'y'));
  g.add(tubo(0.008, 0.008, 0.02, M.aceroClaro, 0.025, 0.085, -0.02, 'x'));
  // bípode doblado
  g.add(caja(0.008, 0.008, 0.16, M.pavon, 0.014, -0.05, -0.33, 0.002));
  g.add(caja(0.008, 0.008, 0.16, M.pavon, -0.014, -0.05, -0.33, 0.002));
  g.userData.boca = new THREE.Vector3(0, 0.018, -0.81);
  return g;
}

export function granada(M) {
  const g = new THREE.Group();
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.032, 24, 18), M.oliva);
  cuerpo.scale.set(1, 1.08, 1); g.add(cuerpo);
  g.add(tubo(0.012, 0.012, 0.02, M.acero, 0, 0.038, 0, 'y'));
  g.add(rot(caja(0.012, 0.06, 0.004, M.acero, 0.012, 0.01, 0.03, 0.001), 0.3, 0, 0.1));
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0018, 8, 20), M.aceroClaro);
  anillo.position.set(-0.02, 0.045, 0); anillo.rotation.y = Math.PI / 2; g.add(anillo);
  return g;
}

export const ARMAS = {
  pistola: { nombre: 'Catracha 9', tipo: 'Pistola', crea: pistola, danio: 26, cadencia: 3.2, auto: false, cargador: 12, reserva: Infinity, recarga: 1.1, dispersion: 0.012, perdigones: 1, alcance: 30, retroceso: 0.06 },
  rifle: { nombre: 'Lempira R', tipo: 'Rifle', crea: rifle, danio: 22, cadencia: 10, auto: true, cargador: 30, reserva: 150, recarga: 1.8, dispersion: 0.02, perdigones: 1, alcance: 45, retroceso: 0.035 },
  escopeta: { nombre: 'Ceiba 12', tipo: 'Escopeta', crea: escopeta, danio: 14, cadencia: 1.3, auto: false, cargador: 6, reserva: 36, recarga: 2.2, dispersion: 0.08, perdigones: 9, alcance: 14, retroceso: 0.12 },
  francotirador: { nombre: 'Pico Bonito', tipo: 'Francotirador', crea: francotirador, danio: 170, cadencia: 0.9, auto: false, cargador: 5, reserva: 25, recarga: 2.4, dispersion: 0.002, perdigones: 1, alcance: 90, retroceso: 0.14, mira: true },
};

// ───── DRONES ─────
function brazoConMotor(M, ang, largo, escala, h) {
  const g = new THREE.Group();
  const brazo = caja(largo, 0.014 * escala, 0.022 * escala, M.carcasaOscura, largo / 2, 0, 0, 0.004 * escala);
  g.add(brazo);
  g.add(tubo(0.022 * escala, 0.024 * escala, 0.03 * escala, M.motor, largo, 0.012 * escala, 0, 'y'));
  const rotor = new THREE.Group();
  rotor.add(new THREE.Mesh(new THREE.CircleGeometry(0.075 * escala, 32), M.helice).rotateX(-Math.PI / 2));
  const aspa = caja(0.15 * escala, 0.002 * escala, 0.011 * escala, M.motor, 0, 0.002, 0, 0.001);
  aspa.rotation.x = 0.12;
  rotor.add(aspa);
  rotor.add(tubo(0.006 * escala, 0.006 * escala, 0.008 * escala, M.aceroClaro, 0, 0.004, 0, 'y', 12));
  rotor.position.set(largo, 0.03 * escala, 0);
  g.add(rotor);
  g.add(en(new THREE.Mesh(new THREE.SphereGeometry(0.005 * escala, 8, 8), h), largo, -0.005 * escala, 0));
  g.rotation.y = ang;
  g.userData.rotor = rotor;
  return g;
}

export function avispa(M) {
  const g = new THREE.Group();
  const e = 1;
  const cuerpo = caja(0.15, 0.06, 0.22, M.carcasa, 0, 0, 0, 0.024); g.add(cuerpo);
  g.add(caja(0.11, 0.025, 0.15, M.carcasaOscura, 0, 0.038, 0.015, 0.01));
  g.add(caja(0.02, 0.012, 0.05, M.ledRojo, 0.068, 0.0, -0.04, 0.003)); // luces de frente
  g.add(caja(0.02, 0.012, 0.05, M.ledRojo, -0.068, 0.0, -0.04, 0.003));
  g.add(caja(0.06, 0.03, 0.04, M.aceroClaro, 0, 0.03, 0.1, 0.006)); // batería
  const rotores = [];
  [Math.PI / 4, 3 * Math.PI / 4, -Math.PI / 4, -3 * Math.PI / 4].forEach((a, i) => {
    const b = brazoConMotor(M, a, 0.2, e, i < 2 ? M.ledRojo : M.ledAmbar); g.add(b); rotores.push(b.userData.rotor);
  });
  // cámara (ojo)
  const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.032, 20, 16), M.carcasaOscura); ojo.position.set(0, -0.035, -0.095); g.add(ojo);
  const lente = new THREE.Mesh(new THREE.SphereGeometry(0.019, 16, 12), M.lente); lente.position.set(0, -0.038, -0.117); g.add(lente);
  const brillo = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0025, 6, 20), M.ledRojo); brillo.position.set(0, -0.038, -0.121); g.add(brillo);
  // patas
  g.add(caja(0.006, 0.035, 0.006, M.motor, 0.045, -0.04, 0.05, 0.002));
  g.add(caja(0.006, 0.035, 0.006, M.motor, -0.045, -0.04, 0.05, 0.002));
  g.add(caja(0.006, 0.006, 0.12, M.motor, 0.045, -0.058, 0.02, 0.002));
  g.add(caja(0.006, 0.006, 0.12, M.motor, -0.045, -0.058, 0.02, 0.002));
  g.userData = { rotores, punto: lente, radio: 0.28 };
  g.scale.setScalar(1.25);
  return g;
}

export function centinela(M) {
  const g = new THREE.Group();
  const e = 1.7;
  g.add(caja(0.22, 0.08, 0.3, M.carcasa, 0, 0, 0, 0.025));
  g.add(caja(0.18, 0.03, 0.22, M.blindaje, 0, 0.05, 0, 0.01));
  g.add(caja(0.226, 0.008, 0.06, M.ledRojo, 0, 0.0, -0.11, 0.002));
  const rotores = [];
  [Math.PI / 4, 3 * Math.PI / 4, -Math.PI / 4, -3 * Math.PI / 4].forEach((a) => {
    const b = brazoConMotor(M, a, 0.28, e, M.ledRojo); g.add(b); rotores.push(b.userData.rotor);
  });
  // torreta con cañón
  const torre = new THREE.Group();
  torre.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), M.carcasaOscura));
  torre.add(tubo(0.011, 0.011, 0.16, M.acero, 0, -0.005, -0.09));
  torre.add(tubo(0.016, 0.016, 0.03, M.pavon, 0, -0.005, -0.17));
  torre.position.set(0, -0.07, -0.04); g.add(torre);
  const lente = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), M.ledRojo); lente.position.set(0, -0.02, -0.152); g.add(lente);
  g.userData = { rotores, punto: lente, torre, radio: 0.42 };
  g.scale.setScalar(1.2);
  return g;
}

export function halcon(M) {
  const g = new THREE.Group();
  const e = 3.2;
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.16, 6), M.carcasa); g.add(cuerpo);
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.08, 6), M.blindaje); tapa.position.y = 0.12; g.add(tapa);
  for (let i = 0; i < 6; i++) {
    const p = caja(0.2, 0.12, 0.02, M.blindaje, 0, 0, 0, 0.006);
    const a = i * Math.PI / 3 + Math.PI / 6;
    p.position.set(Math.sin(a) * 0.35, -0.01, Math.cos(a) * 0.35); p.rotation.y = a; g.add(p);
  }
  const rotores = [];
  for (let i = 0; i < 6; i++) { const b = brazoConMotor(M, i * Math.PI / 3, 0.62, e, i % 2 ? M.ledAmbar : M.ledRojo); g.add(b); rotores.push(b.userData.rotor); }
  // núcleo (punto débil)
  const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 18), M.nucleo); nucleo.position.set(0, -0.1, -0.12); g.add(nucleo);
  const marco = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 10, 30), M.acero); marco.position.copy(nucleo.position); marco.rotation.x = 0.35; g.add(marco);
  // cañones
  [-0.2, 0.2].forEach((x) => {
    g.add(caja(0.08, 0.08, 0.18, M.carcasaOscura, x, -0.13, -0.18, 0.01));
    g.add(tubo(0.022, 0.022, 0.3, M.acero, x, -0.13, -0.38));
    g.add(tubo(0.03, 0.03, 0.05, M.pavon, x, -0.13, -0.54));
  });
  g.userData = { rotores, punto: nucleo, nucleo, radio: 1.1 };
  g.scale.setScalar(1.15);
  return g;
}

export function cajaTiros(M) {
  const g = new THREE.Group();
  g.add(caja(0.42, 0.2, 0.26, M.oliva, 0, 0.1, 0, 0.012));
  g.add(caja(0.43, 0.03, 0.27, M.pavon, 0, 0.17, 0, 0.006));
  g.add(caja(0.12, 0.015, 0.03, M.acero, 0, 0.19, 0, 0.004));
  g.add(caja(0.1, 0.06, 0.005, M.laton, 0.1, 0.1, 0.131, 0.002));
  g.userData.radio = 0.3;
  return g;
}
