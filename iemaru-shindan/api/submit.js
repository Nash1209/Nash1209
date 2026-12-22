// 診断フォームの回答を受け取り、公式LINE（Messaging API）で担当者へ通知する。
//
// 環境変数（Vercel の Project Settings > Environment Variables で設定）:
//   LINE_CHANNEL_ACCESS_TOKEN  Messaging API のチャネルアクセストークン（長期）
//   LINE_NOTIFY_TO             通知先の userId / groupId（カンマ区切りで複数可）
//   LIFF_ID                    LIFF ID（診断結果を本人のLINEへ送るのに使う。api/deliver.js）

const crypto = require('crypto');
const { clean, targets: notifyTargets, verifyIdToken, push, pack } = require('./_line');

const PREFS = {
  taste: 'テイスト', kitchen: 'キッチン', house: '戸建て／マンション', town: '住みたい街',
  balcony: '広いベランダ', wic: 'ウォークインクローゼット', work: '書斎', pantry: 'パントリー', parking: '駐車場'
};
const PROFILE = {
  employment: '雇用形態', age: '年齢', income: '年収', budget: 'ご希望の予算（総額）',
  monthly: '月々の返済の目安', area: 'ご希望のエリア', timing: '入居希望時期', stage: '検討状況'
};

// お客様向けの診断内容。年収・雇用形態などは載せず、担当者への通知だけに入れる。
// api/_result.js がこの形式を読み取って診断結果を作るので、項目名は両方そろえること。
function customerText(prefs, profile, shiozawa, receipt) {
  const rows = ['【理想の家診断】結果を受け取る', '受付番号：' + receipt];
  for (const k of Object.keys(PREFS)) if (prefs[k]) rows.push(PREFS[k] + '：' + prefs[k]);
  rows.push('予算：' + profile.budget, 'エリア：' + profile.area, '入居希望時期：' + profile.timing);
  if (shiozawa !== '未選択') rows.push('個別相談：' + shiozawa);
  return rows.join('\n');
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
  const targets = notifyTargets();
  if (!token || targets.length === 0) {
    console.error('LINE is not configured: set LINE_CHANNEL_ACCESS_TOKEN and LINE_NOTIFY_TO');
    return res.status(503).json({ ok: false, error: 'line_not_configured' });
  }

  // 担当者への通知と、お客様がLINEで送る文面を照合するための番号（紛らわしい文字は使わない）
  const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const receipt = Array.from({ length: 6 }, () => CHARS[crypto.randomInt(CHARS.length)]).join('');

  const user = await verifyIdToken(body.idToken);

  const lines = ['【理想の家診断】新しい回答が届きました', '', '受付番号: ' + receipt];
  lines.push(user ? 'LINE名: ' + (user.name || '(不明)') : 'LINE名: 結果を受け取った時点で、受付番号と一緒にお知らせします');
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

  const reply = customerText(prefs, profile, shiozawa, receipt);
  const d = pack(reply);
  const liffId = process.env.LIFF_ID || '';
  return res.status(200).json({
    ok: true, receipt, text: reply, d, known: !!user,
    link: liffId ? 'https://liff.line.me/' + liffId + '?d=' + d : ''
  });
};
