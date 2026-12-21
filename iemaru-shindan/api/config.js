// 公開してよい設定だけをブラウザへ返す（LIFF ID は公開情報）
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ liffId: process.env.LIFF_ID || '' });
};
