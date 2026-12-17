import { useEffect, useInitData, useRef, useState } from '@lynx-js/react';
import './App.css';
import { ic } from './ic.js';
import { ARMAS, ENEMIGOS, ESTADO0, fotos, miles, reloj, type Arma, type Estado, type Fin, type IdArma } from './datos.js';

type P = 'inicio' | 'armas' | 'como' | 'preparar' | 'juego' | 'fin' | 'apagado';
type Init = { juegoEncendido?: boolean; modoAmigos?: boolean; record?: number; arma?: IdArma };
type Aviso = { texto: string; grande?: boolean; id: number };

// ───── puente con la página (cámara, motor 3D, compartir) ─────
function puente(n: string, d: unknown = {}) {
  'background only';
  try { (NativeModules as any).JuegoPuente?.accion(n, JSON.stringify(d)); } catch { /* sin puente */ }
}
function escuchar(nombre: string, cb: (d: any) => void) {
  'background only';
  const em = lynx.getJSModule('GlobalEventEmitter');
  em.addListener(nombre, cb);
  return () => em.removeListener(nombre, cb);
}

function Ic({ src, t = 20 }: { src: string; t?: number }) {
  return <image src={src} style={{ width: `${t}px`, height: `${t}px` }} />;
}
function Barrita({ v, rojo }: { v: number; rojo?: boolean }) {
  return (
    <view className="barrita">
      <view className={rojo ? 'barritaLlena barritaRoja' : 'barritaLlena'} style={{ width: `${Math.max(4, Math.round(v * 100))}%` }} />
    </view>
  );
}
function Encabezado({ titulo, atras }: { titulo: string; atras: () => void }) {
  return (
    <view className="encabezado">
      <view className="circ" bindtap={atras}><Ic src={ic.atras_n} t={18} /></view>
      <text className="encTitulo">{titulo}</text>
      <view className="hueco" />
    </view>
  );
}

// ───── inicio ─────
function Inicio({ record, amigos, jugar, armas, como, salir, arma }: {
  record: number; amigos: boolean; jugar: () => void; armas: () => void; como: () => void; salir: () => void; arma: Arma;
}) {
  return (
    <view className="pantalla fila">
      <view className="circ cerrarInicio" bindtap={salir}><Ic src={ic.x_n} t={17} /></view>
      <view className="inicioIzq">
        <text className="titulo">Comando <text className="rojoTxt">Catracho</text></text>
        <text className="lema">Los drones se metieron a la colonia. Apuntá con el teléfono y defendé tu casa.</text>
        <view className="fila" style={{ marginTop: '18px' }}>
          <view className="btn btnJugar" bindtap={jugar}><Ic src={ic.jugar_b} t={18} /><text className="btnTxt">Jugar</text></view>
          <view className="btn2 btnLado" bindtap={como}><Ic src={ic.info_n} t={17} /><text className="btn2Txt">Cómo se juega</text></view>
        </view>
        <view className="fila" style={{ marginTop: '14px' }}>
          <view className="chip"><Ic src={ic.trofeo_r} t={15} /><text className="chipTxt">Tu mejor puntaje: {miles(record)}</text></view>
          {amigos ? (
            <view className="chip" style={{ marginLeft: '8px' }}><Ic src={ic.dron_n} t={15} /><text className="chipTxt">Con amigos</text></view>
          ) : (
            <view className="chip chipApagado" style={{ marginLeft: '8px' }}><text className="chipTxtGris">Con amigos · Pronto</text></view>
          )}
        </view>
      </view>
      <view className="inicioDer" bindtap={armas}>
        <image src={fotos.halcon} className="inicioDron" mode="aspectFit" />
        <image src={fotos.avispa} className="inicioDron2" mode="aspectFit" />
        <image src={fotos[arma.id]} className="inicioArma" mode="aspectFit" />
        <view className="armaChip">
          <view className="col flex1">
            <text className="gris">Tu arma</text>
            <text className="h2">{arma.nombre} · {arma.tipo}</text>
          </view>
          <view className="miniBtn"><Ic src={ic.cambiar_n} t={15} /><text className="miniBtnTxt">Cambiar</text></view>
        </view>
      </view>
    </view>
  );
}

// ───── elegir arma ─────
function Armas({ elegida, elegir, listo }: { elegida: IdArma; elegir: (a: IdArma) => void; listo: () => void }) {
  return (
    <view className="pantalla col fondoGris">
      <Encabezado titulo="Elegí tu arma" atras={listo} />
      <view className="fila armasFila">
        {ARMAS.map((a) => {
          const si = a.id === elegida;
          return (
            <view key={a.id} className={si ? 'tarjetaArma tarjetaSi' : 'tarjetaArma'} bindtap={() => elegir(a.id)}>
              <view className="armaFotoCaja"><image src={fotos[a.id]} className="armaFoto" mode="aspectFit" /></view>
              <view className="fila">
                <view className="col flex1">
                  <text className="h2">{a.nombre}</text>
                  <text className="gris">{a.tipo}</text>
                </view>
                {si ? <view className="checkRojo"><Ic src={ic.check_b} t={13} /></view> : <view className="checkVacio" />}
              </view>
              <view className="stats">
                {(['danio', 'cadencia', 'alcance', 'cargador'] as const).map((k) => (
                  <view key={k} className="fila statFila">
                    <text className="statTxt">{k === 'danio' ? 'Daño' : k === 'cadencia' ? 'Rapidez' : k === 'alcance' ? 'Alcance' : 'Cargador'}</text>
                    <Barrita v={a[k]} rojo={si} />
                  </view>
                ))}
              </view>
              <text className="nota">{a.nota}</text>
            </view>
          );
        })}
      </view>
      <view className="fila pieArmas">
        <image src={fotos.pistola} className="pistolaMini" mode="aspectFit" />
        <text className="sub flex1">La <text className="h2">Catracha 9</text> siempre va con vos, con balas sin fin. Cambiás de arma tocando el cargador.</text>
        <view className="btn btnChico" bindtap={listo}><text className="btnTxt">Listo</text></view>
      </view>
    </view>
  );
}

// ───── cómo se juega ─────
function Como({ atras }: { atras: () => void }) {
  const pasos = [
    { i: ic.telefono_r, t: 'Mové el teléfono', d: 'Apuntás moviendo el teléfono. También podés arrastrar el dedo.' },
    { i: ic.mira_r, t: 'Dejá apretado el botón rojo', d: 'Dispara mientras lo tenés apretado. Hay uno a cada lado.' },
    { i: ic.caja_r, t: 'Agarrá la caja de tiros', d: 'Entre oleadas cae una caja. Apuntale y te da balas, vida y una granada.' },
    { i: ic.dedo_r, t: 'Tirá granadas', d: 'Sirven para grupos de drones. Empezás con dos.' },
  ];
  return (
    <view className="pantalla col fondoGris">
      <Encabezado titulo="Cómo se juega" atras={atras} />
      <view className="fila comoFila">
        <view className="col comoPasos">
          {pasos.map((p) => (
            <view key={p.t} className="fila paso">
              <view className="pasoIc"><Ic src={p.i} t={20} /></view>
              <view className="col flex1">
                <text className="h2">{p.t}</text>
                <text className="sub">{p.d}</text>
              </view>
            </view>
          ))}
        </view>
        <view className="col comoEnemigos">
          <text className="h2" style={{ marginBottom: '6px' }}>Los drones</text>
          {ENEMIGOS.map((e) => (
            <view key={e.id} className="fila enemigo">
              <image src={e.foto} className="enemigoFoto" mode="aspectFit" />
              <view className="col flex1">
                <text className="h2">{e.nombre}</text>
                <text className="sub">{e.nota}</text>
              </view>
            </view>
          ))}
          <text className="gris" style={{ marginTop: '6px' }}>Tres oleadas. En la última llega el jefe.</text>
        </view>
      </view>
    </view>
  );
}

// ───── preparar cámara ─────
function Preparar({ listo, atras, empezar }: { listo: { camara: boolean; giro: boolean } | null; atras: () => void; empezar: () => void }) {
  return (
    <view className="pantalla col">
      <Encabezado titulo="Antes de empezar" atras={atras} />
      <view className="fila prepFila">
        <view className="col flex1">
          <text className="h1">Vamos a usar tu cámara</text>
          <text className="sub" style={{ marginTop: '6px' }}>Los drones aparecen en tu cuarto de verdad. Buscá un lugar con espacio y parate.</text>
          <view className="fila permiso">
            <view className="pasoIc"><Ic src={ic.camara_r} t={20} /></view>
            <view className="col flex1">
              <text className="h2">Cámara</text>
              <text className="sub">{listo ? (listo.camara ? 'Lista' : 'Sin cámara: jugás en el cuarto de práctica') : 'Te la vamos a pedir ahorita'}</text>
            </view>
            {listo?.camara ? <view className="checkRojo"><Ic src={ic.check_b} t={13} /></view> : null}
          </view>
          <view className="fila permiso">
            <view className="pasoIc"><Ic src={ic.telefono_r} t={20} /></view>
            <view className="col flex1">
              <text className="h2">Movimiento del teléfono</text>
              <text className="sub">{listo ? (listo.giro ? 'Listo' : 'No disponible: apuntás arrastrando el dedo') : 'Para apuntar moviendo el teléfono'}</text>
            </view>
            {listo?.giro ? <view className="checkRojo"><Ic src={ic.check_b} t={13} /></view> : null}
          </view>
        </view>
        <view className="col prepDer">
          <image src={fotos.caja} className="prepCaja" mode="aspectFit" />
          {listo ? (
            <view className="btn" bindtap={empezar}><Ic src={ic.jugar_b} t={18} /><text className="btnTxt">A defender</text></view>
          ) : (
            <view className="btn"><Ic src={ic.camara_b} t={18} /><text className="btnTxt">Activar y seguir</text></view>
          )}
          <text className="gris" style={{ marginTop: '8px', textAlign: 'center' }}>Nada se graba ni se sube.</text>
        </view>
      </view>
    </view>
  );
}

// ───── juego (lo de encima de la cámara) ─────
function Juego({ e, aviso, pausa, pausar, seguir, centrar, salir, sonido, cambiarSonido }: {
  e: Estado; aviso: Aviso | null; pausa: boolean; pausar: () => void; seguir: () => void; centrar: () => void;
  salir: () => void; sonido: boolean; cambiarSonido: () => void;
}) {
  const dedo = useRef<{ id: number; x: number; y: number } | null>(null);
  const toque = (ev: any) => {
    const t = ev.changedTouches?.[0] ?? ev.touches?.[0];
    if (!t) return;
    dedo.current = { id: t.identifier ?? 0, x: t.clientX ?? t.pageX ?? 0, y: t.clientY ?? t.pageY ?? 0 };
  };
  const mover = (ev: any) => {
    const d = dedo.current;
    if (!d) return;
    const lista = [...(ev.changedTouches ?? []), ...(ev.touches ?? [])];
    const t = lista.find((x: any) => (x.identifier ?? 0) === d.id) ?? lista[0];
    if (!t) return;
    const x = t.clientX ?? t.pageX ?? 0, y = t.clientY ?? t.pageY ?? 0;
    puente('mirar', { dx: x - d.x, dy: y - d.y });
    d.x = x; d.y = y;
  };
  const soltar = () => { dedo.current = null; };
  const gatillo = (on: boolean) => puente('gatillo', { on });

  const jefe = e.jefe;
  const balas = e.reserva < 0 ? '∞' : String(e.reserva);
  return (
    <view className="pantalla pantallaJuego">
      <view className="capaMirar" bindtouchstart={toque} bindtouchmove={mover} bindtouchend={soltar} bindtouchcancel={soltar} />

      {/* arriba */}
      <view className="hudArriba">
        <view className="fila">
          <view className="vidrio circVidrio" bindtap={pausar}><Ic src={ic.pausa_n} t={17} /></view>
          <view className="vidrio circVidrio" style={{ marginLeft: '8px' }} bindtap={centrar}><Ic src={ic.centrar_n} t={17} /></view>
          <view className="vidrio capsula" style={{ marginLeft: '8px' }}>
            <Ic src={ic.corazon_r} t={16} />
            <view className="vidaBarra"><view className={e.vida < 35 ? 'vidaLlena vidaBaja' : 'vidaLlena'} style={{ width: `${Math.max(0, e.vida)}%` }} /></view>
            <text className="capsulaNum">{Math.max(0, Math.ceil(e.vida))}</text>
          </view>
        </view>
        <view className="col centroArriba">
          {jefe ? (
            <view className="vidrio jefeCaja">
              <view className="fila"><Ic src={ic.dron_r} t={15} /><text className="jefeTxt">{jefe.nombre}</text></view>
              <view className="jefeBarra"><view className="jefeLlena" style={{ width: `${Math.max(0, (jefe.vida / jefe.max) * 100)}%` }} /></view>
            </view>
          ) : (
            <view className="vidrio capsula">
              <text className="capsulaTxt">Oleada {e.oleada} de {e.oleadas}</text>
              {e.quedan > 0 ? <text className="capsulaGris"> · Quedan {e.quedan}</text> : null}
            </view>
          )}
          {aviso && !aviso.grande ? <view className="avisoChico"><text className="avisoChicoTxt">{aviso.texto}</text></view> : null}
        </view>
        <view className="vidrio capsula">
          <Ic src={ic.trofeo_r} t={15} />
          <text className="capsulaNum">{miles(e.puntos)}</text>
        </view>
      </view>

      {/* centro */}
      {aviso?.grande ? <view className="avisoGrande"><text className="avisoGrandeTxt">{aviso.texto}</text></view> : null}
      {e.recargando ? <view className="bajoMira"><text className="bajoMiraTxt">Recargando…</text></view> : null}
      {e.descanso > 0 && !aviso?.grande ? (
        <view className="bajoMira"><text className="bajoMiraTxt">Siguiente oleada en {Math.ceil(e.descanso)}</text></view>
      ) : null}
      {e.caja ? (
        <view className="btn agarrar" bindtap={() => puente('agarrar')}><Ic src={ic.caja_b} t={18} /><text className="btnTxt">Agarrar caja</text></view>
      ) : null}

      {/* abajo izquierda */}
      <view className="disparoIzq" bindtouchstart={() => gatillo(true)} bindtouchend={() => gatillo(false)} bindtouchcancel={() => gatillo(false)}>
        <Ic src={ic.mira_b} t={26} />
      </view>
      <view className={e.granadas > 0 ? 'vidrio granadaBtn' : 'vidrio granadaBtn apagadoBtn'} bindtap={() => puente('granada')}>
        <image src={fotos.granada} style={{ width: '22px', height: '29px' }} mode="aspectFit" />
        <view className="insignia"><text className="insigniaTxt">{e.granadas}</text></view>
      </view>

      {/* abajo centro: arma y balas */}
      <view className="vidrio armaHud" bindtap={() => puente('cambiarArma')}>
        <image src={fotos[e.arma]} className="armaHudFoto" mode="aspectFit" />
        <view className="col">
          <text className="balas">{e.cargador}<text className="balasGris"> / {balas}</text></text>
          <text className="armaHudNombre">{e.nombreArma}</text>
        </view>
        {e.dosArmas ? <view className="cambiarMini"><Ic src={ic.cambiar_n} t={13} /></view> : null}
      </view>

      {/* abajo derecha */}
      <view className="vidrio recargaBtn" bindtap={() => puente('recargar')}><Ic src={ic.recargar_n} t={20} /></view>
      {e.puedeZoom ? (
        <view className={e.zoom ? 'zoomBtn zoomSi' : 'vidrio zoomBtn'} bindtap={() => puente('mira', {})}>
          <Ic src={e.zoom ? ic.mira_b : ic.mira_n} t={20} />
        </view>
      ) : null}
      <view className="disparoDer" bindtouchstart={() => gatillo(true)} bindtouchend={() => gatillo(false)} bindtouchcancel={() => gatillo(false)}>
        <Ic src={ic.mira_b} t={34} />
      </view>

      {pausa ? (
        <view className="velo">
          <view className="tarjeta">
            <text className="h1" style={{ textAlign: 'center' }}>Pausa</text>
            <view className="btn" style={{ marginTop: '14px' }} bindtap={seguir}><Ic src={ic.jugar_b} t={18} /><text className="btnTxt">Seguir</text></view>
            <view className="fila" style={{ marginTop: '10px' }}>
              <view className="btn2 flex1" bindtap={centrar}><Ic src={ic.centrar_n} t={17} /><text className="btn2Txt">Centrar vista</text></view>
              <view className="btn2 flex1" style={{ marginLeft: '8px' }} bindtap={cambiarSonido}>
                <Ic src={sonido ? ic.sonido_n : ic.mudo_n} t={17} /><text className="btn2Txt">{sonido ? 'Sonido' : 'Sin sonido'}</text>
              </view>
            </view>
            <view className="btn2" style={{ marginTop: '10px' }} bindtap={salir}><Ic src={ic.x_n} t={15} /><text className="btn2Txt">Salir al menú</text></view>
          </view>
        </view>
      ) : null}
    </view>
  );
}

// ───── final ─────
function Final({ f, record, otra, publicar, menu }: { f: Fin; record: boolean; otra: () => void; publicar: () => void; menu: () => void }) {
  const datos = [
    { t: 'Puntos', v: miles(f.puntos) },
    { t: 'Drones botados', v: String(f.bajas) },
    { t: 'Puntería', v: `${f.precision}%` },
    { t: 'Tiempo', v: reloj(f.tiempo) },
  ];
  return (
    <view className="pantalla fila fondoGris">
      <view className="col finIzq">
        <image src={f.gano ? fotos.halcon : fotos.centinela} className="finFoto" mode="aspectFit" />
        <text className="titulo" style={{ textAlign: 'center' }}>{f.gano ? '¡Ganaste!' : 'Te botaron'}</text>
        <text className="sub" style={{ textAlign: 'center', marginTop: '4px' }}>
          {f.gano ? 'Bajaste al Halcón y la colonia quedó tranquila.' : `Llegaste a la oleada ${f.oleada}. Probá con otra arma.`}
        </text>
        {record ? <view className="chip chipRojo" style={{ marginTop: '10px' }}><Ic src={ic.trofeo_r} t={15} /><text className="chipTxtRojo">Nuevo récord</text></view> : null}
      </view>
      <view className="col finDer">
        <view className="tarjeta finTarjeta">
          {datos.map((d) => (
            <view key={d.t} className="fila finDato">
              <text className="sub flex1">{d.t}</text>
              <text className="finNum">{d.v}</text>
            </view>
          ))}
          <view className="fila finDato finXp">
            <text className="h2 flex1">Experiencia</text>
            <text className="finNum rojoTxt">+{miles(f.xp)} XP</text>
          </view>
        </view>
        <view className="btn" style={{ marginTop: '12px' }} bindtap={otra}><Ic src={ic.recargar_b} t={18} /><text className="btnTxt">Jugar otra vez</text></view>
        <view className="fila" style={{ marginTop: '8px' }}>
          <view className="btn2 flex1" bindtap={publicar}><Ic src={ic.compartir_n} t={17} /><text className="btn2Txt">Publicar en Faayu</text></view>
          <view className="btn2 flex1" style={{ marginLeft: '8px' }} bindtap={menu}><text className="btn2Txt">Menú</text></view>
        </view>
      </view>
    </view>
  );
}

// ───── app ─────
export function App() {
  const init = useInitData() as Init;
  const [p, setP] = useState<P>(init.juegoEncendido === false ? 'apagado' : 'inicio');
  const [arma, setArma] = useState<IdArma>(init.arma && init.arma !== 'pistola' ? init.arma : 'rifle');
  const [record, setRecord] = useState(init.record ?? 0);
  const [nuevoRecord, setNuevoRecord] = useState(false);
  const [listo, setListo] = useState<{ camara: boolean; giro: boolean } | null>(null);
  const [e, setE] = useState<Estado>(ESTADO0);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [pausa, setPausa] = useState(false);
  const [sonido, setSonido] = useState(true);
  const [fin, setFin] = useState<Fin | null>(null);
  const recordRef = useRef(record);
  recordRef.current = record;
  const avisoId = useRef(0);

  useEffect(() => {
    const quitar = [
      escuchar('estado', (d: Estado) => setE(d)),
      escuchar('listo', (d: { camara: boolean; giro: boolean }) => setListo(d)),
      escuchar('pausar', () => setPausa(true)),
      escuchar('aviso', (d: { texto: string; grande?: boolean }) => {
        const id = ++avisoId.current;
        setAviso({ ...d, id });
        setTimeout(() => { if (avisoId.current === id) setAviso(null); }, d.grande ? 1800 : 1500);
      }),
      escuchar('fin', (d: Fin) => {
        setFin(d);
        const r = d.puntos > recordRef.current;
        setNuevoRecord(r);
        if (r) setRecord(d.puntos);
        setPausa(false);
        setP('fin');
        puente('pantalla', { p: 'fin' });
      }),
    ];
    return () => quitar.forEach((q) => q());
  }, []);

  const ir = (n: P) => { setP(n); puente('pantalla', { p: n }); };
  const empezar = () => {
    setE({ ...ESTADO0, arma, nombreArma: ARMAS.find((a) => a.id === arma)!.nombre });
    setPausa(false); setAviso(null); setFin(null);
    puente('empezar', { arma });
    ir('juego');
  };
  const jugar = () => (listo ? empezar() : ir('preparar'));
  const pausar = () => { setPausa(true); puente('pausa'); };
  const seguir = () => { setPausa(false); puente('seguir'); };
  const salir = () => { setPausa(false); puente('salir'); ir('inicio'); };
  const cambiarSonido = () => { const s = !sonido; setSonido(s); puente('sonido', { on: s }); };
  const elegida = ARMAS.find((a) => a.id === arma) ?? ARMAS[0]!;

  if (p === 'apagado') {
    return (
      <view className="pantalla col centro">
        <Ic src={ic.dron_r} t={40} />
        <text className="h1" style={{ marginTop: '10px' }}>Comando Catracho está descansando</text>
        <text className="sub" style={{ marginTop: '4px' }}>Volvé más tarde, ya mero regresa.</text>
        <view className="btn2 btnLado" style={{ marginTop: '16px' }} bindtap={() => puente('salirJuego')}><Ic src={ic.atras_n} t={16} /><text className="btn2Txt">Volver</text></view>
      </view>
    );
  }
  if (p === 'armas') return <Armas elegida={arma} elegir={(a) => { setArma(a); puente('guardarArma', { arma: a }); }} listo={() => ir('inicio')} />;
  if (p === 'como') return <Como atras={() => ir('inicio')} />;
  if (p === 'preparar') return <Preparar listo={listo} atras={() => ir('inicio')} empezar={empezar} />;
  if (p === 'juego') {
    return <Juego e={e} aviso={aviso} pausa={pausa} pausar={pausar} seguir={seguir} centrar={() => puente('centrar')} salir={salir} sonido={sonido} cambiarSonido={cambiarSonido} />;
  }
  if (p === 'fin' && fin) {
    return <Final f={fin} record={nuevoRecord} otra={empezar} publicar={() => puente('publicar', fin)} menu={() => ir('inicio')} />;
  }
  return (
    <Inicio record={record} amigos={!!init.modoAmigos} arma={elegida} jugar={jugar} armas={() => ir('armas')} como={() => ir('como')} salir={() => puente('salirJuego')} />
  );
}

