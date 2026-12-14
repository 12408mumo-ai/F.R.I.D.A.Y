export default async function handler(req, res) {
  const url = process.env.CLOUDFLARE_SYNC_URL;
  const token = process.env.CLOUDFLARE_SYNC_TOKEN;
  if (!url) return res.status(500).json({ error: 'CLOUDFLARE_SYNC_URL not configured in Vercel' });

  try {
    const headers = { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) };
    if (req.method === 'POST') headers['Content-Type'] = 'application/json';
    const r = await fetch(url, {
      method: req.method,
      headers,
      body: req.method === 'POST' ? JSON.stringify(req.body) : undefined
    });
    const text = await r.text();
    res.status(r.status).setHeader('Content-Type', 'application/json').send(text);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
