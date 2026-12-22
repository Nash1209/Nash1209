// お客様が公式LINEへ送った診断の文面（app.js の buildText）を読み取り、診断結果の返信文を作る。
const HEAD = '【理想の家診断】結果を受け取る';
const BASE = 'https://iemaru-shindan.vercel.app/present/';
const STYLE = ['テイスト', 'キッチン', '戸建て／マンション', '住みたい街'];
const WANTS = ['広いベランダ', 'ウォークインクローゼット', '書斎', 'パントリー', '駐車場'];
const PLAN = ['予算', 'エリア', '入居希望時期'];

function parse(text) {
  const v = {};
  for (const line of text.split(/\r?\n/).slice(1)) {
    const i = line.indexOf('：');
    if (i > 0) v[line.slice(0, i).trim()] = line.slice(i + 1).trim().slice(0, 80);
  }
  return v;
}

function resultText(text) {
  if (!text.startsWith(HEAD)) return null;
  const v = parse(text);
  const out = ['理想の家診断の結果です。'];
  const section = (title, rows) => { if (rows.length) out.push('', '■ ' + title, ...rows); };
  const list = (keys) => keys.filter((k) => v[k]).map((k) => k + '：' + v[k]);
  const wants = (answer) => WANTS.filter((k) => v[k] === answer).map((k) => '・' + k);

  section('あなたの好み', list(STYLE));
  section('ゆずれない条件', wants('ぜったい叶えたい'));
  section('できれば叶えたい条件', wants('叶えたい'));
  section('なくても大丈夫な条件', wants('どっちでもいい'));
  section('ご希望の条件', list(PLAN));

  const soon = ['3ヶ月以内', '3ヶ月より先〜半年以内'].includes(v['入居希望時期']);
  section('まず読んでほしい資料', soon
    ? ['入居までの期間が短めなので、先に全体の流れを確認しておくと安心です。', '購入から入居までのスケジュール表', BASE + '05-schedule.pdf']
    : ['物件を探し始める前に借り方を知っておくと、予算が決めやすくなります。', '住宅ローンの組み方ガイド', BASE + '03-loan.pdf']);

  out.push('');
  if (v['個別相談'] === '希望する') out.push('代表・塩澤への個別相談のご希望も承りました。日程はあらためてご相談させてください。');
  out.push('この結果をもとに、担当者からこのLINEでご連絡します。気になることは、そのままメッセージでお送りください。', '営業時間は9:00〜18:00、火曜・水曜は定休日です。');
  return out.join('\n');
}

module.exports = { resultText };
