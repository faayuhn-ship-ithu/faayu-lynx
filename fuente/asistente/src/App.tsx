import { useEffect, useInitData, useRef, useState } from '@lynx-js/react';
import './App.css';
import { ic } from './ic.js';
import orb from './assets/orb.png';
import glow from './assets/glow.png';
import { chats, fotos, recuerdos as recuerdosBase, responder, sugerencias, voces, type Msg } from './datos.js';

type Pantalla = 'bandeja' | 'asistente' | 'ajustes' | 'voz' | 'memoria' | 'responder' | 'visita';
type Modo = 'reposo' | 'escuchando' | 'pensando' | 'hablando';

// ───────── piezas chicas ─────────
function Icono({ src, t = 24 }: { src: string; t?: number }) {
  return <image src={src} style={{ width: `${t}px`, height: `${t}px` }} />;
}

function Barra({ titulo, atras, derecha }: { titulo: string; atras: () => void; derecha?: any }) {
  return (
    <view className="barra">
      <view className="btnRedondo" bindtap={atras}><Icono src={ic.chevron_left_n} t={24} /></view>
      <text className="barraTitulo">{titulo}</text>
      <view className="btnRedondo">{derecha}</view>
    </view>
  );
}

function Interruptor({ on, cambiar }: { on: boolean; cambiar: () => void }) {
  return (
    <view className={on ? 'sw swOn' : 'sw'} bindtap={cambiar}>
      <view className={on ? 'swBola swBolaOn' : 'swBola'} />
    </view>
  );
}

function Fila({ icono, titulo, sub, derecha, tap }: { icono: string; titulo: string; sub?: string; derecha?: any; tap?: () => void }) {
  return (
    <view className="fila" bindtap={tap}>
      <view className="filaIcono"><Icono src={icono} t={21} /></view>
      <view className="filaTextos">
        <text className="filaTitulo">{titulo}</text>
        {sub ? <text className="filaSub">{sub}</text> : null}
      </view>
      {derecha ?? <Icono src={ic.chevron_right_g} t={18} />}
    </view>
  );
}

// ───────── tarjetas de respuesta ─────────
function TarjetaRespuesta({ m }: { m: Msg }) {
  if (m.de !== 'asis' || !m.tarjeta) return null;
  const t = m.tarjeta;
  if (t.tipo === 'personas')
    return (
      <view className="tarjeta">
        {chats.slice(0, 3).map((c, i) => (
          <view key={c.nombre} className={i < 2 ? 'tPersona tLinea' : 'tPersona'}>
            <image src={c.foto} className="tFoto" />
            <view className="filaTextos">
              <text className="tNombre">{c.nombre}</text>
              <text className="tTexto">{c.texto}</text>
            </view>
            <view className="btnChico"><text className="btnChicoTxt">Abrir</text></view>
          </view>
        ))}
      </view>
    );
  if (t.tipo === 'ideas')
    return (
      <view className="tarjeta">
        {['Un día conmigo en Tegus, de la mañana a la noche', 'Probando baleadas en 3 lugares y les doy nota', 'Mi rutina del gym: antes y después'].map((x, i) => (
          <view key={x} className={i < 2 ? 'tIdea tLinea' : 'tIdea'}>
            <view className="tNumero"><text className="tNumeroTxt">{i + 1}</text></view>
            <text className="tIdeaTxt">{x}</text>
          </view>
        ))}
        <view className="btnRojo tBoton">
          <Icono src={ic.camera_b} t={18} />
          <text className="btnRojoTxt">Abrir la cámara</text>
        </view>
      </view>
    );
  if (t.tipo === 'regalos')
    return (
      <view className="tarjeta">
        <view className="tRegalos">
          <view className="tDato"><text className="tCifra">1,240</text><text className="tCifraSub">monedas</text></view>
          <view className="tDato"><text className="tCifra">38</text><text className="tCifraSub">regalos</text></view>
          <view className="tDato"><text className="tCifra">2 h 10</text><text className="tCifraSub">en vivo</text></view>
        </view>
        <view className="tPersona tArriba">
          <image src={fotos.dani} className="tFoto" />
          <view className="filaTextos">
            <text className="tNombre">Daniela Reyes</text>
            <text className="tTexto">Te mandó 420 monedas</text>
          </view>
          <view className="btnChico"><text className="btnChicoTxt">Agradecer</text></view>
        </view>
      </view>
    );
  return (
    <view className="tarjetaLive">
      <image src={fotos.daniLive} className="tLiveFoto" mode="aspectFill" />
      <view className="tLiveSombra" />
      <view className="tLiveChip"><text className="tLiveChipTxt">EN VIVO · 86</text></view>
      <view className="tLiveAbajo">
        <image src={fotos.dani} className="tLiveAvatar" />
        <text className="tLiveNombre">Daniela Reyes</text>
        <view className="btnChico btnBlanco"><text className="btnChicoTxt">Entrar</text></view>
      </view>
    </view>
  );
}

// ───────── App ─────────
export function App() {
  const init = useInitData() as { abrir?: string };
  const inicial = (init?.abrir ?? 'bandeja') as string;
  const [pantalla, setPantalla] = useState<Pantalla>(
    inicial === 'conversacion' ? 'asistente' : (inicial as Pantalla),
  );
  const [msgs, setMsgs] = useState<Msg[]>(
    inicial === 'conversacion' ? [{ de: 'yo', texto: sugerencias[0]! }, responder(sugerencias[0]!)] : [],
  );
  const [modo, setModo] = useState<Modo>(inicial === 'conversacion' ? 'hablando' : 'reposo');
  const [oido, setOido] = useState('');
  const [teclado, setTeclado] = useState(false);
  const [escrito, setEscrito] = useState('');
  const [llaveInput, setLlaveInput] = useState(0);
  const [voz, setVoz] = useState('valeria');
  const [sonando, setSonando] = useState('');
  const [velocidad, setVelocidad] = useState('Normal');
  const [enVozAlta, setEnVozAlta] = useState(true);
  const [oyeFaayu, setOyeFaayu] = useState(false);
  const [recordar, setRecordar] = useState(true);
  const [recuerdos, setRecuerdos] = useState(recuerdosBase);
  const [porMi, setPorMi] = useState(true);
  const [quien, setQuien] = useState('Todos');
  const [borrarSeguro, setBorrarSeguro] = useState(false);
  const timers = useRef<any[]>([]);

  const limpiar = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const luego = (f: () => void, ms: number) => { timers.current.push(setTimeout(f, ms)); };
  useEffect(() => limpiar, []);

  // Siempre mostrar lo último que se dijo
  const bajar = (id: string) => {
    setTimeout(() => {
      lynx.createSelectorQuery().select(`#${id}`).invoke({ method: 'scrollTo', params: { offset: 100000, smooth: true } }).exec();
    }, 60);
  };
  useEffect(() => { if (pantalla === 'asistente' && msgs.length) bajar('conversa'); }, [msgs.length, modo, pantalla]);

  // Simula: oír → pensar → responder hablando
  const preguntar = (q: string, hablado: boolean) => {
    'background only';
    limpiar();
    if (hablado) {
      setModo('escuchando');
      setOido('');
      const palabras = q.split(' ');
      palabras.forEach((_, i) => luego(() => setOido(palabras.slice(0, i + 1).join(' ')), 350 + i * 260));
      const fin = 350 + palabras.length * 260 + 500;
      luego(() => { setMsgs((m) => [...m, { de: 'yo', texto: q }]); setModo('pensando'); }, fin);
      luego(() => { setMsgs((m) => [...m, responder(q)]); setModo(enVozAlta ? 'hablando' : 'reposo'); }, fin + 900);
      if (enVozAlta) luego(() => setModo('reposo'), fin + 5200);
    } else {
      setMsgs((m) => [...m, { de: 'yo', texto: q }]);
      setModo('pensando');
      luego(() => { setMsgs((m) => [...m, responder(q)]); setModo('reposo'); }, 900);
    }
  };

  const microfono = () => {
    'background only';
    if (modo === 'escuchando' || modo === 'hablando') { limpiar(); setModo('reposo'); return; }
    const sig = sugerencias[msgs.length / 2 % sugerencias.length] ?? sugerencias[0]!;
    preguntar(sig, true);
  };

  const enviar = () => {
    'background only';
    const t = escrito.trim();
    if (!t) return;
    setEscrito('');
    setLlaveInput((k) => k + 1);
    preguntar(t, false);
  };

  // ═════════ E1 · Bandeja de Mensajes con el asistente fijado ═════════
  if (pantalla === 'bandeja')
    return (
      <view className="pagina">
        <view className="bandejaArriba">
          <text className="tituloGrande">Mensajes</text>
          <view className="buscador">
            <Icono src={ic.search_g} t={19} />
            <text className="buscadorTxt">Buscar</text>
          </view>
        </view>
        <scroll-view scroll-orientation="vertical" className="llenar">
          <view className="chatFila asisFila" bindtap={() => setPantalla('asistente')}>
            <view className="orbChicoCaja">
              <image src={orb} className="orbChico" />
              <view className="orbChicoIcono"><Icono src={ic.sparkles_b} t={20} /></view>
            </view>
            <view className="filaTextos">
              <view className="filaHoriz">
                <text className="chatNombre">Asistente Faayu</text>
                <view className="chipIA"><text className="chipIATxt">IA</text></view>
              </view>
              <text className="chatTexto">Preguntame lo que querás, con la voz o escribiendo</text>
            </view>
            <view className="micFila" catchtap={() => { setPantalla('asistente'); preguntar(sugerencias[0]!, true); }}><Icono src={ic.mic_r} t={22} /></view>
          </view>
          {chats.map((c) => (
            <view key={c.nombre} className="chatFila">
              <image src={c.foto} className="chatFoto" />
              <view className="filaTextos">
                <text className="chatNombre">{c.nombre}</text>
                <text className={c.nuevos ? 'chatTexto chatTextoNuevo' : 'chatTexto'}>{c.texto}</text>
              </view>
              <view className="chatDerecha">
                <text className={c.nuevos ? 'chatHora chatHoraNueva' : 'chatHora'}>{c.hora}</text>
                {c.nuevos ? <view className="contador"><text className="contadorTxt">{c.nuevos}</text></view> : <view style={{ height: '20px' }} />}
              </view>
            </view>
          ))}
          <view style={{ height: '110px' }} />
        </scroll-view>
        <view className="navSombra" />
        <view className="nav">
          <view className="navBtn"><Icono src={ic.house_n} t={25} /></view>
          <view className="navBtn"><Icono src={ic.shopping_bag_n} t={25} /></view>
          <view className="navBtn"><view className="navMas"><Icono src={ic.plus_b} t={24} /></view></view>
          <view className="navBtn">
            <Icono src={ic.message_circle_more_n} t={25} />
            <view className="navPunto" />
            <view className="navNum"><text className="navNumTxt">4</text></view>
          </view>
          <view className="navBtn"><image src={fotos.lesly} className="navPerfil" /></view>
        </view>
      </view>
    );

  // ═════════ A5 · Ajustes del asistente ═════════
  if (pantalla === 'ajustes')
    return (
      <view className="pagina gris">
        <Barra titulo="Ajustes del asistente" atras={() => setPantalla('asistente')} />
        <scroll-view scroll-orientation="vertical" className="llenar">
          <text className="seccion">Cómo te habla</text>
          <view className="grupo">
            <Fila icono={ic.volume_2_n} titulo="Voz" sub={voces.find((v) => v.id === voz)?.nombre} tap={() => setPantalla('voz')} />
            <view className="separa" />
            <Fila icono={ic.audio_lines_n} titulo="Contestar en voz alta" sub="Si lo apagás, solo te contesta escrito" derecha={<Interruptor on={enVozAlta} cambiar={() => setEnVozAlta(!enVozAlta)} />} />
            <view className="separa" />
            <Fila icono={ic.languages_n} titulo="Idioma" sub="Español (Honduras)" />
          </view>
          <text className="seccion">Cómo lo abrís</text>
          <view className="grupo">
            <Fila icono={ic.mic_n} titulo='Decir "Oye, Faayu"' sub="Lo abrís con la voz mientras la app está abierta" derecha={<Interruptor on={oyeFaayu} cambiar={() => setOyeFaayu(!oyeFaayu)} />} />
          </view>
          <text className="seccion">Lo que sabe de vos</text>
          <view className="grupo">
            <Fila icono={ic.brain_n} titulo="Lo que recuerda" sub={recordar ? `${recuerdos.length} cosas guardadas` : 'Apagado'} tap={() => setPantalla('memoria')} />
            <view className="separa" />
            <Fila icono={ic.message_circle_reply_n} titulo="Responder por mí" sub={porMi ? 'Encendido · contesta en tus mensajes' : 'Apagado'} tap={() => setPantalla('responder')} />
            <view className="separa" />
            <Fila icono={ic.history_n} titulo={borrarSeguro ? 'Tocá otra vez para borrar' : msgs.length ? 'Borrar conversaciones' : 'No hay conversaciones'} sub={borrarSeguro ? 'No se puede deshacer' : 'Borra todo lo que hablaste con el asistente'} derecha={<Icono src={ic.trash_2_r} t={20} />} tap={() => { if (!msgs.length) return; if (borrarSeguro) { setMsgs([]); setModo('reposo'); setBorrarSeguro(false); } else { setBorrarSeguro(true); luego(() => setBorrarSeguro(false), 4000); } }} />
          </view>
          <view className="aviso">
            <Icono src={ic.shield_check_r} t={20} />
            <text className="avisoTxt">El asistente solo ve lo tuyo dentro de Faayu. Nunca manda mensajes ni compra nada sin que vos le digás que sí.</text>
          </view>
          <view style={{ height: '40px' }} />
        </scroll-view>
      </view>
    );

  // ═════════ A6 · Escoger la voz ═════════
  if (pantalla === 'voz')
    return (
      <view className="pagina gris">
        <Barra titulo="Voz del asistente" atras={() => setPantalla('ajustes')} />
        <scroll-view scroll-orientation="vertical" className="llenar">
          <text className="seccion">Escogé cómo querés que te hable</text>
          <view className="grupo">
            {voces.map((v, i) => (
              <view key={v.id}>
                <view className="fila" bindtap={() => setVoz(v.id)}>
                  <view className={sonando === v.id ? 'play playOn' : 'play'} bindtap={() => { setSonando(sonando === v.id ? '' : v.id); luego(() => setSonando(''), 2600); }}>
                    <Icono src={sonando === v.id ? ic.pause_b : ic.play_n} t={16} />
                  </view>
                  <view className="filaTextos">
                    <text className="filaTitulo">{v.nombre}</text>
                    <text className="filaSub">{sonando === v.id ? '"¡Qué onda, Lesly! ¿En qué te ayudo?"' : v.como}</text>
                  </view>
                  <view className={voz === v.id ? 'radio radioOn' : 'radio'}>{voz === v.id ? <Icono src={ic.check_b} t={14} /> : null}</view>
                </view>
                {i < voces.length - 1 ? <view className="separa" /> : null}
              </view>
            ))}
          </view>
          <text className="seccion">Qué tan rápido habla</text>
          <view className="segmento">
            {['Lenta', 'Normal', 'Rápida'].map((x) => (
              <view key={x} className={velocidad === x ? 'segBtn segOn' : 'segBtn'} bindtap={() => setVelocidad(x)}>
                <text className={velocidad === x ? 'segTxt segTxtOn' : 'segTxt'}>{x}</text>
              </view>
            ))}
          </view>
          <text className="nota">Tocá ▶ para oír cómo suena cada voz antes de escogerla.</text>
        </scroll-view>
      </view>
    );

  // ═════════ A7 · Lo que recuerda ═════════
  if (pantalla === 'memoria')
    return (
      <view className="pagina gris">
        <Barra titulo="Lo que recuerda" atras={() => setPantalla('ajustes')} />
        <scroll-view scroll-orientation="vertical" className="llenar">
          <view className="grupo grupoArriba">
            <Fila icono={ic.brain_n} titulo="Que recuerde cosas de mí" sub="Así te ayuda mejor cada vez" derecha={<Interruptor on={recordar} cambiar={() => setRecordar(!recordar)} />} />
          </view>
          {recordar ? (
            <view>
              <text className="seccion">Lo que tiene guardado</text>
              {recuerdos.length ? (
                <view className="grupo">
                  {recuerdos.map((r, i) => (
                    <view key={r}>
                      <view className="fila">
                        <text className="recuerdoTxt">{r}</text>
                        <view className="xBtn" bindtap={() => setRecuerdos(recuerdos.filter((x) => x !== r))}><Icono src={ic.x_g} t={17} /></view>
                      </view>
                      {i < recuerdos.length - 1 ? <view className="separa separaSinIcono" /> : null}
                    </view>
                  ))}
                </view>
              ) : (
                <view className="vacio"><text className="vacioTxt">Todavía no recuerda nada. Cuando le contés algo de vos, aparece aquí.</text></view>
              )}
              {recuerdos.length ? (
                <view className="btnGris" bindtap={() => setRecuerdos([])}><text className="btnGrisTxt">Borrar todo lo que recuerda</text></view>
              ) : null}
            </view>
          ) : (
            <view className="vacio"><text className="vacioTxt">Está apagado. El asistente no guarda nada de lo que hablan.</text></view>
          )}
        </scroll-view>
      </view>
    );

  // ═════════ A8 · Responder por mí (lo configura la dueña) ═════════
  if (pantalla === 'responder')
    return (
      <view className="pagina gris">
        <Barra titulo="Responder por mí" atras={() => setPantalla('ajustes')} />
        <scroll-view scroll-orientation="vertical" className="llenar">
          <view className="grupo grupoArriba">
            <Fila icono={ic.message_circle_reply_n} titulo="Contestar mis mensajes" sub="Cuando no estás, contesta lo que vos le enseñés" derecha={<Interruptor on={porMi} cambiar={() => setPorMi(!porMi)} />} />
          </view>
          {porMi ? (
            <view>
              <view className="resumenHoy">
                <text className="tCifra">12</text>
                <text className="resumenTxt">mensajes contestó hoy por vos</text>
              </view>
              <text className="seccion">Lo que puede contestar</text>
              <view className="grupo">
                {[
                  ['Mis lives', 'Lunes a viernes, 7:00 p. m.'],
                  ['Sesión de fotos', 'L 450, en Tegucigalpa'],
                  ['Colaboraciones', 'Que me escriban aquí y yo les contesto'],
                ].map(([a, b], i) => (
                  <view key={a}>
                    <Fila icono={ic.pencil_g} titulo={a!} sub={b} />
                    {i < 2 ? <view className="separa" /> : null}
                  </view>
                ))}
                <view className="separa" />
                <view className="fila"><view className="filaIcono filaIconoRojo"><Icono src={ic.plus_b} t={16} /></view><text className="filaTitulo rojo">Agregar otra respuesta</text></view>
              </view>
              <text className="seccion">A quién le contesta</text>
              <view className="segmento">
                {['Todos', 'Los que sigo'].map((x) => (
                  <view key={x} className={quien === x ? 'segBtn segOn' : 'segBtn'} bindtap={() => setQuien(x)}>
                    <text className={quien === x ? 'segTxt segTxtOn' : 'segTxt'}>{x}</text>
                  </view>
                ))}
              </view>
              <view className="aviso">
                <Icono src={ic.lock_g} t={19} />
                <text className="avisoTxt">Nunca habla de dinero tuyo, citas ni cosas personales. Si no sabe algo, dice que vos contestás después.</text>
              </view>
              <view className="btnGris" bindtap={() => setPantalla('visita')}><text className="btnGrisTxt">Ver cómo lo ven los demás</text></view>
            </view>
          ) : null}
          <view style={{ height: '40px' }} />
        </scroll-view>
      </view>
    );

  // ═════════ V1 · Vista del visitante (Daniela escribiéndole a Lesly) ═════════
  if (pantalla === 'visita') return <Visita volver={() => setPantalla('responder')} />;

  // ═════════ A1–A4 · El asistente ═════════
  const vacio = msgs.length === 0;
  const grande = modo === 'escuchando';
  return (
    <view className="pagina">
      <Barra
        titulo="Asistente Faayu"
        atras={() => { limpiar(); setModo('reposo'); setPantalla('bandeja'); }}
        derecha={<view bindtap={() => setPantalla('ajustes')}><Icono src={ic.settings_n} t={23} /></view>}
      />

      {grande ? (
        // A2 · Escuchando
        <view className="escuchando">
          <view className="orbGrandeCaja">
            <image src={glow} className="glow glowLatido" />
            <image src={orb} className="orbGrande orbLatido" />
          </view>
          <text className="oyendoEtiqueta">Te estoy escuchando…</text>
          <text className="oyendoTxt">{oido || ' '}</text>
        </view>
      ) : vacio ? (
        // A1 · Reposo
        <view className="reposo">
          <view className="orbMedioCaja">
            <image src={glow} className="glowMedio" />
            <image src={orb} className="orbMedio orbRespira" />
          </view>
          <text className="saludo">¡Qué onda, Lesly!</text>
          <text className="saludoSub">¿En qué te ayudo hoy?</text>
          <view className="sugerencias">
            {sugerencias.map((s) => (
              <view key={s} className="sugerencia" bindtap={() => preguntar(s, true)}>
                <text className="sugerenciaTxt">{s}</text>
              </view>
            ))}
          </view>
        </view>
      ) : (
        // A3 · Conversación
        <scroll-view id="conversa" scroll-orientation="vertical" className="llenar conversa">
          {msgs.map((m, i) =>
            m.de === 'yo' ? (
              <view key={i} id={`m${i}`} className="burbujaYoCaja"><view className="burbujaYo"><text className="burbujaYoTxt">{m.texto}</text></view></view>
            ) : (
              <view key={i} id={`m${i}`} className="asisMsg">
                <view className="asisCabeza">
                  <image src={orb} className="asisMini" />
                  <text className="asisNombre">Asistente</text>
                  {modo === 'hablando' && i === msgs.length - 1 ? (
                    <view className="ondas">
                      {[0, 1, 2, 3].map((k) => <view key={k} className={`onda onda${k}`} />)}
                    </view>
                  ) : null}
                </view>
                <text className="asisTxt">{m.texto}</text>
                <TarjetaRespuesta m={m} />
              </view>
            ),
          )}
          {modo === 'pensando' ? (
            <view className="asisMsg">
              <view className="asisCabeza"><image src={orb} className="asisMini orbLatido" /><text className="asisNombre">Pensando…</text></view>
            </view>
          ) : null}
          <view style={{ height: '24px' }} />
        </scroll-view>
      )}

      {!grande && !vacio ? <view className="desvanece" /> : null}
      {/* Barra de abajo */}
      {teclado && !grande ? (
        <view className="abajo">
          <view className="btnCirculo" bindtap={() => setTeclado(false)}><Icono src={ic.mic_r} t={22} /></view>
          <view className="cajaEscribir">
            <input
              key={llaveInput}
              className="input"
              placeholder="Escribile al asistente"
              bindinput={(e: any) => setEscrito(e.detail.value)}
              bindconfirm={enviar}
            />
          </view>
          <view className={escrito.trim() ? 'btnEnviar' : 'btnEnviar btnEnviarOff'} bindtap={enviar}><Icono src={ic.arrow_up_b} t={20} /></view>
        </view>
      ) : (
        <view className="abajoMic">
          {grande ? <view className="hueco" /> : <view className="btnCirculo" bindtap={() => setTeclado(true)}><Icono src={ic.keyboard_n} t={22} /></view>}
          <view className={grande || modo === 'hablando' ? 'micGrande micParar' : 'micGrande'} bindtap={microfono}>
            {grande || modo === 'hablando' ? <Icono src={ic.square_b} t={22} /> : <Icono src={ic.mic_b} t={30} />}
          </view>
          {grande ? <view className="btnCirculo" bindtap={() => { limpiar(); setModo('reposo'); }}><Icono src={ic.x_n} t={22} /></view> : <view className="hueco" />}
        </view>
      )}
      {!teclado ? (
        <text className="pista">{grande ? 'Tocá el cuadrito cuando terminés' : modo === 'hablando' ? 'Tocá para que deje de hablar' : 'Tocá para hablar'}</text>
      ) : null}
    </view>
  );
}

// ═════════ Vista del visitante ═════════
function Visita({ volver }: { volver: () => void }) {
  type V = { de: 'yo' | 'asis' | 'aviso'; texto: string };
  const [msgs, setMsgs] = useState<V[]>([
    { de: 'yo', texto: 'Lesly!! ¿a qué hora es tu live hoy? 😍' },
    { de: 'asis', texto: '¡Hola, Daniela! Soy el asistente de Lesly. Hoy entra en vivo a las 7:00 p. m. Ella va a leer tu mensaje más tarde.' },
  ]);
  const [opciones, setOpciones] = useState(['¿Cuánto cobra por fotos?', 'Hablar con Lesly']);
  const tocar = (o: string) => {
    'background only';
    setOpciones(opciones.filter((x) => x !== o));
    setMsgs((m) => [...m, { de: 'yo', texto: o }]);
    setTimeout(() => {
      if (o.startsWith('Hablar'))
        { setMsgs((m) => [...m, { de: 'aviso', texto: 'Listo. El asistente ya no te contesta en este chat. Lesly te responde cuando lo vea.' }]); setOpciones([]); }
      else setMsgs((m) => [...m, { de: 'asis', texto: 'La sesión de fotos sale en L 450, aquí en Tegucigalpa. Si querés apartar fecha, Lesly te confirma por aquí.' }]);
    }, 800);
  };
  const conAsis = !msgs.some((m) => m.de === 'aviso');
  useEffect(() => {
    setTimeout(() => lynx.createSelectorQuery().select('#conversaVisita').invoke({ method: 'scrollTo', params: { offset: 100000, smooth: true } }).exec(), 60);
  }, [msgs.length]);
  return (
    <view className="pagina">
      <view className="chatArriba">
        <view className="btnRedondo" bindtap={volver}><Icono src={ic.chevron_left_n} t={24} /></view>
        <image src={fotos.lesly} className="chatArribaFoto" />
        <view className="filaTextos">
          <view className="filaHoriz"><text className="chatNombre">Lesly Oliva</text><view className="verificado"><Icono src={ic.check_b} t={7} /></view></view>
          <text className="chatEstado">{conAsis ? 'Su asistente te contesta' : 'Activa hace 1 h'}</text>
        </view>
        <view className="btnRedondo"><Icono src={ic.ellipsis_vertical_n} t={22} /></view>
      </view>
      <scroll-view id="conversaVisita" scroll-orientation="vertical" className="llenar conversa">
        <view className="avisoChat">
          <image src={orb} className="asisMini" />
          <text className="avisoChatTxt">Lesly tiene su asistente encendido. Contesta lo básico mientras ella no está.</text>
        </view>
        {msgs.map((m, i) =>
          m.de === 'yo' ? (
            <view key={i} id={`v${i}`} className="burbujaYoCaja"><view className="burbujaYo"><text className="burbujaYoTxt">{m.texto}</text></view></view>
          ) : m.de === 'aviso' ? (
            <view key={i} id={`v${i}`} className="avisoGris"><text className="avisoGrisTxt">{m.texto}</text></view>
          ) : (
            <view key={i} id={`v${i}`} className="recibidoCaja">
              <text className="etiquetaAsis">Asistente de Lesly</text>
              <view className="burbujaOtro"><text className="burbujaOtroTxt">{m.texto}</text></view>
            </view>
          ),
        )}
        <view style={{ height: '16px' }} />
      </scroll-view>
      {opciones.length ? (
        <view className="opciones">
          {opciones.map((o) => (
            <view key={o} className="opcion" bindtap={() => tocar(o)}><text className="opcionTxt">{o}</text></view>
          ))}
        </view>
      ) : null}
      <view className="abajo">
        <view className="btnCirculo"><Icono src={ic.plus_n} t={22} /></view>
        <view className="cajaEscribir"><text className="placeholder">Mensaje</text></view>
      </view>
    </view>
  );
}
