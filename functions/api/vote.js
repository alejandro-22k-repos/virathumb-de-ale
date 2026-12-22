// Contador global de votos de ViraThumb (Cloudflare Pages Function + KV).
// No guarda datos personales: solo dos numeros en la clave "counts".
const KEY = 'counts';
const valid = (v) => v === 'like' || v === 'dislike';

async function readCounts(env) {
  try {
    const raw = await env.VOTES.get(KEY);
    const c = raw ? JSON.parse(raw) : {};
    return {
      like: Math.max(0, parseInt(c.like, 10) || 0),
      dislike: Math.max(0, parseInt(c.dislike, 10) || 0),
    };
  } catch (e) {
    return { like: 0, dislike: 0 };
  }
}

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

export async function onRequestGet({ env }) {
  if (!env.VOTES) return json({ error: 'VOTES no vinculado' }, 500);
  return json(await readCounts(env));
}

export async function onRequestPost({ request, env }) {
  if (!env.VOTES) return json({ error: 'VOTES no vinculado' }, 500);
  let body = {};
  try { body = await request.json(); } catch (e) {}
  const vote = valid(body.vote) ? body.vote : null;
  const previous = valid(body.previous) ? body.previous : null;
  const counts = await readCounts(env);
  if (vote !== previous) {
    if (previous) counts[previous] = Math.max(0, counts[previous] - 1);
    if (vote) counts[vote] += 1;
    await env.VOTES.put(KEY, JSON.stringify(counts));
  }
  return json(counts);
}
