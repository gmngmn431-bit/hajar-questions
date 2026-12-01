const Q = require('./questions.json');
const LINE = '━━━━━━━━━━━━━━';
const MAX = 3900;
const hits = new Map();
const json = (s, o) => ({ statusCode: s, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
const pad = n => String(n).padStart(2, '0');

const single = (n, a) => `💌 إجابة جديدة من هاجر\n\n🔢 رقم السؤال: ${pad(n)}\n\n❓ السؤال:\n${Q[n - 1]}\n\n💬 الجواب:\n${a}\n\n${LINE}`;
const block = (n, a) => `🔢 السؤال ${pad(n)}\n❓ ${Q[n - 1]}\n\n💬 ${a}\n\n${LINE}`;

function split(t) {
  const out = [];
  while (t.length > MAX) {
    let i = t.lastIndexOf('\n', MAX);
    if (i < MAX / 2) i = MAX;
    out.push(t.slice(0, i));
    t = t.slice(i);
  }
  out.push(t);
  return out;
}

function packAll(items) {
  const chunks = [];
  let cur = `❤️ إجابات هاجر كاملة\n${LINE}\n\n`;
  for (const { n, answer } of items)
    for (const part of split(block(n, answer))) {
      if (cur.length + part.length + 2 > MAX) { chunks.push(cur); cur = ''; }
      cur += part + '\n\n';
    }
  chunks.push(cur);
  return chunks;
}

const validAnswer = a => typeof a === 'string' && a.trim() && a.length <= 5000;
const validN = n => Number.isInteger(n) && n >= 1 && n <= Q.length;

exports.handler = async (e) => {
  if (e.httpMethod !== 'POST') return json(405, { ok: false, error: 'method' });
  const h = e.headers || {};
  try {
    if (h.origin && new URL(h.origin).host !== h.host) return json(403, { ok: false, error: 'origin' });
  } catch { return json(403, { ok: false, error: 'origin' }); }

  const ip = h['x-nf-client-connection-ip'] || h['x-forwarded-for'] || 'x';
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= 30) return json(429, { ok: false, error: 'rate' });
  hits.set(ip, [...recent, now]);

  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return json(500, { ok: false, error: 'not-configured' });
  if ((e.body || '').length > 400000) return json(413, { ok: false, error: 'size' });

  let b;
  try { b = JSON.parse(e.body); } catch { return json(400, { ok: false, error: 'json' }); }

  let chunks, skip = 0;
  if (b.type === 'single') {
    if (!validN(b.n) || !validAnswer(b.answer)) return json(400, { ok: false, error: 'invalid' });
    chunks = split(single(b.n, b.answer.trim()));
  } else if (b.type === 'all') {
    const items = b.items;
    if (!Array.isArray(items) || !items.length || items.length > Q.length) return json(400, { ok: false, error: 'invalid' });
    const seen = new Set();
    for (const it of items) {
      if (!it || !validN(it.n) || seen.has(it.n) || !validAnswer(it.answer)) return json(400, { ok: false, error: 'invalid' });
      seen.add(it.n);
    }
    items.sort((x, y) => x.n - y.n);
    chunks = packAll(items.map(it => ({ n: it.n, answer: it.answer.trim() })));
    skip = Number.isInteger(b.skip) && b.skip > 0 && b.skip < chunks.length ? b.skip : 0;
  } else return json(400, { ok: false, error: 'invalid' });

  for (let i = skip; i < chunks.length; i++) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text: chunks[i], disable_web_page_preview: true }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) return json(502, { ok: false, error: 'telegram', sent: i });
    } catch {
      return json(502, { ok: false, error: 'network', sent: i });
    }
  }
  return json(200, { ok: true, messages: chunks.length - skip });
};
