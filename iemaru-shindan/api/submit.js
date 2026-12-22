// 診断フォームの回答を受け取り、公式LINE（Messaging API）で担当者へ通知する。
//
// 環境変数（Vercel の Project Settings > Environment Variables で設定）:
//   LINE_CHANNEL_ACCESS_TOKEN  Messaging API のチャネルアクセストークン（長期）
//   LINE_NOTIFY_TO             通知先の userId / groupId（カンマ区切りで複数可）
//   LIFF_ID                    LIFF ID（任意。設定すると回答者の LINE アカウントを特定できる）
//   LINE_REPLY_TO_USER         "1" にすると回答者本人にも受付メッセージを送る（任意）

const crypto = require('crypto');

const PREFS = {
  taste: 'テイスト', kitchen: 'キッチン', house: '戸建て／マンション', town: '住みたい街',
  balcony: '広いベランダ', wic: 'ウォークインクローゼット', work: '書斎', pantry: 'パントリー', parking: '駐車場'
};
const PROFILE = {
  employment: '雇用形態', age: '年齢', income: '年収', budget: 'ご希望の予算（総額）',
  monthly: '月々の返済の目安', area: 'ご希望のエリア', timing: '入居希望時期', stage: '検討状況'
};

const clean = (v) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80);

async function verifyIdToken(idToken) {
  const liffId = process.env.LIFF_ID || '';
  const channelId = liffId.split('-')[0];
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
}

// 回答者本人に返す受付メッセージ。入居希望時期に合わせて資料を1冊だけ案内する。
function replyText(profile, shiozawa) {
  const BASE = 'https://iemaru-shindan.vercel.app/present/';
  const soon = profile.timing === '3ヶ月以内' || profile.timing === '3ヶ月より先〜半年以内';
  const lines = [
    '理想の家診断へのご回答ありがとうございます。',
    '選んでいただいた内容を確認して、担当者からこのLINEでご連絡します。',
    '営業時間は9:00〜18:00、火曜・水曜は定休日です。'
  ];
  if (shiozawa === '希望する') {
    lines.push('', '代表・塩澤への個別相談のご希望も承りました。日程はあらためてご相談させてください。');
  }
  lines.push('', 'ご連絡までの間に、こちらの資料もご覧ください。');
  if (soon) {
    lines.push('入居までの期間が短い方は、先に全体の流れを確認しておくと安心です。', '購入から入居までのスケジュール表', BASE + '05-schedule.pdf');
  } else {
    lines.push('物件を探し始める前に、借り方を知っておくと予算が決めやすくなります。', '住宅ローンの組み方ガイド', BASE + '03-loan.pdf');
  }
  return lines.join('\n');
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  if (!body || typeof body !== 'object') return res.status(400).json({ ok: false, error: 'bad_request' });
  if (body.website) return res.status(200).json({ ok: true }); // bot 対策のダミー項目
  if (body.consent !== true) return res.status(400).json({ ok: false, error: 'consent_required' });

  const profile = {};
  for (const k of Object.keys(PROFILE)) {
    profile[k] = clean(body.profile && body.profile[k]);
    if (!profile[k]) return res.status(400).json({ ok: false, error: 'missing_' + k });
  }
  const prefs = {};
  for (const k of Object.keys(PREFS)) {
    const v = body.prefs && body.prefs[k];
    const s = Array.isArray(v) ? v.slice(0, 8).map(clean).filter(Boolean).join('・') : clean(v);
    if (s) prefs[k] = s;
  }
  const shiozawa = clean(body.shiozawa) || '未選択';

  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  const targets = (process.env.LINE_NOTIFY_TO || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!token || targets.length === 0) {
    console.error('LINE is not configured: set LINE_CHANNEL_ACCESS_TOKEN and LINE_NOTIFY_TO');
    return res.status(503).json({ ok: false, error: 'line_not_configured' });
  }

  // 担当者への通知と、お客様がLINEで送る文面を照合するための番号（紛らわしい文字は使わない）
  const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const receipt = Array.from({ length: 6 }, () => CHARS[crypto.randomInt(CHARS.length)]).join('');

  const user = await verifyIdToken(body.idToken);

  const lines = ['【理想の家診断】新しい回答が届きました', '', '受付番号: ' + receipt];
  lines.push(user ? 'LINE名: ' + (user.name || '(不明)') : 'LINE名: 取得なし（同じ受付番号のトークが届いたら、その方です）');
  if (user) lines.push('userId: ' + user.userId);
  lines.push('', '■ 好み');
  const prefKeys = Object.keys(prefs);
  if (prefKeys.length === 0) lines.push('（未回答）');
  for (const k of prefKeys) lines.push(PREFS[k] + ': ' + prefs[k]);
  lines.push('', '■ ご状況');
  for (const k of Object.keys(PROFILE)) lines.push(PROFILE[k] + ': ' + profile[k]);
  lines.push('', '代表・塩澤への個別相談: ' + shiozawa);
  const text = lines.join('\n');

  const results = await Promise.all(targets.map((to) => push(token, to, text)));
  if (!results.some(Boolean)) return res.status(502).json({ ok: false, error: 'line_push_failed' });

  if (user && process.env.LINE_REPLY_TO_USER === '1') {
    await push(token, user.userId, replyText(profile, shiozawa));
  }

  return res.status(200).json({ ok: true, receipt });
};
