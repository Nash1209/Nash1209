(function () {
  'use strict';
  var I = 'img/';
  var WANT = ['ぜったい\n叶えたい', '叶えたい', 'どっちでも\nいい'];

  // PART 1: 好みの質問
  var QUESTIONS = [
    { round: 'ROUND 1', roundTitle: 'どっちが好き？' },
    { no: 'Q.01', key: 'taste', title: 'どのテイストが好き？', hint: '＼ いくつでも選べます！ ／', many: true, pics: [
      { label: 'クールモダン', img: '82ac660b49478ce52362ca58c3e5fb07.jpg', alt: 'グレーのタイル床のモダンなLDK' },
      { label: 'ホワイト＆\nシンプル', img: '792bd7a4c86420c14a97555a173909a0.jpg', alt: '白い壁と明るい床のシンプルなLDK' },
      { label: '北欧テイスト', img: 'ada776cf22701e9f72f43b3759d33118.jpg', alt: '木の家具とグレーのタイルの北欧風キッチン' },
      { label: 'ヴィンテージ', img: '96d05f80dc8c301752121d41a5ebe0a9.jpg', alt: 'ヘリンボーン床と木の階段のヴィンテージなLDK' }
    ] },
    { no: 'Q.02', key: 'kitchen', title: 'キッチン、どっちが好き？', pics: [
      { label: 'L字キッチン', img: 'a81b3a1d4362f4409710c25b3db75f7b.jpg', alt: 'L字キッチン' },
      { label: 'アイランド\nキッチン', img: '45974cec15327efd0472ce0a7ead18d9.jpg', alt: 'アイランドキッチン' }
    ], both: ['どっちも好き'] },
    { no: 'Q.03', key: 'house', title: '戸建てとマンション、<br>どっちに住みたい？', pics: [
      { label: '戸建て', img: '362884626f867ec4acb135aaabfa4280.jpg', alt: '木と黒い外壁の戸建て', ratio: '4 / 3', pos: '45% 50%' },
      { label: 'マンション', img: '6863062c5be5f0a107c0b6dcf8edc660.jpg', alt: '植栽のある低層マンション', ratio: '4 / 3', pos: '15% 50%' }
    ], both: ['どっちも気になる'] },
    { no: 'Q.04', key: 'town', title: '住みたい街は、どっち？', pics: [
      { label: '都会的な街', img: '11abb6029c2315ef79191c1618e6b4e3.jpg', alt: '東京タワーとビルの街並み' },
      { label: '情緒ある下町', img: 'd13fcf6b0bfca77d5ffe6c78fd35748f.jpg', alt: 'アーケードの商店街' }
    ], both: ['どっちも好き'] },
    { round: 'ROUND 2', roundTitle: '叶えたいのはどれ？' },
    { no: 'Q.05', key: 'balcony', title: '広いベランダがいい？', photo: '022cfdc1692f41ed5c72b4348fc15002.jpg', photoAlt: 'チェアを置いてくつろげる広いベランダ', photoPos: '50% 60%', opts: WANT },
    { no: 'Q.06', key: 'wic', title: 'ウォークインクローゼット<br>（衣装部屋）がほしい？', photo: 'ee0b9781ac0f2a347a0fcc4d9f1831b8.jpg', photoAlt: '洋服がたっぷり掛けられるウォークインクローゼット', photoPos: '50% 50%', opts: WANT },
    { no: 'Q.07', key: 'work', title: '在宅ワークができる<br>書斎がほしい？', photo: '950e594ad7ab9cc4db9d30b8fcff3dad.jpg', photoAlt: '造作デスクのあるワークスペース', photoPos: '60% 50%', opts: WANT },
    { no: 'Q.08', key: 'pantry', title: 'パントリー（食品庫）が<br>ほしい？', photo: '6df394660fe4a94ae07bebe6aa2d7844.jpg', photoAlt: '棚にたっぷり収納できるパントリー', photoPos: '50% 45%', opts: WANT },
    { no: 'Q.09', key: 'parking', title: '車を置ける駐車場が<br>ほしい？', photo: '4790b0855159b894c23f98e038d30bd5.jpg', photoAlt: '駐車スペースのある戸建て', photoPos: '40% 60%', opts: WANT }
  ];

  // PART 2: プルダウン
  var FIELDS = [
    { key: 'employment', label: '雇用形態', options: ['正社員', '契約社員・派遣社員', '公務員', '会社役員・経営者', '個人事業主', 'パート・アルバイト', 'その他'] },
    { key: 'age', label: '年齢', options: ['20代', '30代', '40代', '50代', '60代以上'] },
    { key: 'income', label: '年収', help: 'おおよそで大丈夫です', options: ['300万円未満', '300〜400万円', '400〜500万円', '500〜600万円', '600〜700万円', '700〜800万円', '800〜1,000万円', '1,000万円以上'] },
    { key: 'budget', label: 'ご希望の予算（総額）', help: '物件価格＋リノベ費用の総額の目安でOK', options: ['2,000万円未満', '2,000〜3,000万円', '3,000〜4,000万円', '4,000〜5,000万円', '5,000〜6,000万円', '6,000万円以上', 'まだ決めていない・相談したい'] },
    { key: 'monthly', label: '月々の返済の目安', help: '「月々◯万円くらいなら」でも大丈夫です', options: ['月々8万円未満', '月々8〜10万円', '月々10〜12万円', '月々12〜15万円', '月々15万円以上', 'わからない'] },
    { key: 'area', label: 'ご希望のエリア', options: ['東京都', '千葉県', '埼玉県', '神奈川県', '栃木県', '茨城県', 'まだ決めていない'] },
    { key: 'timing', label: '入居を希望している時期', options: ['未定', '3ヶ月以内', '3ヶ月より先〜半年以内', '半年より先〜1年以内', '1年より先〜2年以内', '2年より先'] },
    { key: 'stage', label: '今回の家購入で、<br>最も進んでいる状況', help: '住宅ローンの事前審査は、会社に案内されて実施した場合のみお選びください。ご自身で実施した場合は、今の検討状況に近いものをお選びください。', options: ['①まだ何もしていない', '②SNS・不動産サイト等で情報収集', '③問い合わせ（資料請求・内見予約等）', '④不動産会社・ハウスメーカーへ相談', '⑤モデルハウス・物件等を見学', '⑥住宅ローンの事前審査', '⑦物件の申込み・買付け', '⑧売買・工事請負契約済み'] }
  ];

  var PREF_KEYS = ['taste', 'kitchen', 'house', 'town', 'balcony', 'wic', 'work', 'pantry', 'parking'];

  var state = { taste: [] };
  var saved = { stage: 'form', text: '', link: '', d: '', known: false };
  var KEY = 'iemaruShindan.v3';
  var OA_ID = '%40918qrvyu';

  function store() {
    try { sessionStorage.setItem(KEY, JSON.stringify({ state: state, saved: saved })); } catch (e) {}
  }
  function unstore() {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
  }

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function val(label) { return label.replace('\n', ''); }
  function has(k) { return Array.isArray(state[k]) ? state[k].length > 0 : !!state[k]; }

  function optsHtml(key, labels) {
    return labels.map(function (l) {
      return '<button type="button" class="opt" data-key="' + key + '" data-val="' + esc(val(l)) + '">' + esc(l) + '</button>';
    }).join('');
  }

  function buildQuestions() {
    var h = '';
    QUESTIONS.forEach(function (q) {
      if (q.round) {
        h += '<div class="round"><span class="rule"></span><strong><span>' + q.round + '</span>' + q.roundTitle + '</strong><span class="rule"></span></div>';
        return;
      }
      h += '<div class="card"><span class="qn">' + q.no + '</span><h3>' + q.title + '</h3>';
      if (q.hint) h += '<p class="hint"><span>' + q.hint + '</span></p>';
      if (q.pics) {
        h += '<div class="g2 pics">' + q.pics.map(function (p) {
          return '<button type="button" class="pic" data-key="' + q.key + '" data-val="' + esc(val(p.label)) + '"' + (q.many ? ' data-many="1"' : '') + '>' +
            '<img src="' + I + p.img + '" alt="' + esc(p.alt) + '" loading="lazy" style="aspect-ratio:' + (p.ratio || '1 / 1') + ';object-position:' + (p.pos || '50% 50%') + '">' +
            '<span class="lb">' + esc(p.label) + '</span><span class="ck"></span></button>';
        }).join('') + '</div>';
      }
      if (q.both) h += '<div class="g1">' + optsHtml(q.key, q.both) + '</div>';
      if (q.photo) h += '<img class="ph" src="' + I + q.photo + '" alt="' + esc(q.photoAlt) + '" loading="lazy" style="object-position:' + q.photoPos + '">';
      if (q.opts) h += '<div class="g3">' + optsHtml(q.key, q.opts) + '</div>';
      h += '</div>';
    });
    h += '<p class="m" style="margin: 0; font-size: 12px; font-weight: 700; color: #1A1A1A; text-align: center">※写真・イラストはイメージです</p>';
    $('questions').innerHTML = h;
  }

  function buildFields() {
    $('fields').innerHTML = FIELDS.map(function (f, i) {
      return '<label class="fld"><span class="t"><span class="no">' + (i + 1) + '</span>' + f.label + '<span class="rq">必須</span></span>' +
        (f.help ? '<span class="h">' + f.help + '</span>' : '') +
        '<span class="s"><select name="' + f.key + '" data-field="' + f.key + '"><option value="">選択してください</option>' +
        f.options.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') +
        '</select><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5 L8 11 L14 5" fill="none" stroke="#C83D5C" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path></svg></span></label>';
    }).join('');
    document.querySelector('[data-opts="shiozawa"]').innerHTML = optsHtml('shiozawa', ['希望する', '希望しない']);
  }

  function paint() {
    var nodes = document.querySelectorAll('[data-key]');
    for (var i = 0; i < nodes.length; i++) {
      var b = nodes[i], k = b.getAttribute('data-key'), v = b.getAttribute('data-val');
      var on = Array.isArray(state[k]) ? state[k].indexOf(v) >= 0 : state[k] === v;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var ck = b.querySelector('.ck');
      if (ck) ck.textContent = on ? '✓' : '';
    }
    $('answered').textContent = PREF_KEYS.filter(has).length;
  }

  function showMsg(text) {
    var m = $('msg');
    m.textContent = text || '';
    m.hidden = !text;
  }

  // 画面の段階: form（質問）→ gate（LINEへ進む）。LINEの中では wait → friend → done
  var TITLES = {
    gate: '診断結果は<br><mark>LINE</mark>でお届けします',
    wait: '診断結果を<br><mark>LINE</mark>に送っています',
    friend: 'あとは<mark>友だち追加</mark>で<br>結果が届きます',
    done: 'LINEに<mark>診断結果</mark>を<br>送りました'
  };
  function setStage(stage) {
    var form = stage === 'form', changed = saved.stage !== stage;
    saved.stage = stage;
    $('notSent').hidden = !form;
    $('lineGate').hidden = form;
    if (!form) {
      $('gateTitle').innerHTML = TITLES[stage].replace('<mark>', '<span style="background: #FFE14D; padding: 0 4px">').replace('</mark>', '</span>');
      $('stepLine').hidden = stage !== 'gate' || !saved.link;
      $('stepWait').hidden = stage !== 'wait';
      $('stepFriend').hidden = stage !== 'friend';
      $('stepDone').hidden = stage !== 'done';
      $('manual').hidden = stage === 'wait' || stage === 'done' || !saved.text;
      $('manual').open = stage === 'gate' && !saved.link;
      if (saved.link) $('lineGet').href = saved.link;
      $('lineSend').href = 'https://line.me/R/oaMessage/' + OA_ID + '/?' + encodeURIComponent(saved.text);
      $('sendText').value = saved.text;
      store();
    }
    if (changed || form) $(form ? 'part1' : 'lineGate').scrollIntoView({ block: 'start' });
  }

  // うまく送れなかったときは、メッセージを送って受け取る方法を開いて見せる
  function deliverFailed() {
    saved.link = '';
    setStage('gate');
  }

  var busy = false;
  // 診断結果を本人のLINEへ送る。友だちでなければ追加を案内し、戻ってきたらもう一度試す
  function deliver() {
    if (busy || !saved.d) return;
    busy = true;
    if (saved.stage !== 'friend') setStage('wait');
    lineReady.then(function (liff) {
      var token = liff && liff.isLoggedIn() ? liff.getIDToken() : null;
      var decoded = token && liff.getDecodedIDToken();
      if (!liff) throw new Error('liff');
      if (!token || (decoded && decoded.exp * 1000 < Date.now())) {
        if (liff.isInClient()) throw new Error('token');
        if (liff.isLoggedIn()) liff.logout();
        liff.login({ redirectUri: location.origin + '/?d=' + saved.d });
        return null;
      }
      return fetch('/api/deliver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ d: saved.d, idToken: token, known: saved.known })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (j.ok) {
          try { localStorage.setItem('iemaruSent', saved.d); } catch (e) {} // 開き直しても二重に送らない
          setStage('done');
        } else if (j.error === 'need_friend') setStage('friend');
        else throw new Error(j.error);
      });
    }).catch(deliverFailed).then(function () { busy = false; });
  }
  function retryDeliver() {
    if (saved.stage === 'friend' && !document.hidden) deliver();
  }

  function decodeText(d) {
    try {
      var bin = atob(d.split('.')[0].replace(/-/g, '+').replace(/_/g, '/')), s = '';
      for (var i = 0; i < bin.length; i++) s += '%' + ('0' + bin.charCodeAt(i).toString(16)).slice(-2);
      return decodeURIComponent(s);
    } catch (e) { return ''; }
  }
  // LINEで開かれたURL（?d=…）から診断内容を取り出す。最初の読み込みでは liff.state に入っている
  function linkData() {
    var q = new URLSearchParams(location.search);
    var inner = new URLSearchParams((q.get('liff.state') || '').replace(/^[^?]*\?/, ''));
    return q.get('d') || inner.get('d') || '';
  }

  function copyText() {
    var btn = $('copyText'), box = $('sendText');
    function done() {
      btn.textContent = 'コピーしました';
      setTimeout(function () { btn.textContent = 'メッセージをコピー'; }, 2500);
    }
    function manual() { // 自動コピーできない環境では文面を出して選択状態にする
      box.hidden = false;
      box.focus();
      box.select();
      try { if (document.execCommand('copy')) done(); } catch (e) {}
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(saved.text).then(done, manual);
    else manual();
  }

  function submit() {
    var idToken = null;
    try { idToken = window.liff && window.liff.isLoggedIn() ? window.liff.getIDToken() : null; } catch (e) {}
    var btn = $('submit');
    if (btn.disabled) return;
    showMsg('');
    var profile = {}, firstMissing = null;
    var sels = document.querySelectorAll('select[data-field]');
    for (var i = 0; i < sels.length; i++) {
      var s = sels[i];
      profile[s.getAttribute('data-field')] = s.value;
      var miss = !s.value;
      s.classList.toggle('err', miss);
      if (miss && !firstMissing) firstMissing = s;
    }
    if (firstMissing) {
      showMsg('未選択の項目があります。すべての質問をお選びください。');
      firstMissing.scrollIntoView({ block: 'center' });
      return;
    }
    if (!$('consent').checked) {
      showMsg('「個人情報の取り扱いに同意する」にチェックを入れてください。');
      return;
    }
    var prefs = {};
    PREF_KEYS.forEach(function (k) { if (has(k)) prefs[k] = state[k]; });

    btn.disabled = true;
    btn.style.opacity = '0.6';
    $('submitLabel').textContent = '送信中…';
    fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefs: prefs, profile: profile, shiozawa: state.shiozawa || '', consent: true, idToken: idToken, website: '' })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.ok, j: j }; });
    }).then(function (res) {
      if (!res.ok || !res.j.receipt) throw new Error((res.j && res.j.error) || 'failed');
      saved.text = res.j.text;
      saved.link = res.j.link;
      saved.d = res.j.d;
      saved.known = !!res.j.known;
      if (saved.known) deliver(); // すでにLINEの中で開いている方には、そのまま送る
      else setStage('gate');
    }).catch(function () {
      showMsg('送信できませんでした。通信環境をご確認のうえ、もう一度お試しください。お急ぎの場合はお電話（043-441-4473）でもご相談いただけます。');
    }).then(function () {
      btn.disabled = false;
      btn.style.opacity = '';
      $('submitLabel').textContent = 'この内容で送信する（無料）';
    });
  }

  function reset() {
    state = { taste: [] };
    var sels = document.querySelectorAll('select[data-field]');
    for (var i = 0; i < sels.length; i++) { sels[i].value = ''; sels[i].classList.remove('err'); }
    $('consent').checked = false;
    showMsg('');
    paint();
    saved = { stage: 'form', text: '', link: '', d: '', known: false };
    unstore();
    if (linkData()) history.replaceState(null, '', location.pathname);
    $('sendText').hidden = true;
    setStage('form');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-key]') : null;
    if (!b) return;
    var k = b.getAttribute('data-key'), v = b.getAttribute('data-val');
    if (b.hasAttribute('data-many')) {
      var cur = state[k] || [];
      state[k] = cur.indexOf(v) >= 0 ? cur.filter(function (x) { return x !== v; }) : cur.concat([v]);
    } else {
      state[k] = v;
    }
    paint();
  });
  document.addEventListener('change', function (e) {
    if (e.target.matches && e.target.matches('select[data-field]') && e.target.value) e.target.classList.remove('err');
  });

  // 施工事例カルーセルのドット
  function initDots() {
    var box = $('works'), dots = $('dots').children;
    if (!box) return;
    var t;
    box.addEventListener('scroll', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var mid = box.scrollLeft + box.clientWidth / 2, best = 0, bd = Infinity;
        for (var i = 0; i < box.children.length; i++) {
          var c = box.children[i], d = Math.abs(c.offsetLeft - box.offsetLeft + c.offsetWidth / 2 - mid);
          if (d < bd) { bd = d; best = i; }
        }
        for (var j = 0; j < dots.length; j++) dots[j].style.background = j === best ? '#FFFFFF' : 'rgba(255,255,255,0.5)';
      }, 60);
    }, { passive: true });
  }

  // LINE (LIFF) の準備。使えなければ null になり、診断フォームはそのまま動く
  var lineReady = fetch('/api/config').then(function (r) { return r.ok ? r.json() : {}; }).then(function (cfg) {
    if (!cfg || !cfg.liffId) return null;
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://static.line-scdn.net/liff/edge/2/sdk.js';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    }).then(function () { return window.liff.init({ liffId: cfg.liffId }); }).then(function () { return window.liff; });
  }).catch(function () { return null; });

  buildQuestions();
  buildFields();
  paint();
  initDots();
  $('submit').addEventListener('click', submit);
  $('reset').addEventListener('click', reset);
  $('copyText').addEventListener('click', copyText);
  $('checkFriend').addEventListener('click', deliver);
  document.addEventListener('visibilitychange', retryDeliver);
  window.addEventListener('focus', retryDeliver);
  window.addEventListener('pageshow', retryDeliver);
  setInterval(retryDeliver, 4000); // 友だち追加の画面が重なって開くだけの場合にも気づけるようにする

  var opened = linkData();
  if (opened) {
    saved.d = opened;
    saved.text = decodeText(opened);
    var sent = null;
    try { sent = localStorage.getItem('iemaruSent'); } catch (e) {}
    if (sent === opened) setStage('done');
    else if (/[?&]liff\.state=/.test(location.search)) {
      setStage('wait');
      setTimeout(deliver, 5000); // この直後にLINE側の転送で開き直されるので、二重に送らないよう待つ
    } else deliver();
  } else {
    // LINEアプリから戻ってページが再読み込みされても、回答と段階を復元する
    try {
      var kept = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (kept && kept.saved && kept.saved.d && kept.state) {
        state = kept.state;
        if (!Array.isArray(state.taste)) state.taste = [];
        saved = kept.saved;
        paint();
        if (saved.stage === 'done') { saved.stage = ''; setStage('done'); }
        else if (saved.known) deliver();
        else { saved.stage = ''; setStage('gate'); }
      }
    } catch (e) {}
  }
})();
