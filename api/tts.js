export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const key = process.env.VOICE_API_KEY;
  const url = process.env.VOICE_API_URL || `https://api.elevenlabs.io/v1/text-to-speech/${process.env.VOICE_ID || '21m00Tcm4TlvDq8ikWAM'}`;
  if (!key) return res.status(500).json({ error: 'VOICE_API_KEY not configured in Vercel' });

  try {
    const { text } = req.body || {};
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'xi-api-key': key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        input: text,
        text,
        model: 'tts-1',
        voice: process.env.VOICE_ID || 'alloy',
        model_id: 'eleven_monolingual_v1'
      })
    });
    if (!r.ok) return res.status(r.status).send(await r.text());
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', r.headers.get('content-type') || 'audio/mpeg');
    res.send(buf);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
