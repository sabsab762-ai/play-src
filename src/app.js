/* =====================================================================
   app · 김카마 놀이터 8종 화면
   ===================================================================== */
(function () {
  'use strict';

  var K = window.K;
  var esc = K.esc, $ = K.$, $$ = K.$$;
  var SC = window.SajuCore, QC = window.QuizCore, DC = window.DailyCore, TC = window.TarotCore;
  var CC = window.ChemiCore, BC = window.BalanceCore, AC = window.AnimalCore, MC = window.DreamCore;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function dateLabel(d) {
    if (!d) return '';
    return d.y + '.' + pad2(d.m) + '.' + pad2(d.d);
  }

  /* ---------------- 공통 조각 ---------------- */
  function head(m) {
    return '<div class="view-head">' +
      '<a class="back" href="#/" data-back aria-label="목록으로">←</a>' +
      '<div class="tt"><h2>' + m.emoji + ' ' + esc(m.name) + '</h2><p class="sub">' + esc(m.desc) + '</p></div>' +
      '<span class="accent" style="background:' + m.accent + '"></span>' +
      '</div>';
  }

  function cardBase(m, extra) {
    var o = {
      kicker: '김카마 놀이터 · ' + m.name,
      accent: m.accent,
      accent2: m.accent2 || m.accent,
      link: 'kimkamatune.github.io/play/#' + m.id,
      note: '재미로 보는 콘텐츠',
      cta: '너도 해보기 →'
    };
    for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k];
    return o;
  }

  function actionsHtml() {
    return '<div class="actions">' +
      '<button class="btn btn-primary wide" type="button" data-act="png">📸 결과 이미지 저장</button>' +
      '<button class="btn btn-line" type="button" data-act="text">결과 복사</button>' +
      '</div>' + K.linkRow({});
  }

  function bindActions(root, opts) {
    var png = $('[data-act="png"]', root);
    if (png) png.addEventListener('click', function () {
      var card = typeof opts.card === 'function' ? opts.card() : opts.card;
      K.exportCard(card, typeof opts.shareText === 'function' ? opts.shareText() : opts.shareText);
    });
    var txt = $('[data-act="text"]', root);
    if (txt) txt.addEventListener('click', function () {
      K.copy(typeof opts.text === 'function' ? opts.text() : opts.text, txt, '결과를 복사했어요!');
    });
    K.bindLinkRow(root, {
      hash: opts.hash,
      title: opts.title,
      text: typeof opts.shareText === 'function' ? opts.shareText() : opts.shareText
    });
  }

  function scoreRing(pct, label, color) {
    return '<div class="score-ring" style="--p:' + K.clamp(pct, 0, 100) + '%;--c:' + (color || '#6C4CF1') + '">' +
      '<div class="in"><b>' + pct + '%</b><span>' + esc(label) + '</span></div></div>';
  }

  function barRow(label, pct, color, valueText) {
    return '<div class="bar-row"><span class="lb">' + esc(label) + '</span>' +
      '<span class="tr"><i style="width:' + K.clamp(pct, 0, 100) + '%;background:' + color + '"></i></span>' +
      '<span class="vl">' + esc(valueText == null ? pct + '%' : valueText) + '</span></div>';
  }

  /* ---------------- 문제 풀이 공통 러너 ---------------- */
  function startFlow(host, data, onDone) {
    var idx = 0;
    var answers = [];
    function draw() {
      var q = data.questions[idx];
      var total = data.questions.length;
      var opts = q.opts.map(function (o, i) {
        var sel = answers[idx] === i ? ' sel' : '';
        return '<button class="opt' + sel + '" type="button" data-i="' + i + '">' +
          '<b>' + 'ABCDE'.charAt(i) + '</b><span>' + esc(o.label) + '</span>' +
          (answers[idx] === i ? '<span class="chk">✓</span>' : '') + '</button>';
      }).join('');
      host.innerHTML = '<section class="panel">' +
        '<div class="q-num"><span>Q' + (idx + 1) + '</span><span>' + (idx + 1) + ' / ' + total + '</span></div>' +
        '<div class="q-pbar"><i style="width:' + Math.round(idx / total * 100) + '%"></i></div>' +
        '<p class="q-text">' + esc(q.q) + '</p>' +
        '<div>' + opts + '</div>' +
        (idx > 0 ? '<div class="actions" style="margin-top:10px"><button class="btn btn-sm btn-line" type="button" data-prev>← 이전 질문</button></div>' : '') +
        '</section>';
      $$('[data-i]', host).forEach(function (btn) {
        btn.addEventListener('click', function () {
          answers[idx] = Number(btn.getAttribute('data-i'));
          if (idx < total - 1) { idx++; draw(); }
          else {
            var out = [];
            for (var i = 0; i < total; i++) out.push(answers[i]);
            onDone(out);
          }
        });
      });
      var prev = $('[data-prev]', host);
      if (prev) prev.addEventListener('click', function () { if (idx > 0) { idx--; draw(); } });
      var y = host.getBoundingClientRect().top + window.pageYOffset - 120;
      window.scrollTo(0, Math.max(0, y));
    }
    draw();
  }

  /* =================================================================
     1 · 🔮 사주 자판기
     ================================================================= */
  var sajuMachine = {
    id: 'saju', emoji: '🔮', name: '사주 자판기', accent: '#6C4CF1', accent2: '#A78BFF',
    desc: '생년월일로 사주팔자·오행·오늘 운',
    render: function (root) {
      root.innerHTML = head(sajuMachine) +
        '<section class="panel">' +
        '<h3>🀄 내 정보 <span style="font-weight:700;color:#9C9AA8;font-size:11px">양력 기준</span></h3>' +
        '<p class="psub">이름은 결과 카드에만 쓰입니다. 아무것도 저장되지 않아요.</p>' +
        '<div class="field"><label for="sj-name">이름 · 닉네임 <span class="hint">(선택)</span></label>' +
        '<input id="sj-name" type="text" maxlength="16" placeholder="예: 카마" autocomplete="off"></div>' +
        '<div class="field"><label for="sj-date">생년월일</label>' +
        '<input id="sj-date" type="date" min="1900-01-01" max="2100-12-31"></div>' +
        '<div class="row2"><div class="field"><label for="sj-hour">태어난 시 <span class="hint">(모르면 그대로)</span></label>' +
        '<select id="sj-hour">' + hourOptions() + '</select></div>' +
        '<div class="field"><label>성별</label><div class="chips" id="sj-gender" style="margin-top:0">' +
        '<button class="chip on" type="button" data-g="m">남성</button>' +
        '<button class="chip" type="button" data-g="f">여성</button></div></div></div>' +
        '<div class="actions"><button class="btn btn-primary" type="button" id="sj-run" style="background:' + sajuMachine.accent + '">🔮 사주 보기</button></div>' +
        '<p class="foot" style="text-align:left;margin-top:10px">태양 황경으로 계산한 24절기와 60갑자 기준입니다. 진태양시 보정은 넣지 않았어요.</p>' +
        '</section>' +
        '<div id="sj-out"></div>';

      var state = { gender: 'm' };
      $$('#sj-gender [data-g]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          state.gender = b.getAttribute('data-g');
          $$('#sj-gender [data-g]', root).forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
        });
      });

      $('#sj-run', root).addEventListener('click', function () {
        var v = $('#sj-date', root).value;
        var mm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
        if (!mm) { K.toast('생년월일을 먼저 골라 주세요.'); $('#sj-date', root).focus(); return; }
        var hour = $('#sj-hour', root).value;
        var r = SC.buildSaju({
          name: $('#sj-name', root).value,
          y: +mm[1], m: +mm[2], d: +mm[3],
          hour: hour === '' ? null : +hour,
          gender: state.gender
        }, new Date());
        paintSaju(root, r);
      });
    }
  };

  function hourOptions() {
    var out = ['<option value="">모름 (시주 없이)</option>'];
    for (var b = 0; b < 12; b++) {
      var v = b === 0 ? 0 : b * 2 - 1;
      out.push('<option value="' + v + '">' + esc(SC.hourLabel(b)) + '</option>');
    }
    return out.join('');
  }

  function paintSaju(root, r) {
    var m = sajuMachine;
    var dm = r.dayMaster;
    var elemColors = ['#2E8B57', '#E5484D', '#C08A2E', '#7C8494', '#2F6FED'];
    var bars = '';
    for (var i = 0; i < 5; i++) {
      bars += barRow(r.elementNames[i] + ' ' + r.counts[i], r.percents[i], elemColors[i], r.percents[i] + '%');
    }
    var names = [['년', r.names.year], ['월', r.names.month], ['일', r.names.day], ['시', r.names.hour || '?']];
    var pils = [['년주', r.pillars.year], ['월주', r.pillars.month], ['일주', r.pillars.day], ['시주', r.pillars.hour]];
    var elemIdx = { '목': 0, '화': 1, '토': 2, '금': 3, '수': 4 };
    var stemElem = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
    var brElem = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

    var pillarHtml = '<div class="pillars">' + pils.map(function (p) {
      var label = p[0], pd = p[1];
      if (!pd) {
        return '<div class="pil"><div class="pl">' + label + '</div><div class="ch" style="color:#C9C9D6">?</div>' +
          '<div class="hj">모름</div></div>';
      }
      return '<div class="pil"><div class="pl">' + label + '</div>' +
        '<div class="ch e' + stemElem[pd.stem] + '">' + esc(SC.STEM[pd.stem]) + '</div>' +
        '<div class="hj">' + esc(SC.STEM_H[pd.stem]) + ' · ' + r.elementNames[stemElem[pd.stem]] + '</div>' +
        '<div class="ch e' + brElem[pd.branch] + '" style="margin-top:5px">' + esc(SC.BRANCH[pd.branch]) + '</div>' +
        '<div class="hj">' + esc(SC.BRANCH_H[pd.branch]) + ' · ' + r.elementNames[brElem[pd.branch]] + '</div></div>';
    }).join('') + '</div>';

    var nm = (r.input.name || '').trim();
    var out = $('#sj-out', root);
    out.innerHTML = '<section class="panel">' +
      '<div class="res-hero"><div class="em">' + '\uD83D\uDD2E' + '</div>' +
      '<div class="nm">' + esc(nm ? nm + '님의 사주' : '내 사주') + '</div>' +
      '<div class="tg">' + esc(r.zodiac) + '띠 · ' + r.input.y + '.' + pad2(r.input.m) + '.' + pad2(r.input.d) +
      (r.unknownHour ? ' · 시 모름' : ' · ' + esc(SC.hourLabel(SC.hourBranchOf(r.input.hour)))) + '</div></div>' +
      '<div style="margin-top:14px">' + pillarHtml + '</div>' +
      '<div class="blk"><h4>일간 · 나를 뜻하는 글자</h4>' +
      '<p><b>' + esc(dm.stem) + esc(dm.elem) + '</b> · ' + esc(dm.title) + ' <span style="color:#9C9AA8">(' + esc(r.strength.label) + ')</span></p>' +
      '<p style="margin-top:6px">' + esc(dm.text) + '</p>' +
      '<div class="tagline">' + dm.keywords.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div></div>' +
      '<div class="blk"><h4>오행 분포</h4><div class="bars">' + bars + '</div>' +
      '<p style="margin-top:8px">가장 두터운 기운은 <b>' + r.strongest.name + ' ' + r.strongest.pct + '%</b>, 가장 얇은 기운은 <b>' + r.weakest.name + ' ' + r.weakest.pct + '%</b>입니다.</p></div>' +
      '<div class="blk"><h4>오늘 · 올해</h4>' +
      '<p><b>오늘</b> ' + esc(r.today.ganzhi) + '일 · ' + esc(r.today.keyword) + ' — ' + esc(r.today.line) + '</p>' +
      '<p style="margin-top:6px"><b>' + r.yearLuck.year + '년</b> ' + esc(r.yearLuck.ganzhi) + ' · ' + esc(r.yearLuck.keyword) + ' — ' + esc(r.yearLuck.line) + '</p></div>' +
      '<div class="blk"><h4>재물 · 연애 · 직업</h4>' +
      '<p><b>💰 재물</b> ' + esc(r.points.money) + '</p>' +
      '<p style="margin-top:6px"><b>💕 연애</b> ' + esc(r.points.love) + '</p>' +
      '<p style="margin-top:6px"><b>💼 직업</b> ' + esc(r.points.work) + '</p></div>' +
      '<div class="blk"><h4>🍀 개운 팁</h4><p>' + r.luck.map(esc).join('<br>') + '</p></div>' +
      '<div class="blk"><h4>주의점</h4><p>' + esc(dm.care) + '</p></div>' +
      actionsHtml() +
      '</section>';

    var shareText = '🔮 ' + (nm ? nm + '님' : '내') + ' 사주 맛보기\n' +
      '일간 ' + dm.stem + dm.elem + ' · ' + dm.title + '\n' +
      '오행 ' + r.elementNames.map(function (n, i) { return n + r.counts[i]; }).join(' ') + '\n' +
      '오늘의 키: ' + r.today.keyword + '\n' +
      '너도 해봐 👉 ' + K.urlOf('#saju');

    bindActions(out, {
      hash: '#saju',
      title: '사주 자판기 · 김카마 놀이터',
      text: r.plain,
      shareText: function () { return shareText; },
      card: function () {
        return cardBase(sajuMachine, {
          emoji: '🔮',
          title: (nm ? nm + '님의 사주' : '내 사주'),
          subtitle: r.input.y + '.' + pad2(r.input.m) + '.' + pad2(r.input.d) + ' · ' + r.zodiac + '띠' + (r.unknownHour ? ' · 시 모름' : ''),
          badge: r.names.day + '일',
          filename: 'kimkama-saju.png',
          blocks: [
            { type: 'hero', label: '일간 · ' + r.strength.label, value: dm.stem + dm.elem, sub: dm.title },
            { type: 'kv', k: '사주팔자', v: r.names.year + ' ' + r.names.month + ' ' + r.names.day + (r.names.hour ? ' ' + r.names.hour : '') },
            { type: 'kv', k: '오행', v: r.elementNames.map(function (n, i) { return n + r.counts[i]; }).join(' ') },
            { type: 'score', items: [
              { k: '가장 강한 기운 ' + r.strongest.name, pct: r.strongest.pct, v: r.strongest.pct + '%', color: elemColors[r.strongest.idx] },
              { k: '가장 약한 기운 ' + r.weakest.name, pct: r.weakest.pct, v: r.weakest.pct + '%', color: elemColors[r.weakest.idx] }
            ] },
            { type: 'text', title: '오늘의 키', body: r.today.keyword + ' — ' + r.today.line, maxLines: 3 },
            { type: 'chips', items: dm.keywords }
          ]
        });
      }
    });

    var y = out.getBoundingClientRect().top + window.pageYOffset - 110;
    window.scrollTo(0, Math.max(0, y));
  }

  /* =================================================================
     2 · 🧠 심리테스트 자판기
     ================================================================= */
  var quizMachine = {
    id: 'quiz', emoji: '🧠', name: '심리테스트', accent: '#F2366E', accent2: '#FF8FA8',
    desc: '7문항으로 보는 내 성향 유형',
    render: function (root, params) {
      var themes = [
        { k: 'love', label: '💕 연애 스타일' },
        { k: 'money', label: '💰 부자 될 확률' },
        { k: 'work', label: '🧑‍💼 직장인 유형' },
        { k: 'sports', label: '🏟️ 승부 성향' }
      ];
      var pick = params.t && QC.THEMES[params.t] ? params.t : 'love';
      var st = { theme: pick, quiz: null, result: null };

      function intro() {
        var quiz = QC.buildQuiz({ theme: st.theme, count: 7 });
        st.quiz = quiz;
        $('#qz-body', root).innerHTML = '<section class="panel">' +
          '<div class="res-hero"><div class="em">' + quiz.emoji + '</div>' +
          '<div class="nm">' + esc(quiz.title) + '</div>' +
          '<div class="tg">' + esc(quiz.subtitle) + '</div>' +
          '<div class="tag-row" style="justify-content:center"><span>' + quiz.count + '문항</span><span>약 1분</span><span>결과 공유 가능</span></div></div>' +
          '<div class="actions"><button class="btn btn-primary" type="button" id="qz-start" style="background:' + quizMachine.accent + '">테스트 시작하기</button></div>' +
          '<p class="foot" style="margin-top:8px">정답은 없어요. 끌리는 쪽을 눌러주세요.</p>' +
          '</section>';
        $('#qz-start', root).addEventListener('click', function () {
          var data = {
            questions: quiz.questions.map(function (q) {
              return { q: q.q, opts: q.o.map(function (o) { return { label: o.t }; }) };
            })
          };
          startFlow($('#qz-body', root), data, function (answers) { show(answers); });
        });
      }

      function show(answers) {
        var res = QC.computeResult(st.quiz, answers);
        st.result = res;
        var t = res.type;
        var html = '<section class="panel">' +
          '<div class="res-hero"><div class="em">' + t.emoji + '</div>' +
          '<div class="nm">' + esc(t.name) + '</div>' +
          '<div class="tg">“' + esc(t.tag) + '”</div></div>' +
          scoreRing(res.pct, st.quiz.pctLabel, quizMachine.accent) +
          '<div class="blk"><h4>이런 사람이에요</h4><p>' + esc(t.desc) + '</p>' +
          '<div class="tagline">' + t.traits.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></div>' +
          '<div class="blk"><h4>조심할 점</h4><p>' + esc(t.caution) + '</p></div>' +
          '<div class="blk"><h4>잘 맞는 유형</h4><p>' + esc(t.match) + '</p></div>' +
          (st.quiz.note ? '<div class="blk"><p style="color:#83818F">' + esc(st.quiz.note) + '</p></div>' : '') +
          actionsHtml() +
          '<div class="actions"><button class="btn btn-line btn-sm" type="button" id="qz-again">다른 주제로 다시 하기</button></div>' +
          '</section>';
        $('#qz-body', root).innerHTML = html;

        var shareText = QC.shareText(st.quiz, res, K.urlOf('#quiz'));
        bindActions($('#qz-body', root), {
          hash: '#quiz',
          title: st.quiz.title + ' · 김카마 놀이터',
          text: shareText,
          shareText: function () { return shareText; },
          card: function () {
            return cardBase(quizMachine, {
              emoji: t.emoji,
              title: t.name,
              subtitle: st.quiz.title + ' · ' + st.quiz.count + '문항',
              badge: res.pct + '%',
              filename: 'kimkama-quiz.png',
              blocks: [
                { type: 'hero', label: st.quiz.pctLabel, value: res.pct + '%', sub: '“' + t.tag + '”' },
                { type: 'text', title: '이런 사람', body: t.desc, maxLines: 5 },
                { type: 'chips', items: t.traits }
              ]
            });
          }
        });
        $('#qz-again', root).addEventListener('click', function () { location.hash = '#quiz'; });
        window.scrollTo(0, 0);
      }

      root.innerHTML = head(quizMachine) +
        '<section class="panel"><h3>주제 고르기</h3><div class="chips" id="qz-themes">' +
        themes.map(function (t) { return '<button class="chip' + (t.k === st.theme ? ' on' : '') + '" type="button" data-theme="' + t.k + '">' + t.label + '</button>'; }).join('') +
        '</div></section>' +
        '<div id="qz-body"></div>';

      $$('#qz-themes [data-theme]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          st.theme = b.getAttribute('data-theme');
          $$('#qz-themes [data-theme]', root).forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          intro();
        });
      });
      intro();
    }
  };

  /* =================================================================
     3 · 🌅 일일 운세 자판기
     ================================================================= */
  var dailyMachine = {
    id: 'daily', emoji: '🌅', name: '오늘의 운세', accent: '#FF7A2F', accent2: '#FFBB6B',
    desc: '오늘 하루 4대 운세와 행운 아이템',
    render: function (root) {
      var interests = [
        { v: 'all', label: '전체' }, { v: 'money', label: '💰 재물' }, { v: 'love', label: '💕 연애' },
        { v: 'work', label: '💼 직장' }, { v: 'health', label: '🌿 건강' }
      ];
      var st = { interest: 'all' };
      root.innerHTML = head(dailyMachine) +
        '<section class="panel"><h3>오늘 운세 보기</h3>' +
        '<p class="psub">생일을 넣으면 사주 일진까지 반영합니다. 없으면 띠·별자리로 봐요.</p>' +
        '<div class="field"><label for="dl-name">이름 <span class="hint">(선택)</span></label>' +
        '<input id="dl-name" type="text" maxlength="16" placeholder="예: 카마" autocomplete="off"></div>' +
        '<div class="row2"><div class="field"><label for="dl-date">생년월일 <span class="hint">(선택)</span></label>' +
        '<input id="dl-date" type="date" min="1900-01-01" max="2100-12-31"></div>' +
        '<div class="field"><label for="dl-zodiac">띠 <span class="hint">(생일 없을 때)</span></label>' +
        '<select id="dl-zodiac">' + DC.ZODIAC.map(function (z) { return '<option value="' + z + '">' + z + '띠</option>'; }).join('') + '</select></div></div>' +
        '<div class="field"><label>제일 궁금한 것</label><div class="chips" id="dl-interest" style="margin-top:0">' +
        interests.map(function (t, i) {
          return '<button class="chip' + (i === 0 ? ' on' : '') + '" type="button" data-v="' + t.v + '">' + t.label + '</button>';
        }).join('') + '</div></div>' +
        '<div class="actions"><button class="btn btn-primary" type="button" id="dl-run" style="background:' + dailyMachine.accent + '">🌅 오늘 운세 보기</button></div>' +
        '</section><div id="dl-out"></div>';

      $$('#dl-interest [data-v]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          st.interest = b.getAttribute('data-v');
          $$('#dl-interest [data-v]', root).forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
        });
      });

      $('#dl-run', root).addEventListener('click', function () {
        var v = $('#dl-date', root).value;
        var mm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
        var input = { name: $('#dl-name', root).value, interest: st.interest, gender: 'n' };
        if (mm) { input.y = +mm[1]; input.m = +mm[2]; input.d = +mm[3]; }
        else { input.zodiac = $('#dl-zodiac', root).value; }
        var dr = DC.buildDaily(input, new Date());
        paintDaily(root, dr);
      });
    }
  };

  function paintDaily(root, dr) {
    var m = dailyMachine;
    var nm = (dr.input.name || '').trim();
    var catHtml = dr.cats.map(function (c) {
      return '<div class="blk"><h4>' + c.icon + ' ' + esc(c.label) + ' ' + c.score + '점 · ' + esc(c.grade) + '</h4>' +
        '<p>' + esc(c.line) + '</p>' +
        '<p style="margin-top:6px;color:#5B4EA8;font-weight:800">→ ' + esc(c.action) + '</p></div>';
    }).join('');
    var out = $('#dl-out', root);
    out.innerHTML = '<section class="panel">' +
      '<div class="res-hero"><div class="em">🌅</div>' +
      '<div class="nm">' + esc(nm ? nm + '님의 오늘' : '오늘의 운세') + '</div>' +
      '<div class="tg">' + esc(dr.today.label) + ' · ' + esc(dr.input.who) + '</div>' +
      '<div class="code">' + esc(dr.keyword) + '</div></div>' +
      scoreRing(dr.total, '총운 ' + dr.totalLabel, m.accent) +
      '<div class="blk"><p>' + esc(dr.totalLine) + '</p></div>' +
      catHtml +
      '<div class="blk"><h4>🍀 오늘의 행운</h4>' +
      '<div class="kv"><span>행운 컬러</span><b>' + esc(dr.lucky.color.name) + '</b></div>' +
      '<div class="kv"><span>행운 숫자</span><b>' + esc(dr.lucky.numbers) + '</b></div>' +
      '<div class="kv"><span>행운 방위</span><b>' + esc(dr.lucky.dir) + '</b></div>' +
      '<div class="kv"><span>행운 아이템</span><b>' + esc(dr.lucky.item) + '</b></div>' +
      '<div class="kv"><span>피할 시간</span><b>' + esc(dr.lucky.avoid.label) + '</b></div></div>' +
      (dr.god ? '<div class="blk"><h4>🧭 오늘 일진</h4><p>' + esc(dr.today.ganzhi) + '일 · 일간 “' + esc(dr.god.dayStem) + '”과 ' + esc(dr.god.name) + ' 관계. ' + esc(dr.god.line) + '</p></div>' : '') +
      actionsHtml() +
      '</section>';

    var shareText = '🌅 ' + dr.today.label + ' ' + (nm ? nm + '님 ' : '') + '오늘의 운세\n' +
      '총운 ' + dr.total + '점 · ' + dr.keyword + '\n' +
      '재물 ' + dr.scores.money + ' / 연애 ' + dr.scores.love + ' / 직장 ' + dr.scores.work + ' / 건강 ' + dr.scores.health + '\n' +
      '🍀 ' + dr.lucky.color.name + ' · ' + dr.lucky.numbers + '\n' +
      '너도 봐 👉 ' + K.urlOf('#daily');

    bindActions(out, {
      hash: '#daily',
      title: '오늘의 운세 · 김카마 놀이터',
      text: dr.plain,
      shareText: function () { return shareText; },
      card: function () {
        return cardBase(m, {
          emoji: '🌅',
          title: dr.total + '점 · ' + dr.totalLabel,
          subtitle: dr.today.label + ' · ' + dr.input.who,
          badge: dr.keyword,
          filename: 'kimkama-daily.png',
          blocks: [
            { type: 'hero', label: '오늘의 한 줄', value: dr.keyword, sub: dr.totalLine },
            { type: 'score', items: [
              { k: '💰 재물', pct: dr.scores.money, v: dr.scores.money, color: '#FF7A2F' },
              { k: '💕 연애', pct: dr.scores.love, v: dr.scores.love, color: '#F2366E' },
              { k: '💼 직장', pct: dr.scores.work, v: dr.scores.work, color: '#4C6EF5' },
              { k: '🌿 건강', pct: dr.scores.health, v: dr.scores.health, color: '#12A594' }
            ] },
            { type: 'kv', k: '🍀 행운', v: dr.lucky.color.name + ' · ' + dr.lucky.numbers + ' · ' + dr.lucky.dir },
            { type: 'kv', k: '⚠️ 피할 시간', v: dr.lucky.avoid.label }
          ]
        });
      }
    });
    window.scrollTo(0, Math.max(0, out.getBoundingClientRect().top + window.pageYOffset - 110));
  }

  /* =================================================================
     4 · 🃏 타로카드 자판기
     ================================================================= */
  var tarotMachine = {
    id: 'tarot', emoji: '🃏', name: '타로카드', accent: '#4B3F9E', accent2: '#8B7BE8',
    desc: '카드 뽑고 오늘의 흐름 읽기',
    render: function (root) {
      var topics = TC.TOPICS;
      var st = { topic: 'today', spread: '1', question: '' };
      root.innerHTML = head(tarotMachine) +
        '<section class="panel"><h3>무엇이 궁금한가요?</h3>' +
        '<div class="chips" id="tr-topic">' + topics.map(function (t) {
          return '<button class="chip' + (t.v === st.topic ? ' on' : '') + '" type="button" data-t="' + t.v + '">' + t.icon + ' ' + esc(t.label) + '</button>';
        }).join('') + '</div>' +
        '<div class="field"><label>카드 장수</label><div class="chips" id="tr-spread" style="margin-top:0">' +
        '<button class="chip on" type="button" data-s="1">1장 원카드</button>' +
        '<button class="chip" type="button" data-s="3">3장 과거·현재·미래</button></div></div>' +
        '<div class="field"><label for="tr-q">질문 <span class="hint">(선택 · 한 줄)</span></label>' +
        '<input id="tr-q" type="text" maxlength="40" placeholder="예: 이 사람과 잘 될까?" autocomplete="off"></div>' +
        '<div class="actions"><button class="btn btn-primary" type="button" id="tr-run" style="background:' + tarotMachine.accent + '">🃏 카드 뽑기</button></div>' +
        '<p class="psub" style="margin-top:9px">카드를 뒤집을 때마다 새로 섞입니다. 같은 질문에 두 번 뽑으면 결과가 달라요.</p>' +
        '</section><div id="tr-out"></div>';

      $$('#tr-topic [data-t]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          st.topic = b.getAttribute('data-t');
          $$('#tr-topic [data-t]', root).forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
        });
      });
      $$('#tr-spread [data-s]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          st.spread = b.getAttribute('data-s');
          $$('#tr-spread [data-s]', root).forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
        });
      });

      $('#tr-run', root).addEventListener('click', function () {
        st.question = $('#tr-q', root).value;
        var out = $('#tr-out', root);
        var count = st.spread === '3' ? 3 : 1;
        var backs = '';
        for (var i = 0; i < count; i++) backs += '<div class="tcard back">✦</div>';
        out.innerHTML = '<section class="panel"><div class="res-hero"><div class="nm">카드를 섞는 중…</div></div>' +
          '<div class="tarot-row">' + backs + '</div></section>';
        window.scrollTo(0, Math.max(0, out.getBoundingClientRect().top + window.pageYOffset - 110));
        setTimeout(function () {
          var r = TC.buildReading({ topic: st.topic, spread: st.spread, question: st.question });
          paintTarot(root, r);
        }, 520);
      });
    }
  };

  function paintTarot(root, r) {
    var m = tarotMachine;
    var cardsHtml = r.cards.map(function (c) {
      return '<div class="tcard"><div class="pos">' + esc(c.pos) + '</div><div class="em">' + c.emoji + '</div>' +
        '<div class="nm">' + esc(c.name) + '</div><div class="rv">' + (c.reversed ? '역방향' : '정방향') + '</div></div>';
    }).join('');
    var detail = r.cards.map(function (c) {
      return '<div class="blk"><h4>' + esc(c.pos) + ' · ' + c.emoji + ' ' + esc(c.name) + ' (' + (c.reversed ? '역' : '정') + ')</h4>' +
        '<p>' + esc(c.topicLine) + '</p>' +
        '<p style="margin-top:6px;color:#5B4EA8;font-weight:800">→ ' + esc(c.advice) + '</p>' +
        '<div class="tagline">' + c.kw.map(function (k) { return '<span>' + esc(k) + '</span>'; }).join('') + '</div></div>';
    }).join('');

    var out = $('#tr-out', root);
    out.innerHTML = '<section class="panel">' +
      '<div class="res-hero"><div class="em">' + (r.focus ? r.focus.emoji : '🃏') + '</div>' +
      '<div class="nm">' + esc(r.verdict.label) + '</div>' +
      '<div class="tg">' + esc(r.input.topicLabel) + ' · ' + esc(r.input.spreadLabel) + '</div></div>' +
      '<div class="tarot-row">' + cardsHtml + '</div>' +
      detail +
      '<div class="blk"><h4>종합</h4><p>' + esc(r.conclusion) + '</p><p style="margin-top:6px">' + esc(r.flow) + '</p></div>' +
      actionsHtml() +
      '</section>';

    var shareText = '🃏 ' + r.input.topicLabel + ' 타로\n' +
      r.cards.map(function (c) { return c.pos + ' ' + c.emoji + ' ' + c.name + (c.reversed ? '(역)' : '(정)'); }).join(' → ') + '\n' +
      r.verdict.label + ' — ' + r.cards[0].topicLine + '\n' +
      '나도 뽑아보기 👉 ' + K.urlOf('#tarot');

    bindActions(out, {
      hash: '#tarot',
      title: '타로카드 · 김카마 놀이터',
      text: r.plain,
      shareText: function () { return shareText; },
      card: function () {
        return cardBase(m, {
          emoji: r.cards[0].emoji,
          title: r.cards.map(function (c) { return c.name; }).join(' · '),
          subtitle: r.input.topicLabel + ' · ' + r.input.spreadLabel + (r.input.question ? ' · “' + r.input.question + '”' : ''),
          badge: r.verdict.label,
          filename: 'kimkama-tarot.png',
          blocks: [
            { type: 'hero', label: '카드', value: r.cards[0].name, sub: r.cards[0].kw.join(' · ') + (r.cards[0].reversed ? ' (역방향)' : '') },
            { type: 'text', title: '리딩', body: r.cards[0].topicLine, maxLines: 5 },
            { type: 'kv', k: '종합', v: r.verdict.label },
            { type: 'text', title: '조언', body: r.cards[0].advice, maxLines: 3 }
          ]
        });
      }
    });
  }

  /* =================================================================
     5 · 💘 궁합·케미 자판기
     ================================================================= */
  var chemiMachine = {
    id: 'chemi', emoji: '💘', name: '궁합·케미', accent: '#F2366E', accent2: '#FF9BB4',
    desc: '두 사람 케미 점수와 팩폭',
    render: function (root) {
      function person(idx, label) {
        return '<div class="field"><label>' + label + '</label>' +
          '<input type="text" id="cm-name' + idx + '" maxlength="12" placeholder="이름" autocomplete="off" style="margin-bottom:7px">' +
          '<input type="date" id="cm-date' + idx + '" min="1900-01-01" max="2100-12-31"></div>';
      }
      root.innerHTML = head(chemiMachine) +
        '<section class="panel"><h3>두 사람을 알려주세요</h3>' +
        '<p class="psub">이름만 넣어도 되고, 생일까지 넣으면 오행·띠 관계까지 반영해요.</p>' +
        person(1, '🧑 첫 번째 사람') + person(2, '🧑‍🤝‍🧑 두 번째 사람') +
        '<div class="actions"><button class="btn btn-primary" type="button" id="cm-run" style="background:' + chemiMachine.accent + '">💘 케미 보기</button></div>' +
        '</section><div id="cm-out"></div>';

      $('#cm-run', root).addEventListener('click', function () {
        var aName = $('#cm-name1', root).value.trim();
        var bName = $('#cm-name2', root).value.trim();
        if (!aName || !bName) { K.toast('두 사람 이름을 넣어 주세요.'); return; }
        var r = CC.buildChemi({
          a: { name: aName, birth: $('#cm-date1', root).value },
          b: { name: bName, birth: $('#cm-date2', root).value }
        });
        paintChemi(root, r);
      });
    }
  };

  function paintChemi(root, r) {
    var m = chemiMachine;
    var A = r.people.a.name, B = r.people.b.name;
    var out = $('#cm-out', root);
    out.innerHTML = '<section class="panel">' +
      '<div class="res-hero"><div class="em">' + r.type.emoji + '</div>' +
      '<div class="nm">' + esc(A) + ' × ' + esc(B) + '</div>' +
      '<div class="tg">“' + esc(r.type.tag) + '”</div>' +
      '<div class="code">' + esc(r.type.name) + '</div></div>' +
      scoreRing(r.scores.total, '총 케미', m.accent) +
      '<div class="blk"><h4>점수</h4>' +
      barRow('연애', r.scores.love, '#F2366E', r.scores.love) +
      barRow('우정', r.scores.friend, '#FF9B3D', r.scores.friend) +
      barRow('직장', r.scores.work, '#4C6EF5', r.scores.work) + '</div>' +
      '<div class="blk"><h4>이런 사이예요</h4><p>' + esc(r.type.desc) + '</p></div>' +
      '<div class="blk"><h4>💕 연애 ' + r.scores.love + '점</h4><p>' + esc(r.lines.love) + '</p></div>' +
      '<div class="blk"><h4>🤝 우정 ' + r.scores.friend + '점</h4><p>' + esc(r.lines.friend) + '</p></div>' +
      '<div class="blk"><h4>💼 직장 ' + r.scores.work + '점</h4><p>' + esc(r.lines.work) + '</p></div>' +
      '<div class="blk"><h4>😈 팩폭</h4><p>' + esc(r.lines.pack) + '</p></div>' +
      '<div class="blk"><h4>🧬 관계의 결</h4><p>' + esc(r.lines.relation) + (r.lines.branch ? '<br>' + esc(r.lines.branch) : '') + '</p></div>' +
      '<div class="blk"><h4>이렇게 해보세요</h4><p>' + r.advice.map(esc).join('<br>') + '</p></div>' +
      actionsHtml() +
      '</section>';

    var shareText = '💘 ' + A + ' × ' + B + ' 궁합\n' +
      '총 케미 ' + r.scores.total + '점 · ' + r.type.name + '\n' +
      '연애 ' + r.scores.love + ' / 우정 ' + r.scores.friend + ' / 직장 ' + r.scores.work + '\n' +
      '“' + r.lines.pack + '”\n' +
      '너희 궁합도 봐 👉 ' + K.urlOf('#chemi');

    bindActions(out, {
      hash: '#chemi',
      title: '궁합·케미 · 김카마 놀이터',
      text: r.plain,
      shareText: function () { return shareText; },
      card: function () {
        return cardBase(m, {
          emoji: r.type.emoji,
          title: A + ' × ' + B,
          subtitle: r.type.name + ' · ' + r.type.tag,
          badge: r.scores.total + '점',
          filename: 'kimkama-chemi.png',
          blocks: [
            { type: 'hero', label: '총 케미', value: r.scores.total + '점', sub: r.type.name },
            { type: 'score', items: [
              { k: '💕 연애', pct: r.scores.love, v: r.scores.love, color: '#F2366E' },
              { k: '🤝 우정', pct: r.scores.friend, v: r.scores.friend, color: '#FF9B3D' },
              { k: '💼 직장', pct: r.scores.work, v: r.scores.work, color: '#4C6EF5' }
            ] },
            { type: 'text', title: '팩폭', body: r.lines.pack, maxLines: 3 }
          ]
        });
      }
    });
    window.scrollTo(0, Math.max(0, out.getBoundingClientRect().top + window.pageYOffset - 110));
  }

  /* =================================================================
     6 · ⚖️ 밸런스 게임
     ================================================================= */
  var balanceMachine = {
    id: 'balance', emoji: '⚖️', name: '밸런스 게임', accent: '#0FA98F', accent2: '#5FD9C2',
    desc: '극한 선택 10문항 · 친구와 일치율 비교',
    render: function (root, params) {
      var friendCode = params && params.r ? BC.decode(params.r) : null;
      var st = { friend: friendCode };

      function intro() {
        $('#bl-body', root).innerHTML = '<section class="panel">' +
          (st.friend ? '<div class="blk" style="background:#EAFBF6;border-color:#BFEEDF"><h4>친구가 보낸 링크로 왔어요</h4>' +
            '<p>같은 10문항을 고르면 <b>친구 선택과 몇 개나 같은지</b> 바로 비교해 줍니다.</p></div>' : '') +
          '<div class="res-hero"><div class="em">⚖️</div><div class="nm">밸런스 게임 10문항</div>' +
          '<div class="tg">둘 중 하나만 고르세요. 30초면 끝나요.</div></div>' +
          '<div class="actions"><button class="btn btn-primary" type="button" id="bl-start" style="background:' + balanceMachine.accent + '">시작하기</button></div>' +
          (st.friend ? '' : '<div class="actions"><button class="btn btn-line btn-sm" type="button" id="bl-have">친구가 보낸 링크로 비교하기</button></div>' +
            '<p class="psub" style="margin-top:8px">친구 링크를 받았다면 주소 끝의 <b>?r=코드</b>가 그대로 붙어 있어야 비교됩니다.</p>') +
          '</section>';

        $('#bl-start', root).addEventListener('click', function () {
          var data = {
            questions: BC.Q.map(function (q) {
              return { q: q.q, opts: [{ label: q.a }, { label: q.b }] };
            })
          };
          startFlow($('#bl-body', root), data, function (answers) {
            var mapped = answers.map(function (i) { return i === 0 ? 'a' : 'b'; });
            paintBalance(root, BC.computeResult(mapped), st.friend);
          });
        });
        var have = $('#bl-have', root);
        if (have) have.addEventListener('click', function () {
          var code = window.prompt('친구가 보낸 링크의 ?r= 뒤 코드를 붙여넣으세요.');
          var dec = code ? BC.decode(code) : null;
          if (!dec) { K.toast('코드가 맞지 않아요. 링크를 다시 확인해 주세요.'); return; }
          st.friend = dec;
          intro();
        });
      }

      root.innerHTML = head(balanceMachine) + '<div id="bl-body"></div>';
      intro();
    }
  };

  function paintBalance(root, res, friendAnswers) {
    var m = balanceMachine;
    var rows = BC.axisRows(res);
    var t = res.type;
    var myCode = BC.encode(res.answers);
    var myLink = K.urlOf('#balance?r=' + myCode);
    var cmp = friendAnswers ? BC.compare(res.answers, friendAnswers) : null;

    var axisHtml = rows.map(function (a) {
      var pct = a.leftPct;
      return '<div class="bar-row"><span class="lb" style="width:34px">' + esc(a.left) + '</span>' +
        '<span class="tr"><i style="width:' + pct + '%;background:' + m.accent + '"></i></span>' +
        '<span class="vl" style="width:64px">' + pct + ' / ' + a.rightPct + '</span></div>' +
        '<div style="font-size:10.5px;color:#9C9AA8;font-weight:700;margin:2px 0 0 43px">' + esc(a.left) + ' ' + pct + '% · ' + esc(a.right) + ' ' + a.rightPct + '%</div>';
    }).join('');

    var picks = res.answers.map(function (a, i) {
      var text = a === 'a' ? BC.Q[i].a : BC.Q[i].b;
      var mark = a === 'a' ? 'A' : 'B';
      var same = friendAnswers ? (friendAnswers[i] === a) : null;
      return '<div class="kv"><span>' + (i + 1) + '. ' + esc(text) + '</span>' +
        '<b>' + mark + (same === false ? ' <span style="color:#C63636">≠</span>' : same === true ? ' <span style="color:#0FA98F">=</span>' : '') + '</b></div>';
    }).join('');

    var cmpHtml = '';
    if (cmp) {
      cmpHtml = '<div class="blk" style="background:#EAFBF6;border-color:#BFEEDF">' +
        '<h4>친구와의 일치율</h4>' +
        '<div style="text-align:center;font-size:34px;font-weight:900;letter-spacing:-.04em;color:#0B7A66">' + cmp.pct + '%</div>' +
        '<p style="text-align:center;margin-top:4px">10문항 중 <b>' + cmp.same + '개</b>가 같았어요. ' + esc(cmp.line) + '</p></div>' +
        '<div class="blk"><h4>문항별 비교</h4>' + cmp.rows.map(function (r) {
          return '<div class="cmp-row"><span class="n">' + r.n + '</span><span class="body">' +
            '<span class="mine">나 · ' + esc(r.mine) + '</span>' +
            '<span class="theirs">친구 · ' + esc(r.theirs) + '</span></span>' +
            '<span class="ok">' + (r.same ? '🟢' : '⚪') + '</span></div>';
        }).join('') + '</div>';
    }

    var out = $('#bl-body', root);
    out.innerHTML = '<section class="panel">' +
      '<div class="res-hero"><div class="em">' + t.emoji + '</div>' +
      '<div class="nm">' + esc(t.name) + '</div>' +
      '<div class="tg">“' + esc(t.tag) + '”</div>' +
      '<div class="code">' + esc(res.code) + ' · 일관성 ' + res.consistency + '%</div></div>' +
      '<div class="blk"><h4>내 축</h4>' + axisHtml + '</div>' +
      '<div class="blk"><h4>이런 사람이에요</h4><p>' + esc(t.desc) + '</p></div>' +
      '<div class="blk"><h4>조심할 점</h4><p>' + esc(t.caution) + '</p></div>' +
      '<div class="blk"><h4>찰떡 상대</h4><p>' + esc(t.match) + '</p></div>' +
      cmpHtml +
      '<div class="blk"><h4>내가 고른 10가지</h4>' + picks + '</div>' +
      '<div class="share-bar"><button class="btn btn-sm btn-soft" type="button" data-act="copy-friend">🔗 내 선택 링크 복사</button>' +
      '<button class="btn btn-sm btn-line" type="button" data-act="share-friend">📤 친구에게 보내기</button></div>' +
      '<p class="psub" style="margin-top:6px">링크를 받은 친구가 10문항을 고르면 내 선택과 일치율이 나옵니다.</p>' +
      actionsHtml() +
      '</section>';

    var shareText = BC.shareText(res, myLink);
    bindActions(out, {
      hash: '#balance?r=' + myCode,
      title: '밸런스 게임 · 김카마 놀이터',
      text: shareText,
      shareText: function () { return shareText; },
      card: function () {
        return cardBase(m, {
          emoji: t.emoji,
          title: t.name,
          subtitle: '밸런스 게임 10문항 · ' + res.code,
          badge: cmp ? '일치율 ' + cmp.pct + '%' : '일관성 ' + res.consistency + '%',
          filename: 'kimkama-balance.png',
          blocks: [
            { type: 'hero', label: cmp ? '친구와 일치율' : '내 유형', value: cmp ? cmp.pct + '%' : res.code, sub: t.tag },
            { type: 'score', items: [
              { k: rows[0].left + ' vs ' + rows[0].right, pct: rows[0].leftPct, v: rows[0].leftPct + ':' + rows[0].rightPct, color: '#0FA98F' },
              { k: rows[1].left + ' vs ' + rows[1].right, pct: rows[1].leftPct, v: rows[1].leftPct + ':' + rows[1].rightPct, color: '#12A594' },
              { k: rows[2].left + ' vs ' + rows[2].right, pct: rows[2].leftPct, v: rows[2].leftPct + ':' + rows[2].rightPct, color: '#4C6EF5' }
            ] },
            { type: 'text', title: '이런 사람', body: t.desc, maxLines: 4 }
          ]
        });
      }
    });

    var copyFriend = $('[data-act="copy-friend"]', out);
    if (copyFriend) copyFriend.addEventListener('click', function () {
      K.copy(myLink, copyFriend, '내 선택 링크를 복사했어요!');
    });
    var shareFriend = $('[data-act="share-friend"]', out);
    if (shareFriend) shareFriend.addEventListener('click', function () {
      K.share({ title: '밸런스 게임 · 김카마 놀이터', text: shareText, url: myLink });
    });
    window.scrollTo(0, Math.max(0, out.getBoundingClientRect().top + window.pageYOffset - 110));
  }

  /* =================================================================
     7 · 🐾 부캐·동물상
     ================================================================= */
  var animalMachine = {
    id: 'animal', emoji: '🐾', name: '부캐·동물상', accent: '#E08A1E', accent2: '#FFC46B',
    desc: '질문 6개로 부캐와 동물상 찾기',
    render: function (root) {
      root.innerHTML = head(animalMachine) +
        '<section class="panel"><h3>내 부캐는 뭘까</h3>' +
        '<p class="psub">질문 6개, 30초면 끝. 이름을 넣으면 카드에 이름이 들어갑니다.</p>' +
        '<div class="field"><label for="an-name">이름 <span class="hint">(선택)</span></label>' +
        '<input id="an-name" type="text" maxlength="12" placeholder="예: 카마" autocomplete="off"></div>' +
        '<div class="actions"><button class="btn btn-primary" type="button" id="an-run" style="background:' + animalMachine.accent + '">🐾 테스트 시작</button></div>' +
        '</section><div id="an-body"></div>';

      $('#an-run', root).addEventListener('click', function () {
        var name = $('#an-name', root).value;
        var data = {
          questions: AC.Q.map(function (q) {
            return { q: q.q, opts: q.o.map(function (o) { return { label: o.t }; }) };
          })
        };
        startFlow($('#an-body', root), data, function (answers) { paintAnimal(root, AC.computeResult(answers, name)); });
      });
    }
  };

  function paintAnimal(root, r) {
    var m = animalMachine;
    var t = r.type;
    var animals = r.animals.map(function (a) {
      return '<div class="kv"><span>' + a.emoji + ' ' + esc(a.name) + ' — ' + esc(a.desc) + '</span><b>' + a.pct + '%</b></div>';
    }).join('');
    var out = $('#an-body', root);
    out.innerHTML = '<section class="panel">' +
      '<div class="res-hero"><div class="em">' + t.emoji + '</div>' +
      '<div class="nm">' + esc(r.input.name ? r.input.name + '님의 부캐' : '내 부캐') + '</div>' +
      '<div class="tg">' + esc(t.name) + ' · ' + esc(t.code) + '</div>' +
      '<div class="code">' + r.mainAnimal.emoji + ' ' + esc(r.mainAnimal.name) + ' ' + r.mainAnimal.pct + '%</div></div>' +
      '<div class="blk"><h4>' + esc(t.tag) + '</h4><p>' + esc(t.desc) + '</p>' +
      '<div class="tagline">' + t.traits.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></div>' +
      '<div class="blk"><h4>🐾 동물상</h4>' + animals + '</div>' +
      '<div class="blk"><h4>한 줄 밈</h4><p>“' + esc(t.meme) + '”</p></div>' +
      '<div class="blk"><h4>조심할 점</h4><p>' + esc(t.caution) + '</p></div>' +
      '<div class="blk"><h4>찰떡 부캐</h4><p>' + esc(t.match) + '</p></div>' +
      actionsHtml() +
      '</section>';

    var shareText = '🐾 내 부캐는 ' + t.emoji + ' ' + t.name + '\n' +
      '동물상은 ' + r.mainAnimal.emoji + ' ' + r.mainAnimal.name + ' (' + r.mainAnimal.pct + '%)\n' +
      '“' + t.meme + '”\n' +
      '너는 무슨 동물 나올까? 👉 ' + K.urlOf('#animal');

    bindActions(out, {
      hash: '#animal',
      title: '부캐·동물상 · 김카마 놀이터',
      text: r.plain,
      shareText: function () { return shareText; },
      card: function () {
        return cardBase(m, {
          emoji: r.mainAnimal.emoji,
          title: t.name,
          subtitle: '동물상 ' + r.mainAnimal.name + ' · ' + t.tag,
          badge: r.input.name || '',
          filename: 'kimkama-animal.png',
          blocks: [
            { type: 'hero', label: '내 동물상', value: r.mainAnimal.emoji + ' ' + r.mainAnimal.name, sub: r.mainAnimal.desc },
            { type: 'score', items: r.animals.map(function (a, i) {
              return { k: a.emoji + ' ' + a.name, pct: a.pct, v: a.pct + '%', color: ['#E08A1E', '#F2A93B', '#F7C46B', '#FBE0B0'][i] || '#E08A1E' };
            }) },
            { type: 'text', title: '한 줄 밈', body: '“' + t.meme + '”', maxLines: 3 },
            { type: 'chips', items: t.traits }
          ]
        });
      }
    });
    window.scrollTo(0, Math.max(0, out.getBoundingClientRect().top + window.pageYOffset - 110));
  }

  /* =================================================================
     8 · 🌙 꿈해몽
     ================================================================= */
  var dreamMachine = {
    id: 'dream', emoji: '🌙', name: '꿈해몽', accent: '#3D5AFE', accent2: '#8FA6FF',
    desc: '오늘 꾼 꿈, 길몽인지 봐주기',
    render: function (root) {
      root.innerHTML = head(dreamMachine) +
        '<section class="panel"><h3>어떤 꿈을 꿨어요?</h3>' +
        '<p class="psub">기억나는 장면을 편하게 적어 주세요. 키워드를 찾아 풀어 드립니다.</p>' +
        '<div class="field"><label for="dm-text">꿈 내용</label>' +
        '<textarea id="dm-text" maxlength="300" placeholder="예: 뱀이 몸을 감고 있었는데 무섭지 않았어. 그다음에 물이 넘치는 걸 봤어."></textarea></div>' +
        '<div class="field"><label>빠른 키워드 <span class="hint">(눌러서 넣기)</span></label>' +
        '<div class="chips" id="dm-tags">' + MC.TAGS.map(function (t) {
          return '<button class="chip" type="button" data-tag="' + esc(t) + '">' + esc(t) + '</button>';
        }).join('') + '</div></div>' +
        '<div class="actions"><button class="btn btn-primary" type="button" id="dm-run" style="background:' + dreamMachine.accent + '">🌙 꿈 풀어보기</button></div>' +
        '</section><div id="dm-out"></div>';

      var ta = $('#dm-text', root);
      $$('#dm-tags [data-tag]', root).forEach(function (b) {
        b.addEventListener('click', function () {
          var t = b.getAttribute('data-tag');
          var cur = ta.value.trim();
          ta.value = cur ? cur + ' ' + t : t;
          b.classList.add('on');
          ta.focus();
        });
      });

      $('#dm-run', root).addEventListener('click', function () {
        var text = ta.value.trim();
        if (text.length < 2) { K.toast('꿈 내용을 한 줄만 적어 주세요.'); ta.focus(); return; }
        paintDream(root, MC.buildDream({ text: text }));
      });
    }
  };

  function paintDream(root, r) {
    var m = dreamMachine;
    var scenes = r.scenes.length ? r.scenes.map(function (s) {
      return '<div class="blk"><h4>' + s.emoji + ' ' + esc(s.name) + (s.count > 1 ? ' ×' + s.count : '') + '</h4><p>' + esc(s.line) + '</p></div>';
    }).join('') : '<div class="blk"><h4>뚜렷한 키워드를 못 찾았어요</h4><p>장면이 흐릿한 꿈은 대개 깊은 잠에서 나온 잔상입니다. 기억나는 감정(무서움·기쁨·답답함)을 함께 적으면 더 정확히 짚어 드려요.</p></div>';

    var out = $('#dm-out', root);
    out.innerHTML = '<section class="panel">' +
      '<div class="res-hero"><div class="em">🌙</div>' +
      '<div class="nm">' + esc(r.headline) + '</div>' +
      '<div class="tg">' + esc(r.grade) + '</div>' +
      '<div class="code">길몽 지수 ' + r.score + '점</div></div>' +
      scoreRing(r.score, '길몽 지수', m.accent) +
      '<div class="blk"><h4>종합</h4><p>' + esc(r.generic) + '</p>' +
      (r.toneNote ? '<p style="margin-top:6px;color:#5B4EA8;font-weight:700">' + esc(r.toneNote) + '</p>' : '') + '</div>' +
      scenes +
      '<div class="blk" style="background:#EEF3FF;border-color:#D6E0FF"><h4>🍀 오늘의 행운 행동</h4>' +
      '<p>1. ' + esc(r.luck[0]) + '</p><p style="margin-top:5px">2. ' + esc(r.luck[1]) + '</p></div>' +
      actionsHtml() +
      '</section>';

    var shareText = '🌙 ' + r.headline + '\n' +
      '길몽 지수 ' + r.score + '점 (' + r.grade + ')\n' +
      (r.scenes.length ? '· ' + r.scenes.map(function (s) { return s.name; }).join(' · ') + '\n' : '') +
      '내 꿈도 풀어보기 👉 ' + K.urlOf('#dream');

    bindActions(out, {
      hash: '#dream',
      title: '꿈해몽 · 김카마 놀이터',
      text: r.plain,
      shareText: function () { return shareText; },
      card: function () {
        return cardBase(m, {
          emoji: '🌙',
          title: r.headline,
          subtitle: r.grade + ' · 길몽 지수 ' + r.score + '점',
          badge: '길몽 ' + r.score,
          filename: 'kimkama-dream.png',
          blocks: [
            { type: 'hero', label: '길몽 지수', value: r.score + '점', sub: r.grade },
            { type: 'text', title: '종합', body: r.generic, maxLines: 3 },
            { type: 'chips', items: r.scenes.map(function (s) { return s.emoji + ' ' + s.name; }) },
            { type: 'text', title: '오늘의 행운 행동', body: r.luck[0], maxLines: 2 }
          ]
        });
      }
    });
    window.scrollTo(0, Math.max(0, out.getBoundingClientRect().top + window.pageYOffset - 110));
  }

  /* =================================================================
     홈
     ================================================================= */
  var MACHINES = [sajuMachine, quizMachine, dailyMachine, tarotMachine, chemiMachine, balanceMachine, animalMachine, dreamMachine];

  function renderHome(app) {
    var cards = MACHINES.map(function (m) {
      return '<button class="mcard" type="button" data-go="' + m.id + '">' +
        '<span class="bar" style="background:linear-gradient(90deg,' + m.accent + ',' + (m.accent2 || m.accent) + ')"></span>' +
        '<span class="ic">' + m.emoji + '</span>' +
        '<span class="nm">' + esc(m.name) + '</span>' +
        '<span class="ds">' + esc(m.desc) + '</span>' +
        '</button>';
    }).join('');

    app.innerHTML = '<section class="hero">' +
      '<h1>오늘 심심할 때,<br><em>8종 놀이터</em>에서 한 판</h1>' +
      '<p>사주부터 꿈해몽까지. 결과는 <b>이미지로 저장</b>하고 <b>링크로 친구에게</b> 바로 보내세요. 설치·로그인 없이 무료입니다.</p>' +
      '<div class="meta-row"><span>8종 무료</span><span>결과 카드 PNG</span><span>친구랑 비교</span><span>입력값 저장 안 함</span></div>' +
      '</section>' +
      '<div class="grid">' + cards + '</div>' +
      '<div class="actions" style="margin-top:14px">' +
      '<button class="btn btn-primary wide" type="button" id="home-share" style="background:linear-gradient(100deg,#6C4CF1,#F2366E)">🔗 놀이터 링크 복사</button>' +
      '<button class="btn btn-line" type="button" id="home-open">아무거나 열기</button></div>' +
      '<div class="note-card"><b>이용 안내</b> · 결과는 재미로 보는 콘텐츠입니다. 입력한 이름·생일은 서버로 전송되지 않고 저장되지도 않습니다(새로고침하면 사라져요). 사주·운세·타로는 전문 상담을 대체하지 않습니다.</div>' +
      '<p class="foot">🎭 김카마 놀이터 · 친구에게 링크만 보내면 같이 놀 수 있어요.<br>kimkamatune.github.io/play</p>';

    $$('[data-go]', app).forEach(function (b) {
      b.addEventListener('click', function () { K.go('#' + b.getAttribute('data-go')); });
    });
    var hs = $('#home-share', app);
    if (hs) hs.addEventListener('click', function () { K.copy(K.HOME_TEXT, hs, '놀이터 링크를 복사했어요!'); });
    var ho = $('#home-open', app);
    if (ho) ho.addEventListener('click', function () {
      var m = MACHINES[Math.floor(Math.random() * MACHINES.length)];
      K.go('#' + m.id);
    });
  }

  K.start(MACHINES, renderHome);
})();
