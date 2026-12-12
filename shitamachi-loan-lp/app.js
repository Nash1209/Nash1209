/* =========================================================
   東京下町不動産 住宅ローン無料相談LP v3（直販型） — app.js
   依存ライブラリなし。画面は hash で切り替え:
     (なし)=LP（第1問つき） / #q/1..7=質問 / #result=ご相談カルテ / #booking=予約 / #done=完了
========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     0. 設定
  --------------------------------------------------------- */
  var STORAGE_KEY = 'tsf-loan-soudan-v3';
  var AUTO_ADVANCE_MS = 320;
  var ANALYZING_MS = 1300;             // 結果前の「整理しています」表示時間
  var REPEAT_TAP_MS = 450;
  var BOOKING_RANGE_DAYS = 90;          // 何日先まで予約日を選べるか
  var CLOSED_WEEKDAYS = [2, 3];         // 0=日 … 2=火, 3=水（定休日）
  var TIME_SLOTS = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  // submitBooking に送信処理を実装したら true に切り替えます。
  // false の間も画面は本番と同じ表示で、「フォーム未接続」の小さな要差し替え表示だけが追加されます。
  var FORM_CONNECTED = false;

  /* ---------------------------------------------------------
     1. 質問データ
     年収・自己資金・借入れなどの「数字」は聞かない。数字は相談の場で代表が直接伺う。
     ここで聞くのは、東京下町不動産の相談の進め方そのもの
     （返せる額／ご家族のこれから／買わない選択肢／街のこと）に沿った質問。
     multi: true は複数選択。exclusive: true の選択肢は他と同時に選べない。
  --------------------------------------------------------- */
  var QUESTIONS = [
    { id: 'worry', short: 'いちばんの引っかかり', title: '住宅ローンのことで、いちばん引っかかっているのは？', hint: 'いちばん近いものを、ひとつ選んでください。',
      options: [
        { v: 'limit', label: 'いくらの家なら無理がないのか、わからない' },
        { v: 'rate', label: '金利が上がったら、払っていけるか' },
        { v: 'edu', label: '教育費がかかる時期と、返済が重なること' },
        { v: 'work', label: '自分の働き方で、ローンを組めるのか', sub: '自営業・転職したばかり など' },
        { v: 'buy', label: 'そもそも、いま買うべきなのか' }
      ] },
    { id: 'told', short: '言われた金額', title: 'これまでに「このくらいまで借りられますよ」と言われたことはありますか？', hint: '不動産会社・銀行・ネットのシミュレーションなど。',
      options: [
        { v: 'uneasy', label: 'ある。その金額に、正直すこし不安を感じた' },
        { v: 'ok', label: 'ある。その金額で進めるつもりでいる' },
        { v: 'sim', label: 'ネットのシミュレーションで見ただけ' },
        { v: 'none', label: 'まだ、どこにも相談していない' }
      ] },
    { id: 'future', short: 'これからの10年', multi: true, title: 'この先10年で、ご家族に起こりそうなことは？', hint: '当てはまるものを、すべて選んでください。',
      options: [
        { v: 'child', label: '子どもの誕生・進学' },
        { v: 'leave', label: '産休・育休など、共働きの形が変わる' },
        { v: 'job', label: '転職・独立' },
        { v: 'parent', label: '親の介護・同居' },
        { v: 'none', label: '大きな変化はなさそう', exclusive: true },
        { v: 'unknown', label: 'まだ、わからない', exclusive: true }
      ] },
    { id: 'nobuy', short: '「買わない」と言われたら', title: 'もし相談の結果、「今は買わない方がいい」と言われたら？', hint: '私たちは家計や将来の予定しだいで、本当にそうお伝えすることがあります。',
      options: [
        { v: 'honest', label: 'むしろ、正直に言ってほしい' },
        { v: 'when', label: '理由と「いつなら買えるか」を知りたい' },
        { v: 'way', label: 'それでも買える方法を、一緒に探したい' },
        { v: 'new', label: '考えたことがなかった' }
      ] },
    { id: 'town', short: '街に求めること', title: '住む街を選ぶとき、間取りや価格のほかに、いちばん大事にしたいのは？', hint: '地元育ち約40年の代表が、物件情報に載らないことまでお伝えします。',
      options: [
        { v: 'kids', label: '子育てのしやすさ', sub: '学校・公園・通学路' },
        { v: 'safe', label: '水害や地盤など、土地の安心' },
        { v: 'people', label: '商店街やお祭りなど、街の空気' },
        { v: 'access', label: '通勤のしやすさ・駅からの近さ' },
        { v: 'value', label: '将来、売る・貸すときのこと' },
        { v: 'unsure', label: 'まだ、言葉にできていない' }
      ] },
    { id: 'area', short: '気になるエリア', title: '気になっているエリアは、どのあたりですか？', grid: true,
      options: [
        // 対応エリア（第一: 台東・墨田・荒川 / 第二: 足立・葛飾・江戸川・中央 / 対応: 北・文京）に合わせた選択肢
        { v: 'taito', label: '台東区' },
        { v: 'sumida', label: '墨田区' },
        { v: 'arakawa', label: '荒川区' },
        { v: 'chuo', label: '中央区' },
        { v: 'east', label: '足立・葛飾・江戸川区', wide: true },
        { v: 'north', label: '北区・文京区' },
        { v: 'other', label: 'その他のエリア' },
        { v: 'consult', label: 'どの街が合うか、から相談したい', wide: true }
      ] },
    { id: 'timing', short: 'いまの段階', title: 'いまの状況に、いちばん近いのは？',
      options: [
        { v: 'found', label: '気になる物件が、すでにある' },
        { v: 'm6', label: '半年以内には決めたい' },
        { v: 'y1', label: '1年くらいかけて考えたい' },
        { v: 'good', label: 'いい条件が見つかれば動きたい' },
        { v: 'info', label: 'まだ情報収集の段階' }
      ] }
  ];
  var N = QUESTIONS.length;

  var DISCLAIMER = '実際の借入可能額・審査結果は金融機関の審査によって異なります。';

  function questionOf(qid) {
    for (var i = 0; i < N; i++) if (QUESTIONS[i].id === qid) return QUESTIONS[i];
    return null;
  }
  function optionOf(qid, v) {
    var q = questionOf(qid);
    if (!q) return null;
    for (var j = 0; j < q.options.length; j++) if (q.options[j].v === v) return q.options[j];
    return null;
  }
  /** 選択肢のラベル。複数選択は「、」でつなぐ */
  function labelOf(qid, v) {
    if (Array.isArray(v)) return v.map(function (x) { return labelOf(qid, x); }).filter(Boolean).join('、');
    var o = optionOf(qid, v);
    return o ? o.label : '';
  }
  function hasAnswer(a, qid) { var v = a[qid]; return Array.isArray(v) ? v.length > 0 : !!v; }

  /* ---------------------------------------------------------
     2. ご相談カルテ（回答 → 相談でお話しする内容）
     点数やタイプ分けはしない。回答ごとに「相談の場で一緒に確かめること」を返す。
     ここに書く内容は、実際の相談で対応できることだけにしてください。
  --------------------------------------------------------- */
  var WORRY = {
    limit: { theme: '無理のない予算を、数字で決める',
      title: 'ご家庭の「返せる額」を、一緒に出します',
      body: 'いまの家賃や毎月の支出、これからの出費を伺い、物件価格からではなく「毎月いくらなら無理なく返せるか」から予算を逆算します。' },
    rate: { theme: '金利が上がっても、慌てない予算にする',
      title: '金利が変わったときの返済額を、一緒に確かめます',
      body: '金利が上がった場合に毎月の返済がどう変わるかを見ながら、変動・固定の考え方と、余裕を残した予算を整理します。' },
    edu: { theme: '教育費と重なる年まで、計算に入れる',
      title: '教育費がかかる年と、返済を並べて見ます',
      body: 'お子さまの進学の時期を先に伺い、出費が重なる年でも無理のない返済額を考えます。' },
    work: { theme: '働き方に合わせて、進め方を決める',
      title: '働き方に合わせて、準備と申込みの時期を整理します',
      body: '自営業や転職直後など、働き方によって確認されるポイントは変わります。用意しておくとよい書類を確認し、複数の金融機関の住宅ローンを比べます。' },
    buy: { theme: '買う・買わないを、数字を見て決める',
      title: '買う場合と、買わない場合を並べて考えます',
      body: '買う場合と借り続ける場合のお金を並べ、ご家庭に合う選択を一緒に考えます。「今は買わない方がいい」とお伝えすることもあります。' }
  };

  var TOLD = {
    uneasy: { title: '言われた金額が「返せる額」かどうかを確かめます',
      body: 'その不安は、大切なサインです。提示された金額を、これからの出費まで入れて見直します。' },
    ok: { title: 'その金額で進める前に、一度だけ確認を',
      body: '「借りられる額」は、審査でわかる上限です。暮らしを守れる額と差がないかを、契約の前に一緒に確かめます。' },
    sim: { title: 'シミュレーションに入っていない出費を足します',
      body: 'ネットの試算は、年収と金利が中心です。教育費や管理費・修繕積立金・税金などを入れると、予算は変わります。' },
    none: { title: '最初の相談先として、全体の流れからご案内します',
      body: '物件を見る前に予算の軸を決めておくと、あとで迷いにくくなります。住まい探しからローン手続きまでの流れもご説明します。' }
  };

  var TOWN = {
    kids: { title: '子育て環境を、地元の目線でお話しします',
      body: '学校や公園、通学路の様子など、物件情報には載らないことをお伝えします。' },
    safe: { title: 'ハザードマップを、一緒に確認します',
      body: '水害や地盤について、公表されている情報を見ながら、地元で見てきたこともあわせてお伝えします。' },
    people: { title: '街ごとの空気の違いをお伝えします',
      body: '商店街やお祭り、ご近所づきあいの雰囲気は、街によって違います。暮らしてみないとわからないことをお話しします。' },
    access: { title: '通勤の動線から、候補の街を絞ります',
      body: '駅からの道のりや路線の使い勝手など、毎日のことだからこそ気になる点を一緒に確認します。' },
    value: { title: '売る・貸すときのことまで考えて選びます',
      body: 'エリアや物件の種類による違いを、約20年の不動産の経験からお話しします。' },
    unsure: { title: '「どんな暮らしがしたいか」から、一緒に探します',
      body: '言葉になっていなくて大丈夫です。お話を伺いながら、合いそうな街と住まいの形を考えます。' }
  };

  var NOBUY = {
    honest: '「正直に言ってほしい」とのこと、承知しました。数字を見て、今は買わない方がいいと思えば、そのままお伝えします。',
    when: 'もし「今ではない」となった場合も、その理由と、何が整えば動けるのかまでお話しします。',
    way: '買える方法は、一緒に探します。ただ、暮らしが苦しくなる買い方だけはおすすめしません。その線引きも、正直にお話しします。',
    'new': '不動産会社から「買わない方がいい」と言われるのは、意外かもしれません。買うかどうかは、数字を見てから決めれば大丈夫です。'
  };

  var TIMING = {
    found: '気になる物件があるなら、申込みの前に。その物件が「返せる額」に収まるかを、一緒に確かめませんか。',
    m6: '半年以内に決めたいなら、いまが予算を固める時期です。物件を見る前に、軸を決めておきませんか。',
    y1: '時間があるうちに予算の軸を決めておくと、物件選びで迷いにくくなります。',
    good: 'いい条件が出たときにすぐ動けるよう、いまのうちに「返せる額」を確かめておきませんか。',
    info: '情報収集の段階でも大丈夫です。買うと決めていなくても、そのままお越しください。'
  };

  var SPECIFIC_AREAS = ['taito', 'sumida', 'arakawa', 'chuo', 'east', 'north'];

  function futureItem(a) {
    var picked = (a.future || []).filter(function (v) { return v !== 'none' && v !== 'unknown'; });
    if (picked.length) {
      return { tag: 'これからの10年：' + labelOf('future', picked),
        title: 'これからの変化を、先に資金計画へ入れます',
        body: '暮らしが変わる時期を先に伺い、その時期でも返済が苦しくならない予算を考えます。' };
    }
    if ((a.future || []).indexOf('none') !== -1) {
      return { tag: 'これからの10年：' + labelOf('future', 'none'),
        title: '変化が少ないうちに、余裕の残し方を決めます',
        body: '老後の生活費や金利の変化など、ゆっくり効いてくるものを計画に入れておきます。' };
    }
    return { tag: 'これからの10年：' + labelOf('future', 'unknown'),
      title: '「わからない」を前提に、余裕を残した計画にします',
      body: '先のことが決まっていなくても大丈夫です。変化があっても見直せるよう、余裕を残した予算を考えます。' };
  }

  /** @returns {{theme:string, items:Array<{tag:string,title:string,body:string}>, message:string, cta:string}} */
  function buildKarte(a) {
    var w = WORRY[a.worry], told = TOLD[a.told], town = TOWN[a.town];
    var areaName = SPECIFIC_AREAS.indexOf(a.area) !== -1 ? labelOf('area', a.area) : '';
    var townBody = town.body + (a.area === 'other'
      ? ' 対応エリア外の場合は、十分な情報をご提供できないことがあります。その場合も正直にお伝えします。' : '');
    return {
      theme: w.theme,
      items: [
        { tag: 'いちばんの引っかかり：' + labelOf('worry', a.worry), title: w.title, body: w.body },
        { tag: '言われた金額：' + labelOf('told', a.told), title: told.title, body: told.body },
        futureItem(a),
        { tag: '街に求めること：' + labelOf('town', a.town) + (areaName ? '／' + areaName : ''),
          title: (areaName ? areaName + 'の' : '') + town.title, body: townBody }
      ],
      message: NOBUY[a.nobuy],
      cta: TIMING[a.timing]
    };
  }

  /** 予約に添えるカルテ（全7問の回答。年収・資産などの数字は元から聞いていない） */
  function karteSummaryText(a) {
    return QUESTIONS.map(function (q) { return q.short + '：' + labelOf(q.id, a[q.id]); }).join('／');
  }

  /* ---------------------------------------------------------
     6. 日付ユーティリティ（定休日・年末年始）
  --------------------------------------------------------- */
  var DOW = ['日', '月', '火', '水', '木', '金', '土'];
  var jstDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  // UTC fields represent a calendar date only. Booking times are in JST.
  function civilDate(y, m, d) {
    var date = new Date(0);
    date.setUTCFullYear(y, m, d);
    return date;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return String(d.getUTCFullYear()).padStart(4, '0') + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function parseYmd(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) return null;
    var d = civilDate(+m[1], +m[2] - 1, +m[3]);
    return ymd(d) === s ? d : null;
  }
  function addDays(d, n) { return civilDate(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n); }
  function today() {
    var parts = {};
    jstDate.formatToParts(new Date()).forEach(function (part) { parts[part.type] = part.value; });
    return civilDate(+parts.year, +parts.month - 1, +parts.day);
  }
  function isYearEnd(d) { var m = d.getUTCMonth() + 1, day = d.getUTCDate(); return (m === 12 && day >= 29) || (m === 1 && day <= 3); }
  function isClosedWeekday(d) { return CLOSED_WEEKDAYS.indexOf(d.getUTCDay()) !== -1; }
  /** 選べない理由を返す（選べる日は ''） */
  function closedReason(d, base) {
    base = base || today();
    if (d < addDays(base, 1)) return '翌日以降の日付をお選びください';
    if (d > addDays(base, BOOKING_RANGE_DAYS)) return '受付期間外の日付です';
    if (isYearEnd(d)) return '年末年始休業（12/29〜1/3）';
    if (isClosedWeekday(d)) return '定休日（火曜・水曜）';
    return '';
  }
  function formatDateJa(s) {
    var d = parseYmd(s);
    return d ? d.getUTCFullYear() + '年' + (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日（' + DOW[d.getUTCDay()] + '）' : '';
  }

  /* ---------------------------------------------------------
     7. 状態
  --------------------------------------------------------- */
  var answers = loadAnswers();
  var lastBooking = null;     // 送信済み予約（メモリのみ。個人情報は保存しない）
  var justFinished = false;   // 最終問に回答した直後か（結果の演出用）

  function loadAnswers() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      var clean = {};
      QUESTIONS.forEach(function (q) {
        var v = obj && obj[q.id];
        if (q.multi) {
          var list = Array.isArray(v) ? v.filter(function (x) { return optionOf(q.id, x); }) : [];
          if (list.length) clean[q.id] = list;
        } else if (typeof v === 'string' && optionOf(q.id, v)) clean[q.id] = v;
      });
      return clean;
    } catch (e) { return {}; }
  }
  function saveAnswers() { try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(answers)); } catch (e) { /* private mode etc. */ } }
  function firstUnanswered() { for (var i = 0; i < N; i++) if (!hasAnswer(answers, QUESTIONS[i].id)) return i + 1; return N + 1; }
  function quizComplete() { return firstUnanswered() > N; }

  /* ---------------------------------------------------------
     8. DOM ヘルパー
  --------------------------------------------------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  // 見出しの途中で切れると読みにくい語句を、改行されないようにまとめる
  function keepPhrases(s) {
    return esc(s).replace(/どのくらい|どのあたり|方法もあります/g, function (m) { return '<span class="nowrap">' + m + '</span>'; });
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function icon(id) { return '<svg class="icon" aria-hidden="true"><use href="#i-' + id + '"/></svg>'; }
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') n.className = attrs[k]; else if (k === 'text') n.textContent = attrs[k]; else if (k === 'html') n.innerHTML = attrs[k]; else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var announceTimer;
  function announce(msg) {
    clearTimeout(announceTimer);
    var live = $('#live');
    live.textContent = '';
    announceTimer = setTimeout(function () { live.textContent = msg; }, 60);
  }
  function focusEl(node) { if (node) { try { node.focus({ preventScroll: true }); } catch (e) { node.focus(); } } }

  /* ---------------------------------------------------------
     9. ルーター
  --------------------------------------------------------- */
  var firstRender = true;
  var routeState = null;
  var routeHref = '';
  var resultTimer = null;
  var quizRun = readQuizRun();
  var repeatTapUntil = 0;

  function readQuizRun() {
    try { return Number(sessionStorage.getItem(STORAGE_KEY + '-run')) || 0; }
    catch (e) { return history.state && history.state.quizRun || 0; }
  }

  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '');
    var m = /^q\/(\d+)$/.exec(h);
    if (m) {
      var n = Math.min(Number(m[1]), N);
      return { name: 'quiz', n: n, key: 'q/' + n };
    }
    if (h === 'result' || h === 'booking' || h === 'done') return { name: h, key: h };
    return { name: 'home', key: '' };
  }
  function writeRoute(key, method, state) {
    history[method](state, '', location.pathname + location.search + (key ? '#' + key : ''));
    routeState = history.state;
    routeHref = location.href;
  }

  function go(key) {
    if (parseHash().key === key) return;
    var state = { previous: parseHash().key, depth: routeState.depth + 1, quizRun: quizRun };
    writeRoute(key, 'pushState', state);
    render('forward');
  }

  function replaceTo(key) {
    writeRoute(key, 'replaceState', routeState);
    render('forward');
  }

  function goBackTo(key) {
    clearTimeout(advanceTimer);
    if (routeState.previous === key) history.back();
    else replaceTo(key);
  }

  function onHistoryChange() {
    if (routeHref === location.href && routeState === history.state) return;
    var state = history.state || { previous: null, depth: 0, quizRun: quizRun };
    var dir = state.depth < routeState.depth ? 'back' : 'forward';
    writeRoute(parseHash().key, 'replaceState', state);
    render(dir);
  }

  function render(dir) {
    clearTimeout(advanceTimer);
    clearTimeout(resultTimer);
    Object.keys(pickers).forEach(function (key) { pickers[key].close(false); });
    var r = parseHash();
    if (r.name !== 'quiz' || dir === 'back') repeatTapUntil = 0;
    // A restarted quiz must not reopen questions from its previous run.
    if ((r.name === 'quiz' || r.name === 'result') && routeState.quizRun !== undefined && routeState.quizRun !== quizRun) {
      writeRoute('', 'replaceState', { previous: null, depth: routeState.depth, quizRun: quizRun });
      render(dir);
      return;
    }
    // ガード
    if (r.name === 'quiz') {
      var f = firstUnanswered();
      var n = Math.max(r.n, 1);
      if (n > f) n = f;
      if (n !== r.n) { replaceTo('q/' + n); return; }
    }
    if (r.name === 'result' && !quizComplete()) { replaceTo('q/' + firstUnanswered()); return; }
    if (r.name === 'done' && !lastBooking) { replaceTo('booking'); return; }

    if (r.name !== 'result') justFinished = false;
    document.body.setAttribute('data-screen', r.name);
    $$('.screen').forEach(function (s) {
      s.hidden = s.getAttribute('data-screen') !== r.name;
    });

    var focusTarget = null, msg = '';
    if (r.name === 'home') { renderHeroQuestion(); focusTarget = $('#hero-title'); msg = '住宅ローン無料相談 トップ'; }
    if (r.name === 'quiz') { renderQuestion(r.n, dir); focusTarget = $('#q-title'); msg = '質問 ' + r.n + ' / ' + N + '。' + QUESTIONS[r.n - 1].title; }
    if (r.name === 'result') { renderResult(); focusTarget = $('#result-body').hidden ? $('#analyzing') : $('#result-type'); msg = $('#result-body').hidden ? 'ご相談カルテをまとめています' : 'ご相談カルテを表示しました'; }
    if (r.name === 'booking') { prepareBooking(); focusTarget = $('#booking-title'); msg = '無料相談の予約フォーム'; }
    if (r.name === 'done') { renderDone(); focusTarget = $('#done-title'); msg = $('#done-title').textContent; }

    if (!firstRender || r.name !== 'home') window.scrollTo({ top: 0, behavior: 'instant' });
    if (!firstRender || r.name !== 'home') { focusEl(focusTarget); announce(msg); }
    firstRender = false;
    updateSticky();
  }

  /* ---------------------------------------------------------
     10. 診断（1問1画面）
  --------------------------------------------------------- */
  var advanceTimer = null;
  var freshPoint = null;
  function initQuizHover() {
    $('#q-card').addEventListener('pointermove', function (e) {
      if (!this.classList.contains('is-fresh')) return;
      if (!freshPoint) { freshPoint = [e.clientX, e.clientY]; return; }
      if (Math.abs(e.clientX - freshPoint[0]) + Math.abs(e.clientY - freshPoint[1]) > 3) this.classList.remove('is-fresh');
    });
  }

  var OPTION_INDEX = ['イ', 'ロ', 'ハ', 'ニ', 'ホ', 'ヘ', 'ト', 'チ'];
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /** 進捗の点と、PC表示の目次（どちらも装飾。読み上げは progressbar が担当） */
  function initQuizChrome() {
    var dots = '', index = '';
    QUESTIONS.forEach(function (q, i) {
      dots += '<i></i>';
      index += '<li><span>' + pad2(i + 1) + '</span>' + esc(q.short) + '</li>';
    });
    $('#quiz-dots').innerHTML = dots;
    $('#quiz-index').innerHTML = index;
  }
  function markProgress(n) {
    [$$('#quiz-dots i'), $$('#quiz-index li')].forEach(function (list) {
      list.forEach(function (node, i) {
        node.classList.toggle('is-done', i < n - 1);
        node.classList.toggle('is-now', i === n - 1);
      });
    });
  }

  function optionButtonsHtml(q, selected) {
    var html = '';
    q.options.forEach(function (o, i) {
      var on = Array.isArray(selected) ? selected.indexOf(o.v) !== -1 : selected === o.v;
      html += '<button type="button" class="q-option' + (o.wide ? ' q-option--wide' : '') + '" data-value="' + esc(o.v) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="q-option__mark" aria-hidden="true"><i>' + OPTION_INDEX[i] + '</i>' + icon('check') + '</span>' +
        '<span class="q-option__label">' + esc(o.label) + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') + '</span></button>';
    });
    return html;
  }

  /** 複数選択：exclusive な選択肢（「変化はなさそう」等）は他と同時に選べない */
  function toggleMulti(q, current, v) {
    var list = (current || []).slice();
    var at = list.indexOf(v);
    if (at !== -1) { list.splice(at, 1); return list; }
    var opt = optionOf(q.id, v);
    if (opt && opt.exclusive) return [v];
    list = list.filter(function (x) { var o = optionOf(q.id, x); return !(o && o.exclusive); });
    list.push(v);
    // 選択肢の並び順で保存する
    return q.options.map(function (o) { return o.v; }).filter(function (x) { return list.indexOf(x) !== -1; });
  }

  function renderQuestion(n, dir) {
    var q = QUESTIONS[n - 1];
    var remaining = N - n + 1;
    $('#quiz-remaining').innerHTML = remaining === 1 ? 'これが<b>最後</b>の質問です' : 'あと<b>' + remaining + '</b>問';
    var prog = $('#quiz-progress');
    prog.setAttribute('aria-valuemax', N);
    prog.setAttribute('aria-valuenow', n - 1);
    prog.setAttribute('aria-valuetext', N + '問中 ' + (n - 1) + '問 回答済み');
    $('#quiz-progress-bar').style.width = ((n - 1) / N) * 100 + '%';
    markProgress(n);
    $('#quiz-back-label').textContent = n === 1 ? 'トップへ戻る' : '前の質問へ';

    var card = $('#q-card');
    var selected = answers[q.id];
    var nextLabel = n === N ? 'ご相談カルテを見る' : '次の質問へ';
    var html = '<span class="q-sheet" aria-hidden="true">問診票</span>' +
      '<p class="q-num"><b>Q.' + pad2(n) + '</b><span>/ ' + pad2(N) + '</span><span class="sr-only">問目</span></p>' +
      '<h1 class="q-title" id="q-title" tabindex="-1">' + keepPhrases(q.title) + '</h1>' +
      (q.hint ? '<p class="q-hint" id="q-hint">' + esc(q.hint) + '</p>' : '') +
      '<div class="q-options' + (q.grid ? ' q-options--grid' : '') + (q.multi ? ' q-options--multi' : '') + '" role="group" aria-labelledby="q-title"' + (q.hint ? ' aria-describedby="q-hint"' : '') + '>' +
      optionButtonsHtml(q, selected) + '</div>';
    if (q.multi) {
      html += '<p class="q-multi-next"><button type="button" class="btn btn--main btn--lg btn--block" id="q-next"' + (hasAnswer(answers, q.id) ? '' : ' disabled') + '>' +
        '<span class="btn__label">' + nextLabel + '</span>' + '<span class="btn__arrow">' + icon('arrow') + '</span></button></p>';
    } else if (selected) {
      html += '<p class="q-next"><button type="button" class="text-btn" id="q-next">' + nextLabel + icon('chev') + '</button></p>';
    }
    card.innerHTML = html;
    card.classList.remove('is-forward', 'is-back');
    void card.offsetWidth; // アニメーション再生のためリフロー
    card.classList.add(dir === 'back' ? 'is-back' : 'is-forward');
    // 直前のタップ位置にポインターが残っていても、動かすまではホバー表示を出さない
    card.classList.add('is-fresh');
    freshPoint = null;

    var next = $('#q-next', card);
    $$('.q-option', card).forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        // A second pointer click can land on the newly rendered question.
        if (e.detail && performance.now() < repeatTapUntil) return;
        if (q.multi) {
          answers[q.id] = toggleMulti(q, answers[q.id], btn.getAttribute('data-value'));
          saveAnswers();
          $$('.q-option', card).forEach(function (b) {
            b.setAttribute('aria-pressed', answers[q.id].indexOf(b.getAttribute('data-value')) !== -1 ? 'true' : 'false');
          });
          next.disabled = !hasAnswer(answers, q.id);
          return;
        }
        if (card.getAttribute('data-locked') === '1') return;
        card.setAttribute('data-locked', '1');
        if (e.detail) repeatTapUntil = performance.now() + REPEAT_TAP_MS;
        answers[q.id] = btn.getAttribute('data-value');
        saveAnswers();
        $$('.q-option', card).forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        advanceTimer = setTimeout(function () {
          card.removeAttribute('data-locked');
          if (parseHash().key === 'q/' + n) advanceFrom(n);
        }, reduceMotion ? 0 : AUTO_ADVANCE_MS);
      });
    });
    if (next) next.addEventListener('click', function (e) {
      if (e.detail && performance.now() < repeatTapUntil) return;
      if (!hasAnswer(answers, q.id)) return;
      if (e.detail) repeatTapUntil = performance.now() + REPEAT_TAP_MS;
      advanceFrom(n);
    });
    card.removeAttribute('data-locked');
  }

  function advanceFrom(n) {
    clearTimeout(advanceTimer);
    if (n >= N) { justFinished = true; go('result'); } else go('q/' + (n + 1));
  }

  /* ---------------------------------------------------------
     10b. ファーストビューの第1問（トップでそのまま回答を始められる）
  --------------------------------------------------------- */
  function renderHeroQuestion() {
    var card = $('#hero-q');
    if (!card) return;
    var q = QUESTIONS[0];
    var resume = hasAnswer(answers, q.id);
    card.innerHTML = '<p class="q-num"><b>Q.01</b><span>/ ' + pad2(N) + '</span><span class="sr-only">問目</span></p>' +
      '<h2 class="q-title" id="hero-q-title">' + keepPhrases(q.title) + '</h2>' +
      '<p class="q-hint" id="hero-q-hint">タップすると、そのまま次の質問に進みます。</p>' +
      '<div class="q-options" role="group" aria-labelledby="hero-q-title" aria-describedby="hero-q-hint">' + optionButtonsHtml(q, answers[q.id]) + '</div>' +
      (resume ? '<p class="q-next"><button type="button" class="text-btn" data-action="start">続きから再開する' + icon('chev') + '</button></p>' : '');
    $$('.q-option', card).forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        if (card.getAttribute('data-locked') === '1') return;
        card.setAttribute('data-locked', '1');
        if (e.detail) repeatTapUntil = performance.now() + REPEAT_TAP_MS;
        answers[q.id] = btn.getAttribute('data-value');
        saveAnswers();
        $$('.q-option', card).forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        advanceTimer = setTimeout(function () {
          card.removeAttribute('data-locked');
          if (parseHash().name === 'home') advanceFrom(1);
        }, reduceMotion ? 0 : AUTO_ADVANCE_MS);
      });
    });
    card.removeAttribute('data-locked');
  }

  /* ---------------------------------------------------------
     11. ご相談カルテ（結果）→ そのまま予約へ
  --------------------------------------------------------- */
  var MAIN_ARROW = '<span class="btn__arrow">' + icon('arrow') + '</span>';

  /** 相談方法を選ぶ2つのボタン。押すと予約フォームへ進み、相談方法が選択済みになる */
  function bookButtons() {
    return '<div class="book-pair">' +
      '<button type="button" class="btn btn--main btn--xl btn--block" data-action="book" data-style="オンライン"><span class="btn__label">オンラインで相談する<small>ご自宅から・画面を見ながら</small></span>' + MAIN_ARROW + '</button>' +
      '<button type="button" class="btn btn--main btn--xl btn--block" data-action="book" data-style="来店"><span class="btn__label">ラウンジで相談する<small>仲御徒町駅 徒歩1分</small></span>' + MAIN_ARROW + '</button>' +
      '</div>';
  }

  function renderResult() {
    var k = buildKarte(answers);
    var body = $('#result-body');
    var animate = justFinished && !reduceMotion;

    var html = '';
    html += '<section class="rcard paper karte' + (animate ? ' is-animate' : '') + '" aria-labelledby="result-type">' +
      '<div class="rcard__band"><p><b>ご相談カルテ</b><span>KARTE</span></p></div>' +
      '<div class="rcard__body">' +
        '<p class="rcard__label">あなたとの相談で、まずお話しすること</p>' +
        '<h1 class="rcard__type karte__theme" id="result-type" tabindex="-1">' + esc(k.theme) + '</h1>' +
        '<p class="rcard__desc">' + esc(k.cta) + '</p>' +
        '<div class="rcard__cta">' +
          '<p class="rcard__pick">相談の方法を選んで、日時の予約へ</p>' +
          bookButtons() +
          '<p class="rcard__note">相談は無料。相談のあとに、こちらから営業のお電話をすることはありません。</p>' +
        '</div>' +
      '</div></section>';

    html += '<section class="r-section" aria-labelledby="tips-title">' +
      sectionHead('あなたの回答から', '相談の場で、一緒に<br class="sp-only">確かめること', 'tips-title') + '<ol class="tips">';
    k.items.forEach(function (item, i) {
      html += '<li class="tip"><span class="tip__num" aria-hidden="true">0' + (i + 1) + '</span><div><span class="tip__tag">' + esc(item.tag) + '</span><h3 class="tip__title">' + keepPhrases(item.title) + '</h3><p class="tip__body">' + esc(item.body) + '</p></div></li>';
    });
    html += '</ol><p class="note">※金利や返済額のお話は、相談時点の条件にもとづく目安です。' + DISCLAIMER + '</p></section>';

    // 代表からのひとこと（「買わない方がいいと言われたら」への回答に応じたご案内。お客様の声・体験談ではありません）
    html += '<section class="r-section" aria-label="代表 小山からひとこと"><div class="koyama koyama--msg paper">' +
      '<img class="koyama__img" src="img/koyama.webp" width="260" height="260" loading="lazy" decoding="async" alt="東京下町不動産 代表 小山 瞬">' +
      '<div><p class="koyama__name"><small>東京下町不動産 代表</small>小山 瞬<span>からひとこと</span></p>' +
      '<p class="koyama__text">' + esc(k.message) + ' まずは、ご家族のこれからを聞かせてください。</p></div>' +
      '</div></section>';

    html += '<section class="r-cta" aria-labelledby="rcta-title">' +
      '<div class="r-cta__photo"><img src="img/lounge.webp" width="600" height="856" loading="lazy" decoding="async" alt="東京下町不動産のラウンジ"></div>' +
      '<div class="r-cta__body">' +
        '<p class="eyebrow eyebrow--onDark">＼ 無料相談のご予約 ／</p>' +
        '<h2 class="r-cta__title" id="rcta-title">このカルテをもとに、<br>代表の小山がお話を伺います。</h2>' +
        '<p class="r-cta__text">オンラインでも、御徒町のラウンジでも。ご都合のよい方法をお選びください。</p>' +
        bookButtons() +
        '<div class="r-cta__sub">' +
          '<a class="btn btn--tel" href="tel:0120998118">' + icon('phone') + '<span class="btn__label"><b>0120-998-118</b><small>お電話でのご予約（フリーダイヤル）</small></span></a>' +
        '</div>' +
        '<p class="r-cta__hours">10:00〜19:00（火曜・水曜・年末年始 定休）<br>TEL <a href="tel:0358123553">03-5812-3553</a></p>' +
      '</div></section>';

    html += '<details class="recap"><summary>あなたの回答を確認する</summary><dl>';
    QUESTIONS.forEach(function (q) { html += '<div><dt>' + esc(q.short) + '</dt><dd>' + esc(labelOf(q.id, answers[q.id])) + '</dd></div>'; });
    html += '</dl></details>' +
      '<p class="r-foot"><button type="button" class="text-btn" data-action="redo">' + icon('redo') + 'もう一度答える</button></p>' +
      '<p class="disclaimer">※このカルテは、ご回答をもとに相談の内容を整理したもので、融資の可否を判断・保証するものではありません。' + DISCLAIMER + '</p>';

    body.innerHTML = html;

    // 回答直後のみ短い演出
    var loader = $('#analyzing');
    if (animate) {
      body.hidden = true; loader.hidden = false;
      resultTimer = setTimeout(function () {
        loader.hidden = true; body.hidden = false;
        if (parseHash().name === 'result') { focusEl($('#result-type')); announce('ご相談カルテ：' + k.theme); }
        updateSticky();
      }, ANALYZING_MS);
    } else { loader.hidden = true; body.hidden = false; }
    justFinished = false;
  }

  /** 予約に添えるカルテ */
  function resultSummaryText() {
    return quizComplete() ? karteSummaryText(answers) : '';
  }

  /* ---------------------------------------------------------
     12. 日付ピッカー（火・水・年末年始・過去日を選択不可に）
  --------------------------------------------------------- */
  var pickers = {};

  function createDatePicker(root) {
    var name = root.getAttribute('data-datepicker');
    var label = root.getAttribute('data-label');
    var clearable = root.hasAttribute('data-clearable');
    var state = { value: '', open: false, view: null };
    var uid = 'dp-' + name;

    var hidden = el('input', { type: 'hidden', name: name, id: 'f-' + name });
    var trigger = el('button', { type: 'button', class: 'dp__trigger', id: uid + '-trigger', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': uid + '-panel', 'aria-describedby': 'closed-note err-' + name });
    trigger.innerHTML = icon('cal') + '<span class="sr-only">' + esc(label) + '：</span><span class="dp__value is-empty">日付を選ぶ</span><svg class="icon dp__caret" aria-hidden="true"><use href="#i-chev"/></svg>';
    var panel = el('div', { class: 'dp__panel', id: uid + '-panel', role: 'dialog', 'aria-label': label + 'のカレンダー', 'aria-describedby': uid + '-keys' });
    panel.hidden = true;
    root.appendChild(hidden); root.appendChild(trigger); root.appendChild(panel);

    function selectableFrom(date, step, base) {
      var first = addDays(base, 1), last = addDays(base, BOOKING_RANGE_DAYS);
      for (var d = date; d >= first && d <= last; d = addDays(d, step)) {
        if (!closedReason(d, base)) return d;
      }
      return null;
    }
    function setView(d) { state.view = civilDate(d.getUTCFullYear(), d.getUTCMonth(), 1); }
    function monthIndex(d) { return d.getUTCFullYear() * 12 + d.getUTCMonth(); }

    function draw(focusDate) {
      var base = today();
      var first = selectableFrom(addDays(base, 1), 1, base);
      var last = selectableFrom(addDays(base, BOOKING_RANGE_DAYS), -1, base);
      // The booking window can move while a calendar remains open overnight.
      if (monthIndex(state.view) < monthIndex(first)) setView(first);
      if (monthIndex(state.view) > monthIndex(last)) setView(last);
      var v = state.view, y = v.getUTCFullYear(), m = v.getUTCMonth();
      var canPrev = monthIndex(v) > monthIndex(first);
      var canNext = monthIndex(v) < monthIndex(last);
      var preferred = parseYmd(focusDate || state.value);
      var active = preferred && monthIndex(preferred) === monthIndex(v) && !closedReason(preferred, base)
        ? ymd(preferred) : '';
      var html = '<div class="dp__head">' +
        '<button type="button" class="dp__nav" data-nav="-1" aria-label="前の月"' + (canPrev ? '' : ' disabled') + '>' + icon('back') + '</button>' +
        '<p class="dp__month">' + y + '年' + (m + 1) + '月</p>' +
        '<button type="button" class="dp__nav" data-nav="1" aria-label="次の月"' + (canNext ? '' : ' disabled') + '>' + icon('chev') + '</button></div>' +
        '<p class="sr-only" id="' + uid + '-keys">矢印キーで日付を移動し、Enterキーで選択します。Escキーで閉じます。</p>' +
        '<div class="dp__grid">';
      DOW.forEach(function (w, i) {
        var closed = CLOSED_WEEKDAYS.indexOf(i) !== -1;
        html += '<span class="dp__dow' + (closed ? ' is-closed' : '') + '" aria-hidden="true">' + w + (closed ? '<small>定休</small>' : '') + '</span>';
      });
      var leading = civilDate(y, m, 1).getUTCDay();
      for (var b = 0; b < leading; b++) html += '<span class="dp__blank"></span>';
      var days = civilDate(y, m + 1, 0).getUTCDate();
      for (var d = 1; d <= days; d++) {
        var date = civilDate(y, m, d), s = ymd(date), reason = closedReason(date, base);
        var isClosed = isYearEnd(date) || isClosedWeekday(date);
        var aria = formatDateJa(s) + (reason ? '、選択不可。' + reason : '');
        html += '<button type="button" class="dp__day' + (reason && isClosed ? ' is-closed' : '') + '" data-date="' + s + '" aria-label="' + aria + '"' +
          ' tabindex="' + (!reason && (active === s || !active) ? 0 : -1) + '" aria-pressed="' + (!reason && state.value === s ? 'true' : 'false') + '"' + (reason ? ' disabled title="' + reason + '"' : '') + '>' + d + '<span class="dp__day-dow" aria-hidden="true">' + DOW[date.getUTCDay()] + '</span></button>';
        if (!reason && !active) active = s;
      }
      html += '</div>' +
        '<p class="dp__legend"><span><i class="lg-open"></i>選べる日</span><span><i class="lg-closed"></i>定休日・年末年始休業</span></p>' +
        (clearable && (state.value || $('#f-time2').value) ? '<p class="dp__clear"><button type="button" class="text-btn" data-clear>第2希望を取り消す</button></p>' : '');
      panel.innerHTML = html;
      if (focusDate) focusCalendarControl($('.dp__day[tabindex="0"]', panel));
    }

    function focusCalendarControl(control) {
      if (!control) return;
      focusEl(control);
      control.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }

    function focusDateButton(button) {
      var previous = $('.dp__day[tabindex="0"]', panel);
      if (previous) previous.tabIndex = -1;
      button.tabIndex = 0;
      focusCalendarControl(button);
    }

    function open() {
      root.dispatchEvent(new CustomEvent('calendaropen', { bubbles: true, detail: name }));
      state.open = true;
      var selected = parseYmd(state.value);
      var base = today();
      setView(selected && !closedReason(selected, base) ? selected : selectableFrom(addDays(base, 1), 1, base));
      panel.hidden = false; trigger.setAttribute('aria-expanded', 'true');
      draw();
      focusCalendarControl($('.dp__day[tabindex="0"]', panel));
    }
    function close(returnFocus) {
      state.open = false; panel.hidden = true; trigger.setAttribute('aria-expanded', 'false');
      if (returnFocus) focusCalendarControl(trigger);
    }
    function setValue(s, silent) {
      state.value = s || ''; hidden.value = state.value;
      var val = $('.dp__value', trigger);
      val.textContent = state.value ? formatDateJa(state.value) : '日付を選ぶ';
      val.classList.toggle('is-empty', !state.value);
      if (!silent) root.dispatchEvent(new CustomEvent('datechange', { bubbles: true }));
    }

    trigger.addEventListener('click', function () { if (state.open) close(false); else open(); });
    root.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !root.contains(e.relatedTarget)) close(false);
    });
    panel.addEventListener('click', function (e) {
      var nav = e.target.closest('[data-nav]'), day = e.target.closest('[data-date]'), clr = e.target.closest('[data-clear]');
      if (nav && !nav.disabled) {
        var dirn = +nav.getAttribute('data-nav');
        state.view = civilDate(state.view.getUTCFullYear(), state.view.getUTCMonth() + dirn, 1);
        draw();
        var again = $('[data-nav="' + dirn + '"]', panel);
        announce($('.dp__month', panel).textContent);
        focusCalendarControl(again && !again.disabled ? again : $('.dp__nav:not([disabled])', panel));
      } else if (day && !day.disabled) {
        var date = day.getAttribute('data-date');
        if (closedReason(parseYmd(date))) { open(); announce('日付が変わりました。選べる日をお選びください。'); return; }
        setValue(date); close(true);
      } else if (clr) {
        $('#f-time2').value = '';
        setValue(''); close(true);
      }
    });
    // 矢印キーで選べる日を移動
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.open) { e.preventDefault(); close(true); return; }
      var cur = e.target.closest && e.target.closest('[data-date]');
      var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (!cur || !step) return;
      e.preventDefault();
      var current = parseYmd(cur.getAttribute('data-date'));
      var d = selectableFrom(addDays(current, step), Math.sign(step), today());
      if (!d) return;
      var button = $('[data-date="' + ymd(d) + '"]:not([disabled])', panel);
      if (button) focusDateButton(button);
      else { setView(d); draw(ymd(d)); }
    });

    return { name: name, get value() { return state.value; }, set: setValue, close: close, trigger: trigger,
      reset: function () { setValue('', true); close(false); } };
  }

  /* ---------------------------------------------------------
     13. 予約フォーム
  --------------------------------------------------------- */
  var triedSubmit = false;

  function initBookingForm() {
    $$('[data-datepicker]').forEach(function (root) { var p = createDatePicker(root); pickers[p.name] = p; });
    ['f-time1', 'f-time2'].forEach(function (id, i) {
      var sel = $('#' + id);
      sel.appendChild(el('option', { value: '', text: i === 0 ? '時間帯を選ぶ' : '時間帯を選ぶ（任意）' }));
      TIME_SLOTS.forEach(function (t) { sel.appendChild(el('option', { value: t, text: t + '〜' })); });
    });
    var memo = $('#f-memo');
    memo.addEventListener('input', function () { $('#memo-count').textContent = memo.value.length; });

    var form = $('#booking-form');
    form.addEventListener('submit', onSubmit);
    form.addEventListener('calendaropen', function (e) {
      Object.keys(pickers).forEach(function (name) {
        if (name !== e.detail) pickers[name].close(false);
      });
    });
    // 一度送信を試みた後は、入力のたびにエラー表示を更新
    form.addEventListener('input', function () { if (triedSubmit) showErrors(validate(collect()), false); });
    form.addEventListener('change', function () { if (triedSubmit) showErrors(validate(collect()), false); });
    form.addEventListener('datechange', function () { if (triedSubmit) showErrors(validate(collect()), false); });

    $('#form-unconnected').hidden = FORM_CONNECTED;
    $('#booking-back').addEventListener('click', function () {
      var target = routeState.previous === 'result' && quizComplete() ? 'result' : '';
      goBackTo(target);
    });
  }

  function prepareBooking() {
    var chip = $('#booking-result-chip'), wrap = $('#attach-wrap');
    if (quizComplete()) {
      chip.innerHTML = '<span>ご相談カルテ</span><b>作成済み</b>';
      chip.hidden = false; wrap.hidden = false;
      $('#attach-detail').textContent = '添える内容：' + resultSummaryText();
    } else { chip.hidden = true; wrap.hidden = true; }
  }

  function toHalf(s) { return String(s || '').replace(/[０-９Ａ-Ｚａ-ｚ＠．＿－＋]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }); }
  function normalizeTel(s) {
    return toHalf(s).replace(/[\s\-‐‑‒–—―ー−()（）.]/g, '')
      .replace(/^\+810?(?=[1-9]\d{8,9}$)/, '0');
  }

  function validEmail(s) {
    var parts = s.split('@');
    if (parts.length !== 2 || parts[0].length > 64) return false;
    return /^[a-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+\/=?^_`{|}~-]+)*$/i.test(parts[0]) &&
      /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,58}[a-z0-9])$/i.test(parts[1]);
  }

  function collect() {
    var f = $('#booking-form');
    var styleEl = $('input[name="style"]:checked', f);
    return {
      name: f.elements.name.value.trim(),
      tel: normalizeTel(f.elements.tel.value),
      telRaw: f.elements.tel.value.trim(),
      email: toHalf(f.elements.email.value).trim(),
      date1: pickers.date1.value, time1: f.elements.time1.value,
      date2: pickers.date2.value, time2: f.elements.time2.value,
      style: styleEl ? styleEl.value : '来店',
      memo: f.elements.memo.value.trim(),
      attach: quizComplete() && f.elements.attach.checked,
      consent: f.elements.consent.checked
    };
  }

  function validateDate(s, base) {
    var d = parseYmd(s);
    if (!d) return '日付をお選びください。';
    var reason = closedReason(d, base);
    return reason ? 'この日は選べません（' + reason + '）。別の日付をお選びください。' : '';
  }

  /** @returns {Array<{field:string, msg:string}>} */
  function validate(d) {
    var errs = [], base = today();
    if (!d.name) errs.push({ field: 'name', msg: 'お名前を入力してください。' });
    else if (d.name.length > 50) errs.push({ field: 'name', msg: 'お名前は50文字以内で入力してください。' });

    // 携帯・IP電話など（050/060/070/080/090/0800）は11桁、固定電話・0120は10桁
    var telOk = /^0[5-9]0/.test(d.tel) ? /^0[5-9]0\d{8}$/.test(d.tel) : /^0[1-9]\d{8}$/.test(d.tel);
    var emailOk = validEmail(d.email || '');
    if (!d.telRaw && !d.email) errs.push({ field: 'tel', msg: '電話番号かメールアドレスのどちらかを入力してください。' });
    if (d.telRaw && !telOk) errs.push({ field: 'tel', msg: '電話番号は、0から始まる10〜11桁で入力してください（例：090-1234-5678）。' });
    if (d.email && !emailOk) errs.push({ field: 'email', msg: 'メールアドレスの形式をご確認ください（例：hanako@example.com）。' });

    if (!d.date1) errs.push({ field: 'date1', msg: '第1希望の日付をお選びください。' });
    else { var e1 = validateDate(d.date1, base); if (e1) errs.push({ field: 'date1', msg: e1 }); }
    if (!TIME_SLOTS.includes(d.time1)) errs.push({ field: 'time1', msg: '第1希望の時間帯をお選びください。' });

    if (d.date2 || d.time2) {
      if (!d.date2) errs.push({ field: 'date2', msg: '第2希望の日付をお選びください（時間帯だけが選ばれています）。' });
      else { var e2 = validateDate(d.date2, base); if (e2) errs.push({ field: 'date2', msg: e2 }); }
      if (!TIME_SLOTS.includes(d.time2)) errs.push({ field: 'time2', msg: '第2希望の時間帯をお選びください。' });
      if (d.date2 && d.time2 && d.date2 === d.date1 && d.time2 === d.time1) errs.push({ field: 'time2', msg: '第2希望は、第1希望と異なる日時をお選びください。' });
    }
    if (!d.consent) errs.push({ field: 'consent', msg: '個人情報の取り扱いへの同意が必要です。' });
    return errs;
  }

  var FIELD_CONTROL = {
    name: function () { return $('#f-name'); }, tel: function () { return $('#f-tel'); }, email: function () { return $('#f-email'); },
    date1: function () { return pickers.date1.trigger; }, time1: function () { return $('#f-time1'); },
    date2: function () { return pickers.date2.trigger; }, time2: function () { return $('#f-time2'); },
    consent: function () { return $('#f-consent'); }
  };

  function showErrors(errs, withSummary) {
    Object.keys(FIELD_CONTROL).forEach(function (k) {
      var p = $('#err-' + k); p.hidden = true; p.textContent = '';
      FIELD_CONTROL[k]().removeAttribute('aria-invalid');
    });
    var seen = {};
    errs.forEach(function (e) {
      if (seen[e.field]) return; seen[e.field] = true;
      var p = $('#err-' + e.field); p.textContent = e.msg; p.hidden = false;
      FIELD_CONTROL[e.field]().setAttribute('aria-invalid', 'true');
    });
    var box = $('#error-summary');
    if (!errs.length) { box.hidden = true; box.innerHTML = ''; return; }
    if (withSummary || !box.hidden) {
      box.innerHTML = '';
      box.appendChild(el('b', { text: '入力内容をご確認ください（' + Object.keys(seen).length + '件）' }));
      var ul = el('ul');
      var listed = {};
      errs.forEach(function (e) {
        if (listed[e.field]) return; listed[e.field] = true;
        var a = el('a', { href: '#', text: e.msg });
        a.addEventListener('click', function (ev) { ev.preventDefault(); var c = FIELD_CONTROL[e.field](); c.scrollIntoView({ block: 'center' }); focusEl(c); });
        ul.appendChild(el('li', {}, [a]));
      });
      box.appendChild(ul);
      box.hidden = false;
    }
  }

  /**
   * 予約内容の送信。
   * 未接続（FORM_CONNECTED = false）の間は、どこにも送信せずに完了画面へ進みます。
   * 個人情報を含むため、payload を console などに出力しないでください。
   */
  function submitBooking(payload) {
    // TODO: connect form service (Formspree / Google Forms / LINE公式 / kintone etc.)
    //   例) return fetch('https://formspree.io/f/XXXXXXXX', {
    //         method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    //         body: JSON.stringify(payload)
    //       }).then(function (r) { if (!r.ok) throw new Error('send failed'); });
    //   接続後は、下の仮処理を送信処理に置き換え、FORM_CONNECTED を true にしてください。

    return FORM_CONNECTED ? Promise.reject(new Error('Form service is not configured')) : Promise.resolve();
  }

  function onSubmit(e) {
    e.preventDefault();
    triedSubmit = true;
    var btn = $('#booking-submit');
    if (btn.disabled) return;
    var data = collect();
    var errs = validate(data);
    showErrors(errs, true);
    if (errs.length) {
      var box = $('#error-summary');
      box.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
      focusEl(box);
      return;
    }
    var payload = {
      name: data.name, tel: data.tel, email: data.email,
      first_choice: { date: data.date1, time: data.time1 },
      second_choice: data.date2 ? { date: data.date2, time: data.time2 } : null,
      style: data.style, memo: data.memo,
      karte: data.attach ? resultSummaryText() : '',
      submitted_at: new Date().toISOString()
    };
    btn.disabled = true;
    submitBooking(payload).then(function () {
      lastBooking = payload;
      resetBookingForm();
      if (parseHash().name === 'booking') go('done');
    }).catch(function () {
      var box = $('#error-summary');
      box.innerHTML = '';
      box.appendChild(el('b', { text: '送信できませんでした' }));
      box.appendChild(el('p', { text: '通信状況をご確認のうえ、もう一度お試しください。お急ぎの場合はお電話（0120-998-118）でも承ります。' }));
      box.hidden = false;
      if (parseHash().name === 'booking') {
        box.scrollIntoView({ block: 'start' });
        focusEl(box);
      }
    }).then(function () { btn.disabled = false; });
  }

  function resetBookingForm() {
    $('#booking-form').reset();
    pickers.date1.reset(); pickers.date2.reset();
    $('#memo-count').textContent = '0';
    triedSubmit = false;
    showErrors([], false);
  }

  /* ---------------------------------------------------------
     14. 完了画面（ユーザー入力は textContent でのみ表示）
  --------------------------------------------------------- */
  function accessCardHtml() {
    return '<p class="access__en">LOUNGE / ACCESS</p><h3 class="access__name">東京下町不動産 ラウンジ</h3><dl class="info">' +
      '<div><dt>住所</dt><dd>〒110-0005<br><span class="nowrap">東京都台東区上野6丁目1-1</span> <span class="nowrap">小西本店ビル3階（受付）</span></dd></div>' +
      '<div><dt>最寄り駅</dt><dd class="stations"><span>仲御徒町駅 徒歩1分</span><span>御徒町駅 徒歩3分</span><span>上野御徒町駅 徒歩3分</span></dd></div>' +
      '<div><dt>営業時間</dt><dd>10:00〜19:00<br><span class="closed">定休日：火曜・水曜・年末年始</span></dd></div></dl>' +
      '<a class="btn btn--ghost" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('東京都台東区上野6丁目1-1 小西本店ビル') + '" target="_blank" rel="noopener">' + icon('pin') + '<span>Googleマップで開く</span><span class="sr-only">（新しいタブで開きます）</span></a>';
  }

  function sectionHead(label, title, id) {
    return '<header class="r-head"><p class="eyebrow">＼ ' + label + ' ／</p><h2 class="r-title"' + (id ? ' id="' + id + '"' : '') + '>' + title + '</h2></header>';
  }

  function renderDone() {
    var b = lastBooking, body = $('#done-body');
    var online = b.style === 'オンライン';
    body.innerHTML = '';
    body.appendChild(el('section', { class: 'rcard paper done-card' }, [
      el('div', { class: 'rcard__band', html: '<p><b>受付票</b><span>RECEIVED</span></p>' }),
      el('div', { class: 'rcard__body' }, [
        el('span', { class: 'hanko hanko--round' + (reduceMotion ? '' : ' is-stamp'), 'aria-hidden': 'true', html: '<span>受付</span>' }),
        el('h1', { class: 'done-card__title', id: 'done-title', tabindex: '-1', html: 'ご予約リクエストを<br>受け付けました' }),
        el('p', { class: 'done-card__text', text: 'ありがとうございます。担当者が内容を確認し、折り返しご連絡いたします。' }),
        el('p', { class: 'done-card__note', text: '※担当者からのご連絡をもって、ご予約の確定となります。' })
      ])
    ]));
    if (!FORM_CONNECTED) {
      // 公開前の確認用。フォーム接続後（FORM_CONNECTED = true）は表示されません。
      body.appendChild(el('p', { class: 'placeholder form-notice', html: '<span class="placeholder__tag">要差し替え</span><span>【フォーム送信先が未接続：この内容はまだ店舗に送信されていません】</span>' }));
    }

    var steps = el('ol', { class: 'next-steps' }, [
      el('li', { html: '<span class="next-steps__num" aria-hidden="true">01</span><div><b>担当者から確認のご連絡</b><p>ご入力いただいた電話番号またはメールアドレス宛てに、日程確認のご連絡を差し上げます。</p><p class="placeholder"><span class="placeholder__tag">要差し替え</span><span>【ご連絡までの目安：例）◯営業日以内】</span></p></div>' }),
      el('li', { html: '<span class="next-steps__num" aria-hidden="true">02</span><div><b>日時が決まり、ご予約確定</b><p>ご希望の日時が難しい場合は、別の候補をご相談させてください。</p></div>' }),
      el('li', { html: '<span class="next-steps__num" aria-hidden="true">03</span><div>' + (online
        ? '<b>当日はオンラインで</b><p>参加方法は、担当者からのご連絡の際にご案内します。</p>'
        : '<b>ご来店</b><p>ご予約の日時に、小西本店ビル3階の受付までお越しください。ラウンジでゆっくりお話を伺います。</p>') + '</div>' })
    ]);
    body.appendChild(el('section', { class: 'r-section', html: sectionHead('このあとの流れ', online ? 'ご相談まで、3つのステップ' : 'ご来店まで、3つのステップ') }, []));
    body.lastChild.appendChild(steps);

    var rows = [
      ['お名前', b.name + ' 様'],
      ['ご連絡先', [b.tel, b.email].filter(Boolean).join('\n')],
      ['第1希望', formatDateJa(b.first_choice.date) + ' ' + b.first_choice.time + '〜'],
      ['第2希望', b.second_choice ? formatDateJa(b.second_choice.date) + ' ' + b.second_choice.time + '〜' : '（なし）'],
      ['ご相談方法', online ? 'オンライン' : 'ラウンジに来店']
    ];
    if (b.memo) rows.push(['ご相談メモ', b.memo]);
    if (b.karte) rows.push(['ご相談カルテ', b.karte]);
    var dl = el('dl', { class: 'summary paper' });
    rows.forEach(function (r) { dl.appendChild(el('div', {}, [el('dt', { text: r[0] }), el('dd', { text: r[1] })])); });
    body.appendChild(el('section', { class: 'r-section', html: sectionHead('控え', 'ご入力いただいた内容') }));
    body.lastChild.appendChild(dl);

    if (!online) body.appendChild(el('section', { class: 'r-section' }, [el('div', { class: 'access access--solo paper', html: '<div class="access__body">' + accessCardHtml() + '</div>' })]));

    body.appendChild(el('section', { class: 'alt-contact', html:
      '<h2 class="alt-contact__title">日時の変更・お急ぎの場合はお電話で</h2>' +
      '<div class="alt-contact__btns">' +
        '<a class="btn btn--ghost btn--telrow" href="tel:0120998118">' + icon('phone') + '<span>フリーダイヤル <b>0120-998-118</b></span></a>' +
        '<a class="btn btn--ghost btn--telrow" href="tel:0358123553">' + icon('phone') + '<span>TEL <b>03-5812-3553</b></span></a>' +
      '</div>' +
      '<p class="note">受付 10:00〜19:00（火曜・水曜・年末年始 定休）</p>' }));

    body.appendChild(el('p', { class: 'r-foot', html: '<button type="button" class="text-btn" data-action="home">トップへ戻る</button>' }));
  }

  /* ---------------------------------------------------------
     15. 追従CTA（モバイルのLP＝診断開始／結果画面＝予約）
  --------------------------------------------------------- */
  var desktopLayout = window.matchMedia('(min-width: 768px)');
  function updateSticky() {
    var bar = $('#sticky-cta');
    var screen = document.body.dataset.screen;
    var show = false;
    if (!desktopLayout.matches && (screen === 'home' || screen === 'result')) {
      var top = $('.site-header').getBoundingClientRect().bottom;
      var bottom = window.innerHeight;
      var barTop = bottom - bar.offsetHeight;
      var focused = document.activeElement;
      var focusBox = focused && !bar.contains(focused) && focused.matches(':focus-visible')
        ? focused.getBoundingClientRect() : null;
      if (screen === 'home') {
        var final = $('#final-cta').getBoundingClientRect();
        show = $('#hero-q').getBoundingClientRect().bottom <= top
          && final.top >= barTop;
      } else if (!$('#result-body').hidden) {
        // 結果画面：ページ内の予約ボタンが見えていない間だけ表示
        show = !$$('#result-body [data-action="book"]').some(function (btn) {
          var r = btn.getBoundingClientRect();
          return r.bottom > top && r.top < bottom;
        });
      }
      // Keep a keyboard-focused CTA available while the user is on it.
      show = (bar.contains(focused) && focused.matches(':focus-visible')) || (show && !(focusBox && focusBox.bottom > barTop));
    }
    bar.classList.toggle('is-visible', show);
    bar.setAttribute('aria-hidden', show ? 'false' : 'true');
    $$('button, a', bar).forEach(function (btn) { btn.tabIndex = show ? 0 : -1; });
  }
  function initSticky() {
    var frame;
    function scheduleUpdate() {
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = null;
        updateSticky();
      });
    }
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    document.addEventListener('focusin', scheduleUpdate);
    document.addEventListener('focusout', scheduleUpdate);
    document.addEventListener('toggle', scheduleUpdate, true);
    if (window.ResizeObserver) new ResizeObserver(scheduleUpdate).observe($('#main'));
  }

  /* ---------------------------------------------------------
     16. 全体のイベント
  --------------------------------------------------------- */
  function initGlobal() {
    $$('[data-qcount]').forEach(function (n) { n.textContent = N; });

    document.addEventListener('click', function (e) {
      if (e.target.closest('.skip-link')) {
        e.preventDefault();
        var main = $('#main');
        main.scrollIntoView({ behavior: 'instant' });
        focusEl(main);
        return;
      }
      var booking = e.target.closest('a[href="#booking"]');
      if (booking && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        e.preventDefault(); go('booking'); return;
      }

      var nav = e.target.closest('[data-nav="home"]');
      if (nav) { e.preventDefault(); if (parseHash().name === 'home') window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); else go(''); return; }

      var act = e.target.closest('[data-action]');
      if (!act) return;
      var a = act.getAttribute('data-action');
      if (a === 'start') { var f = firstUnanswered(); go(f > N ? 'result' : 'q/' + f); }
      else if (a === 'book') {
        var style = act.getAttribute('data-style');
        if (style) $$('input[name="style"]').forEach(function (r) { r.checked = r.value === style; });
        go('booking');
      }
      else if (a === 'home') go('');
      else if (a === 'redo') {
        answers = {};
        saveAnswers();
        resetBookingForm();
        lastBooking = null;
        $('#done-body').textContent = '';
        quizRun += 1;
        try { sessionStorage.setItem(STORAGE_KEY + '-run', String(quizRun)); } catch (e) { /* 保存不可 */ }
        writeRoute('q/1', 'replaceState', { previous: null, depth: routeState.depth, quizRun: quizRun });
        render('forward');
      }
    });

    $('#quiz-back').addEventListener('click', function () {
      var r = parseHash();
      if (r.name !== 'quiz') return;
      goBackTo(r.n <= 1 ? '' : 'q/' + (r.n - 1));
    });

    window.addEventListener('popstate', onHistoryChange);
    window.addEventListener('hashchange', onHistoryChange);
  }

  /* ---------------------------------------------------------
     16b. スクロール出現（[data-reveal]）
     最初のスクロールが起きるまでは何も隠さない。
     → JS無効・印刷・全画面キャプチャでも内容が欠けず、レイアウトも動かない。
  --------------------------------------------------------- */
  function initReveal() {
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    var armed = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    function arm() {
      if (armed || document.body.dataset.screen !== 'home') return;
      armed = true;
      window.removeEventListener('scroll', arm);
      var limit = window.innerHeight * 1.15;
      $$('[data-reveal]').forEach(function (node) {
        var r = node.getBoundingClientRect();
        if (r.top < limit) return;            // すでに見えている／すぐ見える要素は触らない
        var sibs = node.parentNode ? $$(':scope > [data-reveal]', node.parentNode) : [node];
        node.style.setProperty('--reveal-delay', Math.min(sibs.indexOf(node), 4) * 80 + 'ms');
        node.classList.add('will-reveal');
        io.observe(node);
      });
    }
    window.addEventListener('scroll', arm, { passive: true });
  }

  /* ---------------------------------------------------------
     17. 起動
  --------------------------------------------------------- */
  function init() {
    initGlobal();
    initQuizChrome();
    initBookingForm();
    initQuizHover();
    initSticky();
    initReveal();
    history.scrollRestoration = 'manual';
    // トップを開いたとき（再訪・再読み込み）は、前回の回答を残さず最初から始める。
    // 質問の途中で再読み込みした場合（#q/3 など）は、続きから再開できるよう回答を残す。
    if (parseHash().name === 'home') { answers = {}; saveAnswers(); }
    writeRoute(parseHash().key, 'replaceState', history.state || { previous: null, depth: 0, quizRun: quizRun });
    render('forward');
  }

  // テスト・確認用に純粋ロジックを公開
  window.LoanShindan = {
    QUESTIONS: QUESTIONS, buildKarte: buildKarte, karteSummaryText: karteSummaryText, toggleMulti: toggleMulti,
    closedReason: closedReason, validate: validate, normalizeTel: normalizeTel, ymd: ymd, parseYmd: parseYmd
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
