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
