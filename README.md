# Faayu · pruebas en Lynx

Visor web de las páginas Lynx de Faayu (Música, Procesos, School, Servicios) para probar en el teléfono.

## Asistente Faayu (nuevo)
- Prueba: abrí la página y escogé las opciones que empiezan con "Asistente".
- Código fuente de las pantallas en Lynx: `fuente/asistente/` (`npm i` y `npm run build`).
- Las respuestas son de ejemplo (`src/datos.ts`). El programador conecta: micrófono (módulo nativo), servidor de voz (Pipecat o LiveKit Agents + Whisper + Kokoro), memoria (Mem0) y el interruptor del servidor para encender o apagar el asistente.
