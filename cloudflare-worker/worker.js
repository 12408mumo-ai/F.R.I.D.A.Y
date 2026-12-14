export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    const auth = request.headers.get('Authorization') || '';
    if (env.SYNC_TOKEN && auth !== `Bearer ${env.SYNC_TOKEN}`) {
      return new Response('Unauthorized', { status: 401, headers: cors });
    }

    if (request.method === 'GET') {
      const obj = await env.FRIDAY_R2.get('friday_state.json');
      const data = obj ? await obj.text() : '{}';
      return new Response(data, {
        headers: { ...cors, 'Content-Type': 'application/json' }
      });
    }

    if (request.method === 'POST') {
      const body = await request.text();
      await env.FRIDAY_R2.put('friday_state.json', body, {
        httpMetadata: { contentType: 'application/json' }
      });
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...cors, 'Content-Type': 'application/json' }
      });
    }

    return new Response('Method Not Allowed', { status: 405, headers: cors });
  }
};
