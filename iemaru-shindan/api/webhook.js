// 公式LINE（Messaging API）の Webhook。
// 反応するのは次の3つだけ。それ以外には一切反応しない（通常のチャット対応を邪魔しない）。
//  ・「通知ID確認」: 送った人の userId を返信する（LINE_NOTIFY_TO に登録する値を調べるため）
//  ・「プレゼント」: 資料5冊のURLを返信する（リッチメニューのタイルが送る言葉）。
//    管理画面の応答メッセージは応答時間外しか送られないため、時間帯に関係なく返せるようここで返す。
//  ・「【理想の家診断】結果を受け取る」で始まる文面: 診断結果を返信する（診断サイトが作る文面）
//
// 環境変数:
//   LINE_CHANNEL_SECRET        署名検証用（未設定の間は何もしない）
//   LINE_CHANNEL_ACCESS_TOKEN  返信用

const crypto = require('crypto');
const { resultText } = require('./_result');

const KEYWORD = '通知ID確認';
const PRESENT_KEYWORD = 'プレゼント';
const BASE = 'https://iemaru-shindan.vercel.app/present/';
const PRESENT_TEXT = [
  '資料はこちらからご覧いただけます。',
  '',
  '1. 2027年版 減税・補助金まとめ', BASE + '01-genzei.pdf',
  '',
  '2. リノベ費用の相場表', BASE + '02-souba.pdf',
  '',
  '3. 住宅ローンの組み方ガイド', BASE + '03-loan.pdf',
  '',
  '4. 中古物件の内見チェックリスト', BASE + '04-naiken.pdf',
  '',
  '5. 購入から入居までのスケジュール表', BASE + '05-schedule.pdf'
].join('\n');

function reply(token, replyToken, text) {
  return fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ replyToken, messages: [{ type: 'text', text }] })
  }).then(r => { if (!r.ok) console.log('reply failed:', r.status); }).catch(() => {});
}

async function readRaw(req) {
  const chunks = [];
  try {
    for await (const c of req) chunks.push(typeof c === 'string' ? Buffer.from(c) : c);
  } catch (e) { /* 既に読み取り済み */ }
  if (chunks.length) return Buffer.concat(chunks);
  if (req.body == null) return Buffer.alloc(0);
  if (Buffer.isBuffer(req.body)) return req.body;
  return Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(200).json({ ok: true });

  const secret = process.env.LINE_CHANNEL_SECRET;
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  const raw = await readRaw(req);
  if (!secret) return res.status(200).json({ ok: true }); // 未設定: 受け流す

  const expected = crypto.createHmac('sha256', secret).update(raw).digest();
  let given;
  try { given = Buffer.from(String(req.headers['x-line-signature'] || ''), 'base64'); } catch (e) { given = Buffer.alloc(0); }
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    return res.status(401).json({ ok: false });
  }

  let events = [];
  try { events = JSON.parse(raw.toString('utf8')).events || []; } catch (e) { /* noop */ }

  for (const ev of events) {
    if (ev.type !== 'message' || !ev.message || ev.message.type !== 'text') continue;
    const text = String(ev.message.text).trim();
    if (!token || !ev.replyToken) continue;
    if (text === PRESENT_KEYWORD) {
      await reply(token, ev.replyToken, PRESENT_TEXT);
      continue;
    }
    const result = ev.source && ev.source.type === 'user' ? resultText(text) : null;
    if (result) {
      await reply(token, ev.replyToken, result);
      continue;
    }
    if (text !== KEYWORD) continue;
    const src = ev.source || {};
    const id = src.groupId || src.roomId || src.userId;
    if (!id) continue;
    console.log('notify-id requested:', id);
    await reply(token, ev.replyToken, '通知先ID:\n' + id + '\n\nこのIDを診断フォームの通知先に登録すると、回答がこのトークに届きます。');
  }
  return res.status(200).json({ ok: true });
};
