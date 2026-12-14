import crypto from 'crypto';

function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}
function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function signR2({ method, host, path, body = '', accessKey, secretKey }) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256(body);
  const canonicalHeaders = `host:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
  const canonicalRequest = `${method}\n${path}\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
  const scope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${sha256(canonicalRequest)}`;
  const kDate = hmac('AWS4' + secretKey, dateStamp);
  const kRegion = hmac(kDate, 'auto');
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  return {
    'x-amz-date': amzDate,
    'x-amz-content-sha256': payloadHash,
    'Authorization': `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
  };
}

export default async function handler(req, res) {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKey = process.env.R2_ACCESS_KEY_ID;
  const secretKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET || 'friday';

  if (!accountId || !accessKey || !secretKey) {
    return res.status(500).json({ error: 'R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, or R2_SECRET_ACCESS_KEY not set in Vercel' });
  }

  const host = `${accountId}.r2.cloudflarestorage.com`;
  const path = `/${bucket}/friday_state.json`;
  const url = `https://${host}${path}`;
  const body = req.method === 'POST' ? JSON.stringify(req.body) : '';
  const headers = signR2({ method: req.method, host, path, body, accessKey, secretKey });
  if (req.method === 'POST') headers['Content-Type'] = 'application/json';

  try {
    const r = await fetch(url, { method: req.method, headers, body: req.method === 'POST' ? body : undefined });
    if (req.method === 'GET' && r.status === 404) return res.status(200).json({});
    const text = await r.text();
    res.status(r.status).setHeader('Content-Type', 'application/json').send(text || '{}');
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
