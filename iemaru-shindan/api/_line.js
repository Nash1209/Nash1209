// LINE まわりの共通処理（submit.js / deliver.js で使う）
const crypto = require('crypto');

const clean = (v) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80);

const targets = () => (process.env.LINE_NOTIFY_TO || '').split(',').map((s) => s.trim()).filter(Boolean);

async function verifyIdToken(idToken) {
  const channelId = (process.env.LIFF_ID || '').split('-')[0];
  if (!idToken || !channelId) return null;
  try {
    const r = await fetch('https://api.line.me/oauth2/v2.1/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ id_token: String(idToken), client_id: channelId })
    });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.sub ? { userId: j.sub, name: clean(j.name) } : null;
  } catch (e) {
    return null;
  }
}

async function push(token, to, text) {
  try {
    const r = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ to, messages: [{ type: 'text', text: text.slice(0, 4900) }] })
    });
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      console.error('LINE push failed', r.status, body.slice(0, 300));
    }
    return r.ok;
  } catch (e) {
    console.error('LINE push failed', e && e.message);
    return false;
  }
}

// 友だちなら 'yes'、未追加・ブロック中なら 'no'、確認できなければ 'error'
async function friendState(token, userId) {
  try {
    const r = await fetch('https://api.line.me/v2/bot/profile/' + encodeURIComponent(userId), {
      headers: { Authorization: 'Bearer ' + token }
    });
    if (r.ok) return 'yes';
    if (r.status === 404) return 'no';
    console.error('LINE profile failed', r.status);
    return 'error';
  } catch (e) {
    return 'error';
  }
}

// 診断の文面をURLで持ち回るための署名つきデータ（こちらが作った文面だけを配信する）
const sign = (data) => crypto.createHmac('sha256', process.env.LINE_CHANNEL_ACCESS_TOKEN || '')
  .update('shindan:' + data).digest('base64url').slice(0, 22);
function pack(text) {
  const data = Buffer.from(text, 'utf8').toString('base64url');
  return data + '.' + sign(data);
}
function unpack(packed) {
  const [data, sig] = String(packed || '').slice(0, 4000).split('.');
  if (!data || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(data));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return Buffer.from(data, 'base64url').toString('utf8');
}

module.exports = { clean, targets, verifyIdToken, push, friendState, pack, unpack };
