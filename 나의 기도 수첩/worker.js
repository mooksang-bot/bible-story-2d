const meditationPath = '/api/morning-meditation';
const meditationKey = 'morning-meditation.json';
const privateHeaders = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const assetTypes = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8',
  json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', webp: 'image/webp',
};

async function isMaster(request) {
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  if (!email) return false;
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email));
  const digest = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
  return digest === MASTER_EMAIL_HASH;
}

function json(value, status = 200) {
  return Response.json(value, { status, headers: privateHeaders });
}

async function morningMeditation(request, env, url) {
  if (request.method !== 'GET' && request.method !== 'PUT') return json({ error: '지원하지 않는 요청입니다.' }, 405);
  const canPublish = await isMaster(request);
  try {
    if (request.method === 'GET') {
      const object = await env.BUCKET.get(meditationKey);
      return json({ meditation: object ? await object.json() : null, canPublish });
    }
    if (!canPublish || request.headers.get('Origin') !== url.origin) {
      return json({ error: '마스터 계정만 말씀을 올릴 수 있습니다.' }, 403);
    }
    const input = await request.json().catch(() => null);
    const reference = typeof input?.reference === 'string' ? input.reference.trim() : '';
    const text = typeof input?.text === 'string' ? input.text.trim() : '';
    if (reference.length > 100 || !text || text.length > 5000) {
      return json({ error: '말씀을 1~5,000자로 입력해 주세요.' }, 400);
    }
    const meditation = { reference, text, publishedAt: new Date().toISOString() };
    await env.BUCKET.put(meditationKey, JSON.stringify(meditation));
    return json({ meditation, canPublish });
  } catch {
    return json({ error: '말씀 저장소에 연결할 수 없습니다.', canPublish }, 503);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!request.headers.get('oai-authenticated-user-id')) return json({ error: '로그인이 필요합니다.' }, 401);
    if (url.pathname === meditationPath) return morningMeditation(request, env, url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: privateHeaders });
    const path = url.pathname === '/' ? '/index.html' : url.pathname;
    if (!Object.hasOwn(ASSETS, path)) return new Response(null, { status: 404, headers: privateHeaders });
    const headers = { ...privateHeaders, 'Content-Type': assetTypes[path.split('.').at(-1)] };
    const body = request.method === 'HEAD' ? null : Uint8Array.from(atob(ASSETS[path]), character => character.charCodeAt(0));
    return new Response(body, { headers });
  },
};
