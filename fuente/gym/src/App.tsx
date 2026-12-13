import { useEffect, useInitData, useMemo, useRef, useState } from '@lynx-js/react';
import './App.css';
import { ic } from './ic.js';
import { EJERCICIOS, MUSCULOS, ej } from './catalogo.js';
import {
  AJUSTES_BASE, cuando, diasEstaSemana, duracionRutina, ejemplo, ejerciciosHechos, fechaCorta, fuerzaPorSemana, hoyToca,
  medallas, mesCorto, miles, nombreDia, peso, recordDe, redondear, reloj, semanasSeguidas, ultimaVez, volumenDe,
  type Ajustes, type Entreno, type Estado, type Rutina, type SerieHecha,
} from './datos.js';
import portada from './assets/fotos/portada.jpg';
import lesly from './assets/fotos/lesly.jpg';
import kevin from './assets/fotos/kevin.jpg';
import lesly_gym from './assets/fotos/lesly_gym.jpg';

type P =
  | 'perfil' | 'nueva' | 'ejercicios' | 'entreno' | 'terminado' | 'progreso' | 'medallas' | 'ajustes' | 'creditos' | 'visita';
type SerieViva = { kg: string; reps: string; hecho: boolean; tipo: 'C' | 'N' };
type EjVivo = { id: string; series: SerieViva[]; anterior: SerieHecha[] };
type EntrenoVivo = { rutina: Rutina; inicio: number; idx: number; ejercicios: EjVivo[] };
type Resultado = { entreno: Entreno; records: string[]; nuevas: string[] };

const MEDALLA_IMG = { roja: ic.medalla_roja, negra: ic.medalla_negra, dorada: ic.medalla_dorada };

// ───── puente con la app (guardar, sonido, fotos) ─────
function puente(accion: string, datos: unknown) {
  'background only';
  try { (NativeModules as any).FaayuPuente?.navegar(accion, JSON.stringify(datos)); } catch { /* sin puente */ }
}

// ───── piezas ─────
function Ic({ src, t = 20 }: { src: string; t?: number }) {
  return <image src={src} style={{ width: `${t}px`, height: `${t}px` }} />;
}
function Dibujo({ id, t, cuadro = 0 }: { id: string; t: number; cuadro?: number }) {
  const e = ej(id);
  const src = e ? e.cuadros[cuadro % e.cuadros.length]! : '';
  return <image src={src} mode="aspectFit" style={{ width: `${t}px`, height: `${t}px` }} />;
}
function Barra({ titulo, atras, x, derecha }: { titulo: string; atras: () => void; x?: boolean; derecha?: any }) {
  return (
    <view className="barra">
      <view className="circ" bindtap={atras}><Ic src={x ? ic.x_n : ic.back_n} t={18} /></view>
      <text className="barraTitulo">{titulo}</text>
      {derecha ?? <view className="hueco" />}
    </view>
  );
}
function Sw({ on, cambiar }: { on: boolean; cambiar: () => void }) {
  return <view className={on ? 'sw swOn' : 'sw'} bindtap={cambiar}><view className="swBola" /></view>;
}
function Nav({ yo }: { yo: string }) {
  return (
    <>
      <view className="navSombra" />
      <view className="nav">
        <view className="navBtn"><Ic src={ic.home_n} t={25} /></view>
        <view className="navBtn"><Ic src={ic.shop_n} t={25} /></view>
        <view className="navBtn"><view className="navMas"><Ic src={ic.plus_b} t={20} /></view></view>
        <view className="navBtn"><Ic src={ic.msg_n} t={26} /><view className="navNum"><text className="navNumTxt">+9</text></view></view>
        <view className="navBtn"><image src={yo} className="navYo" /><view className="navPunto" /></view>
      </view>
    </>
  );
}

function Cabeza({ visita, atras, irAjustes }: { visita: boolean; atras?: () => void; irAjustes?: () => void }) {
  return (
    <view className="cabeza">
      <image src={portada} className="portada" mode="aspectFill" />
      <view className="portadaVelo" />
      {visita ? <view className="circ atrasPerfil" bindtap={atras}><Ic src={ic.back_n} t={18} /></view> : null}
      <image src={lesly} className="foto" mode="aspectFill" />
      {visita ? null : <view className="fotoMas"><Ic src={ic.plus_b} t={11} /></view>}
      <view className="nombreCaja">
        <view className="fila"><text className="nombre">Lesly Oliva</text><view style={{ marginLeft: '5px' }}><Ic src={ic.verif_r} t={15} /></view></view>
        <text className="usuario">@leslyoliva</text>
        <view className="fila" style={{ marginTop: '6px' }}><Ic src={ic.pin_n} t={12} /><text className="lugar">Honduras</text></view>
      </view>
      <text className="bio">Influencer de Faayu 🇭🇳</text>
      <view className="numeros">
        {[['215', 'Siguiendo'], ['846', 'Seguidores'], ['912', 'Me gusta']].map(([n, t]) => (
          <view key={t} className="numero"><text className="numeroN">{n}</text><text className="numeroT">{t}</text></view>
        ))}
      </view>
      <view className="botonesPerfil">
        {visita ? (
          <>
            <view className="bPerfil bPerfilGris"><text className="bPerfilTxt">Siguiendo</text></view>
            <view className="bCirc"><Ic src={ic.msg_n} t={13} /></view>
          </>
        ) : (
          <>
            <view className="bPerfil"><text className="bPerfilTxt">Editar</text></view>
            <view className="bCirc bCircRojo"><Ic src={ic.userplus_b} t={14} /></view>
            <view className="bCirc" bindtap={irAjustes}><Ic src={ic.gear_n} t={13} /></view>
          </>
        )}
      </view>
    </view>
  );
}

function Pestanas({ visita }: { visita: boolean }) {
  const lista = visita ? [ic.grid_g, ic.steps_g, ic.repost_g] : [ic.grid_g, ic.steps_g, ic.lock_g, ic.eyeoff_g, ic.bookmark_g, ic.repost_g];
  return (
    <view className="pestanas">
      {lista.map((s, i) => <view key={i} className="pestana"><Ic src={s} t={20} /></view>)}
      <view className="pestana"><Ic src={ic.dumb_n} t={21} /><view className="rayita" /></view>
    </view>
  );
}

// ═══════════════ App ═══════════════
export function App() {
  const init = useInitData() as { como?: string; nuevo?: boolean; guardado?: string };
  const comoVisita = init?.como === 'visita';
  const [est, setEst] = useState<Estado>(() => {
    if (init?.nuevo) return { rutinas: [], entrenos: [], ajustes: { ...AJUSTES_BASE }, fotos: [] };
    try {
      if (init?.guardado) {
        const g = JSON.parse(init.guardado) as Estado;
        const base = ejemplo();
        return { ...g, ajustes: { ...AJUSTES_BASE, ...g.ajustes }, fotos: base.fotos.concat((g.fotos ?? []).filter((f) => !f.ejemplo && !f.src.startsWith('blob:'))) };
      }
    } catch { /* datos dañados: se empieza con el ejemplo */ }
    return ejemplo();
  });
  const [pila, setPila] = useState<P[]>([comoVisita ? 'visita' : 'perfil']);
  const p = pila[pila.length - 1]!;
  const ir = (x: P) => setPila((s) => [...s, x]);
  const atras = () => setPila((s) => (s.length > 1 ? s.slice(0, -1) : s));
  const aRaiz = () => setPila((s) => [s[0]!]);

  const [aviso, setAviso] = useState('');
  const avisoT = useRef<any>(null);
  const avisar = (t: string) => { setAviso(t); clearTimeout(avisoT.current); avisoT.current = setTimeout(() => setAviso(''), 2400); };

  // guardar cada cambio (solo la dueña)
  const primera = useRef(true);
  useEffect(() => {
    if (primera.current) { primera.current = false; return; }
    if (comoVisita || init?.nuevo) return;
    puente('guardar', { ...est, fotos: est.fotos.filter((f) => !f.ejemplo && !f.src.startsWith('blob:')) });
  }, [est]);
  const cambiar = (f: (e: Estado) => Estado) => setEst((e) => f(e));
  const aj = est.ajustes;
  const ponerAj = (a: Partial<Ajustes>) => cambiar((e) => ({ ...e, ajustes: { ...e.ajustes, ...a } }));

  const med = useMemo(() => medallas(est.entrenos), [est.entrenos]);
  const racha = semanasSeguidas(est.entrenos);

  // ───── nueva rutina ─────
  const [selMus, setSelMus] = useState<string[]>([]);
  const [selEj, setSelEj] = useState<string[]>([]);
  const [nombreR, setNombreR] = useState('');
  const [buscar, setBuscar] = useState('');
  const [equipo, setEquipo] = useState('Todos');
  const nuevaRutina = () => { setSelMus([]); setSelEj([]); setNombreR(''); setBuscar(''); setEquipo('Todos'); ir('nueva'); };
  const guardarRutina = () => {
    if (!selEj.length) return avisar('Escogé al menos un ejercicio');
    const nombre = nombreR.trim() || selMus.map((m, i) => (i ? m.toLowerCase() : m)).join(' y ');
    const r: Rutina = { id: 'r' + Date.now(), nombre, ejercicios: selEj.map((id) => ({ id, series: 3, reps: ej(id).musculo === 'Abdomen' ? 15 : 10 })) };
    cambiar((e) => ({ ...e, rutinas: [...e.rutinas, r] }));
    aRaiz();
    avisar('Rutina guardada');
  };

  // ───── entrenando ─────
  const [vivo, setVivo] = useState<EntrenoVivo | null>(null);
  const [ahora, setAhora] = useState(Date.now());
  const [cuadro, setCuadro] = useState(0);
  const [descanso, setDescanso] = useState<{ fin: number; total: number } | null>(null);
  const [res, setRes] = useState<Resultado | null>(null);
  const sono = useRef(false);

  useEffect(() => {
    if (p !== 'entreno') return;
    const t1 = setInterval(() => setAhora(Date.now()), 500);
    const t2 = setInterval(() => setCuadro((c) => c + 1), 750);
    return () => { clearInterval(t1); clearInterval(t2); };
  }, [p]);
  useEffect(() => {
    if (!descanso) return;
    if (ahora >= descanso.fin && !sono.current) {
      sono.current = true;
      if (aj.sonido) puente('sonar', {});
      setDescanso(null);
      avisar('¡A darle! Seguí con la otra serie');
    }
  }, [ahora, descanso]);

  const empezar = (r: Rutina) => {
    'background only';
    if (!r.ejercicios.length) return avisar('Esta rutina no tiene ejercicios');
    puente('prepararSonido', {});
    const ejercicios: EjVivo[] = r.ejercicios.map((x) => {
      const ant = ultimaVez(est.entrenos, x.id);
      const top = ant.filter((s) => s.tipo === 'N').reduce((m, s) => Math.max(m, s.kg), 0);
      const series: SerieViva[] = [];
      if (top > 0) series.push({ kg: String(redondear(top * 0.6)), reps: '12', hecho: false, tipo: 'C' });
      for (let i = 0; i < x.series; i++) series.push({ kg: top ? String(top) : '', reps: String(x.reps), hecho: false, tipo: 'N' });
      return { id: x.id, series, anterior: ant };
    });
    setVivo({ rutina: r, inicio: Date.now(), idx: 0, ejercicios });
    setDescanso(null);
    setAhora(Date.now());
    ir('entreno');
  };
  const cambiarSerie = (ei: number, si: number, campo: Partial<SerieViva>) =>
    setVivo((v) => v && ({ ...v, ejercicios: v.ejercicios.map((x, i) => i !== ei ? x : { ...x, series: x.series.map((s, j) => j !== si ? s : { ...s, ...campo }) }) }));
  const empezarDescanso = (seg = aj.descanso) => { sono.current = false; setDescanso({ fin: Date.now() + seg * 1000, total: seg }); setAhora(Date.now()); };
  const marcarSerie = () => {
    if (!vivo) return;
    const x = vivo.ejercicios[vivo.idx]!;
    const si = x.series.findIndex((s) => !s.hecho);
    if (si < 0) {
      if (vivo.idx < vivo.ejercicios.length - 1) setVivo({ ...vivo, idx: vivo.idx + 1 });
      else terminarEntreno();
      return;
    }
    const s = x.series[si]!;
    if (!Number(s.reps)) return avisar('Poné cuántas repeticiones hiciste');
    cambiarSerie(vivo.idx, si, { hecho: true });
    const quedan = x.series.filter((y, j) => !y.hecho && j !== si).length;
    const ultimoEj = vivo.idx === vivo.ejercicios.length - 1;
    if (quedan > 0 || !ultimoEj) empezarDescanso(s.tipo === 'C' ? Math.min(60, aj.descanso) : aj.descanso);
    if (quedan === 0 && !ultimoEj) setVivo((v) => v && { ...v, idx: v.idx + 1 });
  };
  const agregarSerie = () => {
    if (!vivo) return;
    const x = vivo.ejercicios[vivo.idx]!;
    const u = x.series[x.series.length - 1];
    setVivo({ ...vivo, ejercicios: vivo.ejercicios.map((y, i) => i !== vivo.idx ? y : { ...y, series: [...y.series, { kg: u?.kg ?? '', reps: u?.reps ?? '10', hecho: false, tipo: 'N' }] }) });
  };
  const terminarEntreno = () => {
    if (!vivo) return;
    const hechos = vivo.ejercicios
      .map((x) => ({ id: x.id, series: x.series.filter((s) => s.hecho).map((s) => ({ kg: Number(s.kg) || 0, reps: Number(s.reps) || 0, tipo: s.tipo })) }))
      .filter((x) => x.series.length);
    setDescanso(null);
    if (!hechos.length) { setVivo(null); aRaiz(); avisar('No marcaste ninguna serie, no se guardó'); return; }
    const fin = Date.now();
    const entreno: Entreno = { id: 'e' + fin, fecha: vivo.inicio, rutina: vivo.rutina.id, nombre: vivo.rutina.nombre, min: Math.max(1, Math.round((fin - vivo.inicio) / 60000)), ejercicios: hechos };
    const records = hechos.filter((x) => { const r = recordDe(est.entrenos, x.id).max; return r > 0 && Math.max(...x.series.map((s) => s.kg)) > r; }).map((x) => x.id);
    const antes = new Set(med.lista.filter((m) => m.fecha).map((m) => m.id));
    const despues = medallas([...est.entrenos, entreno]).lista.filter((m) => m.fecha && !antes.has(m.id)).map((m) => m.id);
    cambiar((e) => ({ ...e, entrenos: [...e.entrenos, entreno] }));
    setRes({ entreno, records, nuevas: despues });
    setVivo(null);
    setPila((s) => [s[0]!, 'terminado']);
  };

  // ───── progreso ─────
  const [tabProg, setTabProg] = useState<'fuerza' | 'fotos'>('fuerza');
  const hechosIds = useMemo(() => ejerciciosHechos(est.entrenos), [est.entrenos]);
  const [ejProg, setEjProg] = useState('');
  useEffect(() => {
    const h = (d: any) => {
      if (d?.para !== 'gymFoto') return;
      if (d.error) return avisar(d.error);
      if (d.url) { cambiar((e) => ({ ...e, fotos: [...e.fotos, { src: d.url, fecha: Date.now() }] })); avisar('Foto agregada'); }
    };
    const em = lynx.getJSModule('GlobalEventEmitter');
    em.addListener('archivoListo', h);
    return () => em.removeListener('archivoListo', h);
  }, []);

  // ───── visita ─────
  const [copiar, setCopiar] = useState<Rutina | null>(null);
  const [copiadas, setCopiadas] = useState<string[]>([]);

  const u = aj.unidad;
  let pantalla: any = null;

  // ═════ G1 · Tu perfil, pestaña Gym ═════
  if (p === 'perfil') {
    const hoy = hoyToca(est);
    const dias = diasEstaSemana(est.entrenos);
    const hoyIdx = (new Date().getDay() + 6) % 7;
    const ultimos = [...est.entrenos].reverse().slice(0, 4);
    pantalla = (
      <view className="pagina fondoGris">
        <scroll-view scroll-orientation="vertical" className="llenar">
          <Cabeza visita={false} irAjustes={() => ir('ajustes')} />
          <Pestanas visita={false} />
          <view className="pad" style={{ paddingBottom: '110px' }}>
            <view className="secc" style={{ marginTop: '14px' }}>
              <text className="h">Mi gym</text>
              <view className="fila">
                <view className="circ circBlanco" bindtap={() => { setTabProg('fuerza'); ir('progreso'); }}><Ic src={ic.chart_n} t={17} /></view>
                <view className="circ circBlanco" style={{ marginLeft: '8px' }} bindtap={() => ir('ajustes')}><Ic src={ic.gear_n} t={17} /></view>
              </view>
            </view>
            {hoy ? (
              <view className="tarjeta hoy" bindtap={() => empezar(hoy)}>
                <view className="dibujo64"><Dibujo id={hoy.ejercicios[0]?.id ?? 'squat'} t={52} /></view>
                <view className="col flex1">
                  <text className="gris">Hoy toca · {nombreDia(Date.now())}</text>
                  <text className="hoyNombre">{hoy.nombre}</text>
                  <text className="sub">{hoy.ejercicios.length} ejercicios · {duracionRutina(hoy)} min</text>
                </view>
                <view className="empezar"><text className="empezarTxt">Empezar</text></view>
              </view>
            ) : (
              <view className="tarjeta vacio">
                <Ic src={ic.dumb_g} t={30} />
                <text className="vacioTxt">Todavía no tenés rutinas. Armá la primera y empezá a entrenar.</text>
                <view className="empezar" style={{ marginTop: '12px' }} bindtap={nuevaRutina}><text className="empezarTxt">Crear rutina</text></view>
              </view>
            )}
            <view className="secc">
              <text className="h2">Esta semana</text>
              {racha > 0 ? <view className="racha"><Ic src={ic.fire_r} t={13} /><text className="rachaTxt">{racha} {racha === 1 ? 'semana' : 'semanas seguidas'}</text></view> : null}
            </view>
            <view className="tarjeta semana">
              {'LMMJVSD'.split('').map((d, i) => (
                <view key={i} className="dia">
                  <view className={`diaBola${dias.has(i) ? ' diaBolaOn' : ''}${i === hoyIdx ? ' diaHoy' : ''}`}>
                    {dias.has(i) ? <Ic src={ic.check_b} t={13} /> : <text className="diaLetra">{d}</text>}
                  </view>
                  <text className="diaAbajo">{d}</text>
                </view>
              ))}
            </view>
            <view className="secc">
              <text className="h2">Mis rutinas</text>
              <view className="pildora" bindtap={nuevaRutina}><Ic src={ic.plus_n} t={12} /><text className="pildoraTxt">Nueva</text></view>
            </view>
            {est.rutinas.length ? (
              <scroll-view scroll-orientation="horizontal" className="rutinas">
                <view className="fila" style={{ alignItems: 'flex-start' }}>
                  {est.rutinas.map((r) => (
                    <view key={r.id} className="tarjeta rutina" bindtap={() => empezar(r)}>
                      <view className="rutinaDibujo"><Dibujo id={r.ejercicios[0]?.id ?? 'squat'} t={70} /></view>
                      <text className="rutinaNombre">{r.nombre}</text>
                      <text className="sub">{r.ejercicios.length} ejercicios · {duracionRutina(r)} min</text>
                    </view>
                  ))}
                </view>
              </scroll-view>
            ) : <text className="sub">Tocá "Nueva" para armar una rutina.</text>}
            {ultimos.length ? (
              <>
                <view className="secc"><text className="h2">Últimos entrenos</text></view>
                <view className="tarjeta">
                  {ultimos.map((e) => (
                    <view key={e.id} className="ultimo">
                      <view className="col flex1">
                        <text className="t14">{e.nombre}</text>
                        <text className="sub">{cuando(e.fecha)} · {e.min} min</text>
                      </view>
                      <text className="t14">{u === 'lb' ? miles(volumenDe(e) * 2.20462) + ' lb' : miles(volumenDe(e)) + ' kg'}</text>
                    </view>
                  ))}
                </view>
              </>
            ) : null}
          </view>
        </scroll-view>
        <Nav yo={lesly} />
      </view>
    );
  }

  // ═════ G2 · Nueva rutina: músculos ═════
  if (p === 'nueva')
    pantalla = (
      <view className="pagina">
        <Barra titulo="Nueva rutina" atras={atras} x />
        <scroll-view scroll-orientation="vertical" className="llenar">
          <view className="pad">
            <text className="h1" style={{ marginTop: '6px' }}>¿Qué vas a entrenar?</text>
            <text className="sub" style={{ margin: '6px 0 16px 0', fontSize: '13.5px' }}>Tocá uno o varios músculos.</text>
            <view className="musculos">
              {MUSCULOS.map((m) => {
                const on = selMus.includes(m.nombre);
                return (
                  <view key={m.nombre} className={on ? 'musculo musculoOn' : 'musculo'} bindtap={() => setSelMus((s) => on ? s.filter((x) => x !== m.nombre) : [...s, m.nombre])}>
                    <image src={on ? m.rojo : m.negro} mode="aspectFit" style={{ width: '84px', height: '84px' }} />
                    <text className="musculoTxt">{m.nombre}</text>
                    {on ? <view className="palomita"><Ic src={ic.check_b} t={12} /></view> : null}
                  </view>
                );
              })}
            </view>
          </view>
        </scroll-view>
        <view className="abajo">
          <view className={selMus.length ? 'btn' : 'btn btnApagado'} bindtap={() => { if (!selMus.length) return avisar('Escogé al menos un músculo'); setNombreR(selMus.map((m, i) => (i ? m.toLowerCase() : m)).join(' y ')); ir('ejercicios'); }}>
            <text className="btnTxt">{selMus.length ? `Ver ejercicios · ${selMus.length} ${selMus.length === 1 ? 'músculo' : 'músculos'}` : 'Escogé un músculo'}</text>
          </view>
        </view>
      </view>
    );

  // ═════ G3 · Escoger ejercicios ═════
  if (p === 'ejercicios') {
    const q = buscar.trim().toLowerCase();
    const lista = EJERCICIOS.filter((e) => (q ? e.nombre.toLowerCase().includes(q) : selMus.includes(e.musculo)) && (equipo === 'Todos' || e.equipo === equipo));
    pantalla = (
      <view className="pagina">
        <Barra titulo={nombreR || 'Tu rutina'} atras={atras} />
        <view className="pad">
          <view className="campo">
            <text className="gris">Nombre</text>
            <input className="campoInput" {...({ value: nombreR } as any)} placeholder="Ej.: Pierna y glúteo" bindinput={(e: any) => setNombreR(e.detail.value)} />
          </view>
          <view className="buscador">
            <Ic src={ic.search_g} t={16} />
            <input className="buscadorInput" {...({ value: buscar } as any)} placeholder="Buscar cualquier ejercicio" bindinput={(e: any) => setBuscar(e.detail.value)} />
          </view>
        </view>
        <scroll-view scroll-orientation="horizontal" className="chips">
          <view className="fila" style={{ paddingLeft: '14px', paddingRight: '14px' }}>
            {['Todos', 'Barra', 'Mancuerna', 'Máquina', 'Sin equipo'].map((c) => (
              <view key={c} className={equipo === c ? 'chip chipOn' : 'chip'} bindtap={() => setEquipo(c)}>
                <text className={equipo === c ? 'chipTxt chipTxtOn' : 'chipTxt'}>{c}</text>
              </view>
            ))}
          </view>
        </scroll-view>
        <scroll-view scroll-orientation="vertical" className="llenar">
          <view className="pad">
            {lista.length ? lista.map((e) => {
              const on = selEj.includes(e.id);
              return (
                <view key={e.id} className="ejFila" bindtap={() => setSelEj((s) => on ? s.filter((x) => x !== e.id) : [...s, e.id])}>
                  <view className="dibujo56"><Dibujo id={e.id} t={46} /></view>
                  <view className="col flex1">
                    <text className="ejNombre">{e.nombre}</text>
                    <text className="sub">{e.musculo} · {e.equipo} · {e.nivel}</text>
                  </view>
                  <view className={on ? 'agregar agregarOn' : 'agregar'}><Ic src={on ? ic.check_b : ic.plus_n} t={15} /></view>
                </view>
              );
            }) : <view className="vacio"><text className="vacioTxt">No hay ejercicios con ese filtro.</text></view>}
          </view>
        </scroll-view>
        <view className="abajo">
          <view className={selEj.length ? 'btn' : 'btn btnApagado'} bindtap={guardarRutina}>
            <text className="btnTxt">{selEj.length ? `Guardar rutina · ${selEj.length} ${selEj.length === 1 ? 'ejercicio' : 'ejercicios'}` : 'Escogé ejercicios'}</text>
          </view>
        </view>
      </view>
    );
  }

  // ═════ G4 / G5 · Entrenando y descanso ═════
  if (p === 'entreno' && vivo) {
    const x = vivo.ejercicios[vivo.idx]!;
    const e = ej(x.id);
    const rec = recordDe(est.entrenos, x.id).max;
    const sig = vivo.ejercicios[vivo.idx + 1];
    const pend = x.series.findIndex((s) => !s.hecho);
    const todoHecho = vivo.ejercicios.every((y) => y.series.every((s) => s.hecho));
    const nNormal = (i: number) => x.series.slice(0, i + 1).filter((s) => s.tipo === 'N').length;
    const etiqueta = todoHecho ? 'Terminar entreno'
      : pend < 0 ? (sig ? 'Siguiente ejercicio' : 'Terminar entreno')
      : x.series[pend]!.tipo === 'C' ? 'Listo · calentamiento' : `Listo · serie ${nNormal(pend)}`;
    const resta = descanso ? Math.max(0, (descanso.fin - ahora) / 1000) : 0;
    pantalla = (
      <view className="pagina">
        <view className="barra">
          <view className="circ" bindtap={() => { setDescanso(null); setVivo(null); aRaiz(); avisar('Entreno cancelado'); }}><Ic src={ic.x_n} t={17} /></view>
          <view className="col flex1" style={{ marginLeft: '10px' }}>
            <text className="h2" style={{ fontSize: '15px' }}>{vivo.rutina.nombre}</text>
            <view className="fila" style={{ marginTop: '3px' }}><Ic src={ic.clock_r} t={12} /><text className="tiempo">{reloj((ahora - vivo.inicio) / 1000)}</text></view>
          </view>
          <view className="terminar" bindtap={terminarEntreno}><text className="terminarTxt">Terminar</text></view>
        </view>
        <view className="barritas">
          {vivo.ejercicios.map((y, i) => {
            const pct = Math.round((y.series.filter((s) => s.hecho).length / Math.max(1, y.series.length)) * 100);
            return <view key={i} className="barrita" bindtap={() => setVivo({ ...vivo, idx: i })}><view className="barritaLlena" style={{ width: `${pct}%` }} /></view>;
          })}
        </view>
        <scroll-view scroll-orientation="vertical" className="llenar">
          <view className="grande">
            <view className="cuenta"><text className="cuentaTxt">{vivo.idx + 1} de {vivo.ejercicios.length}</text></view>
            <Dibujo id={x.id} t={190} cuadro={cuadro} />
          </view>
          <view className="pad">
            <view className="fila" style={{ marginTop: '14px' }}>
              <text className="ejGrande">{e.nombre}</text>
              {rec > 0 ? <view className="record"><Ic src={ic.trophy_r} t={12} /><text className="recordTxt">Récord {peso(rec, u)}</text></view> : null}
            </view>
            <text className="sub" style={{ marginTop: '5px' }}>{e.musculo} · {e.equipo} · descanso {reloj(aj.descanso)}</text>
            <view className="tablaCab">
              <text className="cCab" style={{ width: '40px', textAlign: 'center' }}>Serie</text>
              <text className="cCab flex1">Anterior</text>
              <text className="cCab cCabCaja">{u}</text>
              <text className="cCab cCabCaja">Reps</text>
              <view className="chkCab" />
            </view>
            {x.series.map((s, i) => {
              const ant = x.anterior.filter((a) => a.tipo === s.tipo)[s.tipo === 'C' ? 0 : nNormal(i) - 1];
              const actual = i === pend;
              return (
                <view key={`${vivo.idx}-${i}`} className={`sFila${s.hecho ? ' sHecha' : actual ? ' sActual' : ''}`}>
                  <text className={s.tipo === 'C' ? 'cN cC' : 'cN'}>{s.tipo === 'C' ? 'C' : nNormal(i)}</text>
                  <text className="cAnt">{ant ? `${u === 'lb' ? Math.round(ant.kg * 2.20462) : ant.kg} × ${ant.reps}` : '—'}</text>
                  <view className={`cCaja${s.hecho ? ' cCajaNada' : actual ? ' cCajaBlanca' : ''}`}>
                    <input className="cInput" type="number" {...({ value: s.kg } as any)} placeholder="0" bindinput={(ev: any) => cambiarSerie(vivo.idx, i, { kg: ev.detail.value })} />
                  </view>
                  <view className={`cCaja${s.hecho ? ' cCajaNada' : actual ? ' cCajaBlanca' : ''}`}>
                    <input className="cInput" type="number" {...({ value: s.reps } as any)} placeholder="0" bindinput={(ev: any) => cambiarSerie(vivo.idx, i, { reps: ev.detail.value })} />
                  </view>
                  <view className={s.hecho ? 'chk chkOn' : 'chk'} bindtap={() => cambiarSerie(vivo.idx, i, { hecho: !s.hecho })}>
                    {s.hecho ? <Ic src={ic.check_b} t={13} /> : null}
                  </view>
                </view>
              );
            })}
            <view className="agregarSerie" bindtap={agregarSerie}><Ic src={ic.plus_n} t={14} /><text className="t14" style={{ marginLeft: '6px', fontSize: '13.5px' }}>Agregar serie</text></view>
            {sig ? (
              <view className="sigue" bindtap={() => setVivo({ ...vivo, idx: vivo.idx + 1 })}>
                <view className="dibujo42"><Dibujo id={sig.id} t={36} /></view>
                <view className="col flex1"><text className="gris">Sigue</text><text className="t14" style={{ fontSize: '13.5px', marginTop: '3px' }}>{ej(sig.id).nombre}</text></view>
                <Ic src={ic.chev_g} t={16} />
              </view>
            ) : null}
            <view style={{ height: '20px' }} />
          </view>
        </scroll-view>
        <view className="abajo"><view className="btn" bindtap={marcarSerie}><text className="btnTxt">{etiqueta}</text></view></view>
        {descanso ? (
          <>
            <view className="velo" />
            <view className="hoja">
              <view className="agarre" />
              <text className="hojaTitulo">Descansá</text>
              <text className="sub" style={{ marginTop: '5px' }}>
                {pend >= 0 ? `Después: ${x.series[pend]!.tipo === 'C' ? 'calentamiento' : 'serie ' + nNormal(pend)} de ${e.nombre.toLowerCase()} · ${x.series[pend]!.kg || 0} ${u} × ${x.series[pend]!.reps}` : `Después: ${e.nombre}`}
              </text>
              <view className={resta <= 10 ? 'reloj relojRojo' : 'reloj'}>
                <text className="relojN">{reloj(resta)}</text>
                <text className="gris" style={{ fontSize: '13px', marginTop: '6px' }}>de {reloj(descanso.total)}</text>
              </view>
              <view className="progreso"><view className="progresoLleno" style={{ width: `${Math.round((1 - resta / descanso.total) * 100)}%` }} /></view>
              <view className="dosBotones">
                <view className="mitad" style={{ marginRight: '10px' }} bindtap={() => setDescanso((d) => d && { ...d, fin: Math.max(Date.now() + 1000, d.fin - 15000) })}><text className="btn2Txt">−15 s</text></view>
                <view className="mitad" bindtap={() => setDescanso((d) => d && { fin: d.fin + 15000, total: d.total + 15 })}><text className="btn2Txt">+15 s</text></view>
              </view>
              <view className="btn" style={{ marginTop: '18px' }} bindtap={() => setDescanso(null)}><text className="btnTxt">Saltar descanso</text></view>
            </view>
          </>
        ) : null}
      </view>
    );
  }

  // ═════ G6 · Entreno terminado ═════
  if (p === 'terminado' && res) {
    const m = res.nuevas.map((id) => med.lista.find((x) => x.id === id)!).filter(Boolean)[0];
    pantalla = (
      <view className="pagina">
        <Barra titulo="" atras={aRaiz} x />
        <scroll-view scroll-orientation="vertical" className="llenar">
          <view className="col" style={{ padding: '4px 14px 20px 14px' }}>
            <text className="ganaste">¡Qué nivel, Lesly!</text>
            <text className="sub" style={{ textAlign: 'center', fontSize: '14px', marginTop: '7px' }}>Terminaste {res.entreno.nombre}</text>
            <view className="sticker">
              <image src={lesly_gym} className="stickerFoto" mode="aspectFill" />
              <view className="stickerVelo" />
              <view className="stickerDatos">
                <view className="dato"><text className="datoN">{res.entreno.min} min</text><text className="datoT">Tiempo</text></view>
                <view className="dato"><text className="datoN">{u === 'lb' ? miles(volumenDe(res.entreno) * 2.20462) + ' lb' : miles(volumenDe(res.entreno)) + ' kg'}</text><text className="datoT">Volumen</text></view>
                <view className="dato"><text className="datoN">{res.records.length}</text><text className="datoT">{res.records.length === 1 ? 'Récord' : 'Récords'}</text></view>
              </view>
              <text className="marca">Faayu · Gym</text>
            </view>
            {m ? (
              <view className="medallaNueva">
                <image src={MEDALLA_IMG[m.color]} style={{ width: '44px', height: '44px', marginRight: '12px' }} />
                <view className="col"><text className="gris">Medalla nueva</text><text className="h2" style={{ fontSize: '15px', marginTop: '3px' }}>{m.nombre}</text></view>
              </view>
            ) : null}
            {res.records.length ? (
              <text className="sub" style={{ textAlign: 'center', marginTop: '14px' }}>Récord nuevo en {res.records.map((id) => ej(id).nombre.toLowerCase()).join(', ')}</text>
            ) : null}
          </view>
        </scroll-view>
        <view className="abajo">
          <view className="btn" bindtap={() => avisar('Se abre el editor de historias con esta tarjeta')}><Ic src={ic.share_b} t={17} /><text className="btnTxt">Compartir en historia</text></view>
          <view className="btn2" bindtap={aRaiz}><text className="btn2Txt">Listo</text></view>
        </view>
      </view>
    );
  }

  // ═════ G7 · Mi progreso ═════
  if (p === 'progreso') {
    const actual = ejProg && hechosIds.includes(ejProg) ? ejProg : hechosIds[0] ?? '';
    const semanas = actual ? fuerzaPorSemana(est.entrenos, actual) : [];
    const conDato = semanas.filter((s) => s.valor > 0);
    const ult = conDato[conDato.length - 1]?.valor ?? 0;
    const pri = conDato[0]?.valor ?? 0;
    const mx = Math.max(1, ...semanas.map((s) => s.valor));
    const records = hechosIds.map((id) => ({ id, ...recordDe(est.entrenos, id) })).sort((a, b) => b.fecha - a.fecha).slice(0, 4);
    const ganadas = med.lista.filter((x) => x.fecha).length;
    const fotos = [...est.fotos].sort((a, b) => a.fecha - b.fecha);
    pantalla = (
      <view className="pagina">
        <Barra titulo="Mi progreso" atras={atras} />
        <view className="pad">
          <view className="seg">
            {(['fuerza', 'fotos'] as const).map((t) => (
              <view key={t} className={tabProg === t ? 'segOp segOn' : 'segOp'} bindtap={() => setTabProg(t)}>
                <text className={tabProg === t ? 'segTxt segTxtOn' : 'segTxt'}>{t === 'fuerza' ? 'Fuerza' : 'Fotos'}</text>
              </view>
            ))}
          </view>
        </view>
        {tabProg === 'fuerza' ? (
          <scroll-view scroll-orientation="vertical" className="llenar">
            {hechosIds.length ? (
              <>
                <scroll-view scroll-orientation="horizontal" className="chips" style={{ marginTop: '10px' }}>
                  <view className="fila" style={{ paddingLeft: '14px', paddingRight: '14px' }}>
                    {hechosIds.map((id) => (
                      <view key={id} className={actual === id ? 'chip chipOn' : 'chip'} bindtap={() => setEjProg(id)}>
                        <text className={actual === id ? 'chipTxt chipTxtOn' : 'chipTxt'}>{ej(id).nombre}</text>
                      </view>
                    ))}
                  </view>
                </scroll-view>
                <view className="pad">
                  <view className="grafica">
                    <text className="gris">Fuerza máxima estimada</text>
                    <view className="fila" style={{ marginTop: '6px', alignItems: 'flex-end' }}>
                      <text className="grande28">{peso(ult, u)}</text>
                      {ult > pri && conDato.length > 1 ? <text className="subio" style={{ marginBottom: '5px' }}>+{peso(ult - pri, u)} en {conDato.length} semanas</text> : null}
                    </view>
                    <view className="barras">
                      {semanas.map((s, i) => (
                        <view key={i} className="barraCol">
                          {s.valor ? <text className="barraN">{u === 'lb' ? Math.round(s.valor * 2.20462) : s.valor}</text> : null}
                          <view className={i === semanas.length - 1 ? 'barraV barraVUlt' : 'barraV'} style={{ height: `${Math.max(4, Math.round((s.valor / mx) * 92))}px` }} />
                          <text className="barraMes">{i % 2 === 0 || i === semanas.length - 1 ? mesCorto(s.semana) : ' '}</text>
                        </view>
                      ))}
                    </view>
                  </view>
                  <view className="secc"><text className="h2">Récords</text></view>
                  {records.map((r) => (
                    <view key={r.id} className="ejFila">
                      <view className="dibujo56"><Dibujo id={r.id} t={46} /></view>
                      <view className="col flex1"><text className="ejNombre">{ej(r.id).nombre}</text><text className="sub">Récord · {cuando(r.fecha)}</text></view>
                      <text className="prN">{peso(r.max, u)}</text>
                    </view>
                  ))}
                  <view className="filaGris" bindtap={() => ir('medallas')}>
                    <image src={ganadas ? ic.medalla_roja : ic.medalla_gris} style={{ width: '34px', height: '34px', marginRight: '12px' }} />
                    <view className="col flex1"><text className="t14">Medallas</text><text className="sub">{ganadas} de {med.lista.length} ganadas</text></view>
                    <Ic src={ic.chev_g} t={16} />
                  </view>
                  <view style={{ height: '30px' }} />
                </view>
              </>
            ) : <view className="vacio"><Ic src={ic.chart_n} t={28} /><text className="vacioTxt">Cuando termines tu primer entreno, aquí vas a ver cuánto vas subiendo.</text></view>}
          </scroll-view>
        ) : (
          <scroll-view scroll-orientation="vertical" className="llenar">
            <view className="pad">
              {fotos.length >= 2 ? (
                <>
                  <view className="compara">
                    <view className="comparaFoto" style={{ marginRight: '8px' }}><image src={fotos[0]!.src} mode="aspectFill" style={{ width: '100%', height: '250px' }} /><view className="etiqueta"><text className="etiquetaTxt">{fechaCorta(fotos[0]!.fecha)}</text></view></view>
                    <view className="comparaFoto"><image src={fotos[fotos.length - 1]!.src} mode="aspectFill" style={{ width: '100%', height: '250px' }} /><view className="etiqueta etiquetaRoja"><text className="etiquetaTxt" style={{ color: '#FFFFFF' }}>{fechaCorta(fotos[fotos.length - 1]!.fecha)}</text></view></view>
                  </view>
                  <text className="sub" style={{ textAlign: 'center', marginTop: '10px' }}>Antes y después · {Math.max(1, Math.round((fotos[fotos.length - 1]!.fecha - fotos[0]!.fecha) / (7 * 86400000)))} semanas</text>
                </>
              ) : null}
              <view className="secc">
                <text className="h2">Todas tus fotos</text>
                <view className="fila"><Ic src={ic.lock_g} t={12} /><text className="gris" style={{ marginLeft: '4px' }}>{aj.fotos ? 'Las ven los demás' : 'Solo vos las ves'}</text></view>
              </view>
              <view className="fotos3">
                <view className="foto3" bindtap={() => puente('archivo', { para: 'gymFoto' })}>
                  <view className="col" style={{ alignItems: 'center' }}><Ic src={ic.cam_n} t={22} /><text className="t14" style={{ fontSize: '12px', marginTop: '6px' }}>Agregar</text></view>
                </view>
                {[...fotos].reverse().map((f, i) => (
                  <view key={i} className="foto3"><image src={f.src} mode="aspectFill" style={{ width: '100%', height: '150px' }} /><text className="foto3Txt">{fechaCorta(f.fecha)}</text></view>
                ))}
              </view>
            </view>
          </scroll-view>
        )}
      </view>
    );
  }

  // ═════ G8 · Medallas ═════
  if (p === 'medallas') {
    const ganadas = med.lista.filter((x) => x.fecha).sort((a, b) => b.fecha - a.fecha);
    const ult = ganadas[0];
    pantalla = (
      <view className="pagina">
        <Barra titulo="Medallas" atras={atras} />
        <scroll-view scroll-orientation="vertical" className="llenar">
          <view className="pad">
            {ult ? (
              <view className="medallaTop">
                <image src={MEDALLA_IMG[ult.color]} style={{ width: '80px', height: '80px', marginRight: '14px' }} />
                <view className="col flex1"><text className="gris">La última que ganaste · {cuando(ult.fecha)}</text><text className="h" style={{ fontSize: '18px', margin: '5px 0 4px 0' }}>{ult.nombre}</text><text className="sub">{ult.como}</text></view>
              </view>
            ) : null}
            <view className="secc"><text className="h2">{ganadas.length} de {med.lista.length}</text></view>
            <view className="medallas">
              {med.lista.map((m) => (
                <view key={m.id} className="medalla">
                  <image src={m.fecha ? MEDALLA_IMG[m.color] : ic.medalla_gris} style={{ width: '64px', height: '64px' }} />
                  <text className={m.fecha ? 'medallaNombre' : 'medallaNombre medallaApagada'}>{m.nombre}</text>
                  <text className="medallaSub">{m.fecha ? 'Ganada' : m.meta >= 1000 ? `Vas ${miles(m.actual / 1000)} de ${miles(m.meta / 1000)} t` : `Vas ${m.actual} de ${m.meta}`}</text>
                </view>
              ))}
            </view>
          </view>
        </scroll-view>
      </view>
    );
  }

  // ═════ G11 · Ajustes ═════
  if (p === 'ajustes') {
    const Op = ({ t, der, ult, tap }: { t: string; der: any; ult?: boolean; tap?: () => void }) => (
      <view className={ult ? 'op opUlt' : 'op'} bindtap={tap}><text className="opTxt">{t}</text>{der}</view>
    );
    const Radio = ({ on }: { on: boolean }) => <view className={on ? 'radio radioOn' : 'radio'}>{on ? <view className="radioPunto" /> : null}</view>;
    pantalla = (
      <view className="pagina">
        <Barra titulo="Ajustes del gym" atras={atras} />
        <scroll-view scroll-orientation="vertical" className="llenar">
          <view className="pad" style={{ paddingBottom: '30px' }}>
            <text className="etq" style={{ marginTop: '4px' }}>Quién ve tu pestaña Gym</text>
            <view className="grupo">
              <Op t="Todos" der={<Radio on={aj.quien === 'todos'} />} tap={() => ponerAj({ quien: 'todos' })} />
              <Op t="Solo mis seguidores" der={<Radio on={aj.quien === 'seguidores'} />} tap={() => ponerAj({ quien: 'seguidores' })} />
              <Op t="Solo yo" der={<Radio on={aj.quien === 'yo'} />} ult tap={() => ponerAj({ quien: 'yo' })} />
            </view>
            <text className="etq">Qué ven los demás</text>
            <view className="grupo">
              <Op t="Racha y entrenos" der={<Sw on={aj.racha} cambiar={() => ponerAj({ racha: !aj.racha })} />} />
              <Op t="Mis rutinas (las pueden copiar)" der={<Sw on={aj.rutinas} cambiar={() => ponerAj({ rutinas: !aj.rutinas })} />} />
              <Op t="Medallas" der={<Sw on={aj.medallas} cambiar={() => ponerAj({ medallas: !aj.medallas })} />} />
              <Op t="Fotos de progreso" ult der={<Sw on={aj.fotos} cambiar={() => ponerAj({ fotos: !aj.fotos })} />} />
            </view>
            <text className="etq">Entrenar</text>
            <view className="grupo">
              <Op t="Peso en" der={
                <view className="miniSeg">
                  {(['kg', 'lb'] as const).map((x) => (
                    <view key={x} className={aj.unidad === x ? 'miniOp segOn' : 'miniOp'} bindtap={() => ponerAj({ unidad: x })}>
                      <text className={aj.unidad === x ? 'segTxt segTxtOn' : 'segTxt'} style={{ fontSize: '12.5px' }}>{x}</text>
                    </view>
                  ))}
                </view>
              } />
              <Op t="Descanso entre series" der={
                <view className="fila">
                  <view className="paso" bindtap={() => ponerAj({ descanso: Math.max(30, aj.descanso - 15) })}><text className="pasoTxt">−</text></view>
                  <text className="pasoN">{reloj(aj.descanso)}</text>
                  <view className="paso" bindtap={() => ponerAj({ descanso: Math.min(300, aj.descanso + 15) })}><text className="pasoTxt">+</text></view>
                </view>
              } />
              <Op t="Sonido al terminar el descanso" ult der={<Sw on={aj.sonido} cambiar={() => ponerAj({ sonido: !aj.sonido })} />} />
            </view>
            <view className="grupo" style={{ marginTop: '14px' }}>
              <Op t="Créditos de los dibujos" ult der={<Ic src={ic.chev_g} t={16} />} tap={() => ir('creditos')} />
            </view>
          </view>
        </scroll-view>
      </view>
    );
  }

  // ═════ G12 · Créditos ═════
  if (p === 'creditos')
    pantalla = (
      <view className="pagina">
        <Barra titulo="Créditos" atras={atras} />
        <scroll-view scroll-orientation="vertical" className="llenar">
          <view className="pad">
            <view className="creditos"><Dibujo id="squat" t={110} /><Dibujo id="hip-thrust" t={110} /></view>
            <text className="h" style={{ margin: '18px 0 6px 0' }}>Dibujos de los ejercicios</text>
            <text className="parrafo">Los dibujos de los ejercicios son de <text className="rojoTxt">Workout Guide</text>, de Bryl Lim, basados en <text className="rojoTxt">Everkinetic</text>, y algunos de <text className="rojoTxt">Open Exercise Art</text>, de Alex Mollard.</text>
            <text className="parrafo">Se usan con la licencia <text className="rojoTxt">CC BY-SA 4.0</text> (creativecommons.org/licenses/by-sa/4.0). Les cambiamos el color y el recorte para que combinen con Faayu.</text>
            <text className="parrafo">Gracias a sus autores por compartirlos.</text>
          </view>
        </scroll-view>
      </view>
    );

  // ═════ V1 / V2 · Perfil de Lesly visto por otra persona ═════
  if (p === 'visita') {
    const visible = aj.quien !== 'yo';
    const fotos = [...est.fotos].sort((a, b) => b.fecha - a.fecha);
    const ganadas = med.lista.filter((m) => m.fecha);
    pantalla = (
      <view className="pagina fondoGris">
        <scroll-view scroll-orientation="vertical" className="llenar">
          <Cabeza visita atras={() => avisar('Regresa a donde estaba (lo conecta el programador)')} />
          <Pestanas visita />
          <view className="pad" style={{ paddingBottom: '110px' }}>
            {!visible ? (
              <view className="privado"><Ic src={ic.lock_g} t={30} /><text className="vacioTxt">Lesly tiene su gym en privado.</text></view>
            ) : (
              <>
                <view className="secc" style={{ marginTop: '14px' }}><text className="h">Gym de Lesly</text></view>
                {aj.racha || aj.medallas ? (
                  <view className="tres">
                    {aj.racha ? <view className="cajaDato"><view className="fila"><Ic src={ic.fire_r} t={14} /><text className="cajaN" style={{ marginLeft: '3px' }}>{racha}</text></view><text className="cajaT">semanas seguidas</text></view> : null}
                    {aj.racha ? <view className="cajaDato"><text className="cajaN">{est.entrenos.length}</text><text className="cajaT">entrenos</text></view> : null}
                    {aj.medallas ? <view className="cajaDato" style={{ marginRight: '0px' }}><text className="cajaN">{ganadas.length}</text><text className="cajaT">medallas</text></view> : null}
                  </view>
                ) : null}
                {aj.rutinas && est.rutinas.length ? (
                  <>
                    <view className="secc"><text className="h2">Sus rutinas</text></view>
                    <scroll-view scroll-orientation="horizontal" className="rutinas" style={{ height: '204px' }}>
                      <view className="fila" style={{ alignItems: 'flex-start' }}>
                        {est.rutinas.map((r) => {
                          const ya = copiadas.includes(r.id);
                          return (
                            <view key={r.id} className="tarjeta rutina">
                              <view className="rutinaDibujo"><Dibujo id={r.ejercicios[0]?.id ?? 'squat'} t={70} /></view>
                              <text className="rutinaNombre">{r.nombre}</text>
                              <text className="sub">{r.ejercicios.length} ejercicios · {duracionRutina(r)} min</text>
                              <view className={ya ? 'copiar copiado' : 'copiar'} bindtap={() => (ya ? avisar('Ya la tenés en tus rutinas') : setCopiar(r))}>
                                <Ic src={ya ? ic.check_b : ic.copy_b} t={12} /><text className="copiarTxt">{ya ? 'Copiada' : 'Copiar'}</text>
                              </view>
                            </view>
                          );
                        })}
                      </view>
                    </scroll-view>
                  </>
                ) : null}
                {aj.medallas && ganadas.length ? (
                  <>
                    <view className="secc"><text className="h2">Medallas</text></view>
                    <view className="medallasFila">
                      {ganadas.slice(-6).map((m) => <view key={m.id} className="medallaBola"><image src={MEDALLA_IMG[m.color]} style={{ width: '40px', height: '40px' }} /></view>)}
                    </view>
                  </>
                ) : null}
                {aj.fotos && fotos.length ? (
                  <>
                    <view className="secc"><text className="h2">Su progreso</text></view>
                    <view className="fotos3">
                      {fotos.map((f, i) => <view key={i} className="foto3"><image src={f.src} mode="aspectFill" style={{ width: '100%', height: '150px' }} /><text className="foto3Txt">{fechaCorta(f.fecha)}</text></view>)}
                    </view>
                  </>
                ) : null}
                {!aj.racha && !aj.medallas && !aj.rutinas && !aj.fotos ? <view className="privado"><text className="vacioTxt">Lesly no comparte nada de su gym por ahora.</text></view> : null}
              </>
            )}
          </view>
        </scroll-view>
        <Nav yo={kevin} />
        {copiar ? (
          <>
            <view className="velo" bindtap={() => setCopiar(null)} />
            <view className="hoja">
              <view className="agarre" />
              <view className="fila" style={{ marginBottom: '8px' }}>
                <view className="dibujo46"><Dibujo id={copiar.ejercicios[0]?.id ?? 'squat'} t={40} /></view>
                <view className="col flex1"><text className="hojaTitulo">{copiar.nombre}</text><text className="sub" style={{ marginTop: '2px' }}>De @leslyoliva · {copiar.ejercicios.length} ejercicios · {duracionRutina(copiar)} min</text></view>
              </view>
              {copiar.ejercicios.map((x) => (
                <view key={x.id} className="ejFila" style={{ padding: '6px 0' }}>
                  <view className="dibujo46"><Dibujo id={x.id} t={40} /></view>
                  <view className="col flex1"><text className="ejNombre" style={{ fontSize: '13.5px' }}>{ej(x.id).nombre}</text><text className="sub">{ej(x.id).musculo}</text></view>
                  <view className="seriesChip"><text className="seriesTxt">{x.series} × {x.reps}</text></view>
                </view>
              ))}
              <view className="btn" style={{ marginTop: '14px' }} bindtap={() => { setCopiadas((c) => [...c, copiar.id]); setCopiar(null); avisar('Rutina copiada a tus rutinas'); }}>
                <Ic src={ic.copy_b} t={17} /><text className="btnTxt">Copiar a mis rutinas</text>
              </view>
              <text className="nota">Se copian los ejercicios y las series, no los pesos de ella.</text>
            </view>
          </>
        ) : null}
      </view>
    );
  }

  if (!pantalla) pantalla = <view className="pagina" />;
  return (
    <view className="pagina">
      {pantalla}
      {aviso ? <view className="aviso"><text className="avisoTxt">{aviso}</text></view> : null}
    </view>
  );
}
