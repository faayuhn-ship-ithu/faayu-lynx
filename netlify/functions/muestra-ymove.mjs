// Página de muestra: videos de YMove para ejercicios en casa (prueba).
// La clave NO va en el código: se pone en Netlify como variable YMOVE_KEY.
const API = 'https://exercise-api.ymove.app/api/v2';
const EJERCICIOS = [
  ['push up', 'Lagartijas'], ['squat', 'Sentadilla'], ['lunge', 'Zancada'], ['glute bridge', 'Puente de glúteo'],
  ['plank', 'Plancha'], ['crunch', 'Abdominales'], ['jumping jack', 'Saltos de tijera'], ['burpee', 'Burpees'],
  ['mountain climber', 'Escaladores'], ['tricep dip', 'Fondos en silla'], ['superman', 'Superman'], ['calf raise', 'Pantorrillas'],
];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function buscar(key, q) {
  const url = `${API}/exercises?search=${encodeURIComponent(q)}&equipment=bodyweight&hasVideo=true&includeVideos=true&lang=es`;
  const r = await fetch(url, { headers: { 'X-API-Key': key } });
  if (!r.ok) throw new Error(`YMove respondió ${r.status}`);
  const j = await r.json();
  const lista = Array.isArray(j) ? j : j.data ?? j.exercises ?? j.results ?? [];
  return lista[0] ?? null;
}

export default async () => {
  const key = process.env.YMOVE_KEY;
  if (!key) return new Response('Falta la variable YMOVE_KEY en Netlify.', { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const res = await Promise.all(EJERCICIOS.map(async ([q, nombre]) => {
    try { return { nombre, ej: await buscar(key, q) }; } catch (e) { return { nombre, error: e.message }; }
  }));
  const tarjetas = res.map(({ nombre, ej, error }) => {
    if (error || !ej) return `<div class="t"><div class="v vacio">${esc(error || 'No encontré este')}</div><b>${esc(nombre)}</b></div>`;
    const video = ej.videoUrl
      ? `<video src="${esc(ej.videoUrl)}" poster="${esc(ej.thumbnailUrl)}" autoplay muted loop playsinline></video>`
      : `<img src="${esc(ej.thumbnailUrl)}" alt="">`;
    return `<div class="t"><div class="v">${video}</div><b>${esc(nombre)}</b><small>${esc(ej.title)}</small></div>`;
  }).join('');
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Faayu · muestra YMove</title><style>
body{margin:0;font-family:system-ui,sans-serif;background:#fff;color:#1D1D1F}
h1{font-size:20px;margin:18px 14px 4px}p{margin:0 14px 14px;color:#736E72;font-size:13px}
.g{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:0 14px 30px}
.t b{display:block;font-size:14px;margin-top:6px}.t small{color:#8E8E93;font-size:11.5px}
.v{aspect-ratio:3/4;border-radius:16px;overflow:hidden;background:#F4F4F6;display:flex;align-items:center;justify-content:center}
.v video,.v img{width:100%;height:100%;object-fit:cover}.vacio{font-size:12px;color:#8E8E93;padding:10px;text-align:center}
</style></head><body><h1>Muestra de YMove · ejercicios en casa</h1><p>Prueba gratis: los videos salen con marca de agua.</p><div class="g">${tarjetas}</div></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
};
