// LINEログインした本人へ診断結果を送る。友だちでなければ送らず need_friend を返し、
// 画面側が友だち追加のあとにもう一度呼び出す。
const { targets, verifyIdToken, push, friendState, unpack } = require('./_line');
const { resultText } = require('./_result');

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
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) return res.status(503).json({ ok: false, error: 'line_not_configured' });
  const text = body && unpack(body.d);
  const result = text && resultText(text);
  if (!result) return res.status(400).json({ ok: false, error: 'bad_request' });

  const user = await verifyIdToken(body.idToken);
  if (!user) return res.status(401).json({ ok: false, error: 'login_required' });

  const friend = await friendState(token, user.userId);
  if (friend === 'no') return res.status(200).json({ ok: false, error: 'need_friend' });
  if (friend !== 'yes') return res.status(502).json({ ok: false, error: 'line_unavailable' });
  if (!(await push(token, user.userId, result))) return res.status(502).json({ ok: false, error: 'line_push_failed' });

  // 回答の送信時にLINE名が分からなかった場合だけ、担当者へ受付番号とLINE名を知らせる
  if (body.known !== true) {
    const receipt = (text.match(/受付番号：([A-Z0-9]+)/) || [])[1] || '不明';
    const note = '【理想の家診断】受付番号 ' + receipt + ' の方が、結果をLINEで受け取りました\nLINE名: ' + (user.name || '(不明)');
    await Promise.all(targets().map((to) => push(token, to, note)));
  }
  return res.status(200).json({ ok: true });
};
