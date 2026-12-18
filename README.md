# Faayu · pruebas en Lynx

Visor web de las páginas Lynx de Faayu (Música, Procesos, School, Servicios) para probar en el teléfono.

## Asistente Faayu (nuevo)
- Prueba: abrí la página y escogé las opciones que empiezan con "Asistente".
- Código fuente de las pantallas en Lynx: `fuente/asistente/` (`npm i` y `npm run build`).
- Las respuestas son de ejemplo (`src/datos.ts`). El programador conecta: micrófono (módulo nativo), servidor de voz (Pipecat o LiveKit Agents + Whisper + Kokoro), memoria (Mem0) y el interruptor del servidor para encender o apagar el asistente.

## Gym Faayu (nuevo)
- Prueba: opciones que empiezan con "Gym" (`?gym`, `?gym&visita`, `?gym&nuevo`).
- Funciona: rutina de hoy, nueva rutina (músculos y ejercicios), entrenar con series, descanso con sonido, terminado, progreso (fuerza y fotos), medallas, ajustes de privacidad y copiar rutinas como visita. Se guarda en el teléfono (localStorage del visor).
- Código fuente en Lynx: `fuente/gym/` (`npm i` y `npm run build`). Hecho desde cero; no usa código de GymMane.
- Dibujos de los ejercicios: Workout Guide (Bryl Lim) y Everkinetic, licencia CC BY-SA 4.0; créditos dentro de la app (Ajustes → Créditos).
- El programador conecta: guardar en el servidor (hoy `FaayuPuente.navegar('guardar')`), subir fotos de progreso, abrir el editor de historias al compartir, notificación del descanso y el interruptor del servidor.

## Comando Catracho (nuevo)
- Prueba: `/comando/` en el teléfono, acostado. Pide cámara y movimiento del teléfono; sin cámara se juega en un cuarto de práctica. En compu: clic derecho y arrastrar para apuntar, espacio dispara, R recarga, G granada, Q cambia arma, E agarra la caja, Z mira, Esc pausa.
- Juego original de Faayu: armas (Catracha 9, Lempira R, Ceiba 12, Pico Bonito, granada), drones (Avispa, Centinela, jefe El Halcón) y la caja de tiros hechos desde cero. Sonidos sintetizados en el teléfono.
- Pantallas en Lynx: `fuente/comando/` (`npm i` y `npm run build`, copiar `dist/comando.web.bundle` y `dist/static/image` a `comando/`). Motor 3D (three.js, MIT) en `comando/js/`.
- Interruptor del servidor: `comando/config.json` (`juegoEncendido`, `modoAmigos`). El premio es puntos y XP; no toca las Monedas.
- El programador conecta: XP y récord al perfil (hoy se guarda en el teléfono), "Publicar en Faayu" al editor de publicaciones (hoy usa compartir del teléfono) y la cámara nativa en la app.

## Combate en Casa (nuevo, demo)
- Prueba: `/combate/` en el teléfono, acostado. Modos: Invasión (robots que se cubren detrás de barricadas y se asoman a disparar, drones de apoyo y jefe El Titán; motor en `combate/js/invasion.js`, basado en el de Comando; robot de prueba RobotExpressive de Quaternius, CC0, en `combate/modelos/`), Práctica con alguien (un teléfono, la cámara detecta a la persona y le pone el traje) y Crear partida / Unirme con código (2 a 8 teléfonos, por equipos o todos contra todos).
- Detección del cuerpo: MediaPipe Pose Landmarker (Apache 2.0). Traje dibujado encima, tapa la cara.
- Conexión entre teléfonos en la demo: servidor MQTT público de prueba (broker.emqx.io). En la app final va por LiveKit en el servidor OVH de Faayu; el "árbitro" (vida, bajas, tiempo) lo lleva quien crea la partida y en la final lo lleva el servidor.
- `?debug` muestra errores y, sin cámara, una foto y una pose de muestra para revisar el traje.
- Diseño de pantallas: https://claude.ai/artifact/TECWJ12oyNNHX1Qv7LNgZo
