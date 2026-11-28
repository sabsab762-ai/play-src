/* =====================================================================
   balance-core · ⚖️ 밸런스 게임 자판기 (DOM 의존 없음)

   - 극한 선택 10문항 → 3개 축(돈/낭만 · 계획/즉흥 · 사람/혼자) 성향 + 유형 카드
   - 친구에게 내 선택을 링크로 보내면(#balance?r=코드) 친구 결과와 일치율을 비교합니다.
   - 코드: 10문항 선택을 10비트 → 36진수 2자 이내
   - 재미용 콘텐츠입니다.
   ===================================================================== */
(function (root) {
  'use strict';

  var AXES = [
    { id: 'money', pos: '돈', neg: '낭만', posLabel: '현실', negLabel: '낭만' },
    { id: 'plan', pos: '계획', neg: '즉흥' },
    { id: 'people', pos: '사람', neg: '혼자' }
  ];

  /* a = 첫 번째 보기, b = 두 번째 보기. pick: 'a'면 축의 +, 'b'면 - */
  var Q = [
    {
      axis: 0,
      q: '평생 하나만 고른다면?',
      a: '매달 500만원이 자동으로 들어온다',
      b: '지금 당장 10억을 받는다 (대신 평생 재산 증식 금지)'
    },
    {
      axis: 0,
      q: '둘 중 하나만 가능하다면?',
      a: '연봉 1억 · 하루 12시간 일하기',
      b: '연봉 3천 · 하루 4시간 일하고 남는 시간은 내 것'
    },
    {
      axis: 0,
      q: '통장에 30만원이 남았다. 점심은?',
      a: '다음 주까지 아껴서 3천원 김밥으로 버틴다',
      b: '오늘 한 끼는 제대로 먹는다. 내일은 내일의 나'
    },
    {
      axis: 1,
      q: '여행을 떠난다면?',
      a: '시간 단위 일정표를 짜서 다닌다',
      b: '숙소만 잡고 발길 닿는 대로'
    },
    {
      axis: 1,
      q: '더 끌리는 쪽은?',
      a: '10년 뒤 내 모습이 지금 그려진다',
      b: '내일 뭐 할지 모르지만 설렌다'
    },
    {
      axis: 1,
      q: '일할 때 나는?',
      a: '마감 3일 전에 미리 끝내 둔다',
      b: '마감 전날 밤에 불이 붙는다'
    },
    {
      axis: 2,
      q: '금요일 저녁, 더 좋은 쪽은?',
      a: '친한 친구 3명과 조용히 네 시간',
      b: '모르는 사람 30명이 있는 파티'
    },
    {
      axis: 2,
      q: 'SNS 팔로워를 고른다면?',
      a: '낯선 사람 10만 명',
      b: '진짜 내 편 10명'
    },
    {
      axis: 2,
      q: '한 달 동안 산다면?',
      a: '혼자 조용한 동네에서',
      b: '친구 다섯 명과 왁자지껄하게'
    },
    {
      axis: 2,
      q: '카톡 답장, 나는?',
      a: '보면 바로 · 하루에도 몇 번',
      b: '몰아서 하루 한 번'
    }
  ];

  var TYPES = {
    'MPT': {
      name: '냉철한 지휘관', emoji: '🧮', tag: '숫자로 판을 짜고 사람으로 굴린다',
      desc: '돈도 계획도 사람도 놓치지 않는 타입입니다. 모임에서 자연스럽게 총무가 되고, 그 총무를 은근히 즐깁니다. 결정이 빠르고 뒤끝이 없어서 사람들이 결국 당신에게 확인을 받으러 옵니다.',
      caution: '효율을 너무 앞세우면 “같이 있으면 회의하는 기분”이라는 말을 듣습니다. 가끔은 목적 없는 수다가 관계를 살립니다.',
      match: '즉흥 파티러'
    },
    'MPA': {
      name: '조용한 재테크 고수', emoji: '💹', tag: '말없이 계산하고 조용히 모은다',
      desc: '계획과 숫자에 강하지만 사람 많은 자리에서는 에너지를 아낍니다. 남들이 수다 떨 때 집에 가서 앱을 켜고, 그 조용함이 결국 자산이 됩니다.',
      caution: '혼자 계산만 하다 보면 기회가 와도 말을 못 꺼냅니다. 한 번은 먼저 제안해 보세요.',
      match: '낭만적 기획자'
    },
    'MST': {
      name: '한 방 승부사', emoji: '🎲', tag: '계획은 짧게, 베팅은 크게',
      desc: '머릿속 계산은 빠른데 기다리는 건 못 참습니다. 확신이 서면 크게 걸고, 지면 다음 판에서 만회합니다. 이 타입은 인생에서 한두 번 크게 뜁니다.',
      caution: '한 번의 큰 판이 오래 남는 손실이 되기 쉬워요. “잃어도 되는 금액”을 미리 정해 두세요.',
      match: '조용한 낭만주의자'
    },
    'MSA': {
      name: '혼자 크는 승부사', emoji: '🐺', tag: '내 판에 남을 들이지 않는다',
      desc: '돈과 승부에 민감하고, 결정은 혼자 내립니다. 회의에서 말이 적은 대신 집에 와서 혼자 결론을 내리고, 다음 날 이미 실행해 두었습니다.',
      caution: '혼자 다 하면 지치고, 도움을 청할 타이밍을 놓칩니다. 한 사람에게는 속내를 보여 주세요.',
      match: '즉흥 파티러'
    },
    'RPT': {
      name: '낭만적 기획자', emoji: '🎻', tag: '예쁜 계획을 세우고 사람을 모은다',
      desc: '돈보다 분위기, 효율보다 기억에 남는 장면을 고릅니다. 그런데 계획은 꼼꼼해서 모임을 맡기면 실패가 없습니다. 주변에서 “이 사람이 있으면 든든하다”는 말을 듣는 타입.',
      caution: '계획에 사람을 끼워 맞추면 상대는 피곤합니다. 하고 싶은 걸 먼저 말하고 사람을 모으세요.',
      match: '냉철한 지휘관'
    },
    'RPA': {
      name: '조용한 낭만주의자', emoji: '🌙', tag: '혼자만 아는 장면을 오래 곱는다',
      desc: '큰돈보다 좋은 장면, 사람 많은 자리보다 혼자만의 시간을 고릅니다. 취향이 뚜렷하고, 조용히 오래 준비해서 한 번에 멋있게 보여줍니다.',
      caution: '기다리다 타이밍을 놓칩니다. “언젠가”를 “이번 주”로 바꾸는 연습이 필요해요.',
      match: '한 방 승부사'
    },
    'RST': {
      name: '즉흥 파티러', emoji: '🎉', tag: '일단 모이면 재밌는 쪽이 이긴다',
      desc: '계획 없이 사람을 부르고, 그 자리에서 판이 벌어집니다. 돈은 쓰는 데 아끼지 않지만 그 에너지로 다시 벌어요. 이 타입이 있는 모임은 끝나고도 이야기가 남습니다.',
      caution: '벌여 놓은 일이 많아 마무리가 약합니다. 다음 약속을 잡기 전에 오늘 약속을 정리하세요.',
      match: '혼자 크는 승부사'
    },
    'RSA': {
      name: '혼자 노는 낭만러', emoji: '🍃', tag: '내 리듬을 지키는 게 제일 중요하다',
      desc: '약속을 싫어하는 게 아니라 내 리듬이 깨지는 걸 싫어합니다. 혼자 여행하고 혼자 영화 보고, 그 시간에 에너지를 채워 다시 사람에게 돌아옵니다.',
      caution: '연락이 뜸해 사람들이 “요즘 나 무시하나” 하고 느낄 수 있어요. 안부 한 줄이면 충분합니다.',
      match: '조용한 재테크 고수'
    }
  };

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function emptyAnswers() {
    var out = [];
    for (var i = 0; i < Q.length; i++) out.push(null);
    return out;
  }

  function computeResult(answers) {
    var sums = [0, 0, 0], counts = [0, 0, 0], i;
    for (i = 0; i < Q.length; i++) {
      var ax = Q[i].axis;
      counts[ax]++;
      var a = answers[i];
      if (a === 'a') sums[ax] += 1;
      else if (a === 'b') sums[ax] -= 1;
    }
    var pcts = [], code = '', labels = [];
    for (i = 0; i < 3; i++) {
      var n = counts[i] || 1;
      var posPct = Math.round((sums[i] + n) / (2 * n) * 100);
      pcts.push(clamp(posPct, 5, 95));
      var letter = '';
      if (i === 0) letter = sums[i] >= 0 ? 'M' : 'R';
      if (i === 1) letter = sums[i] >= 0 ? 'P' : 'S';
      if (i === 2) letter = sums[i] >= 0 ? 'T' : 'A';
      code += letter;
    }
    var type = TYPES[code] || TYPES['RPA'];
    var aPicked = 0;
    for (i = 0; i < Q.length; i++) if (answers[i] === 'a') aPicked++;
    var consistency = Math.round(Math.max(aPicked, Q.length - aPicked) / Q.length * 100);
    return {
      code: code,
      type: type,
      pcts: pcts,
      counts: counts,
      sums: sums,
      consistency: consistency,
      answers: answers.slice()
    };
  }

  function axisRows(result) {
    var out = [];
    for (var i = 0; i < 3; i++) {
      var ax = AXES[i];
      var pos = result.pcts[i];
      out.push({
        id: ax.id,
        left: ax.pos,
        right: ax.neg,
        leftPct: pos,
        rightPct: 100 - pos,
        dominant: pos >= 50 ? ax.pos : ax.neg,
        degree: Math.abs(pos - 50) * 2
      });
    }
    return out;
  }

  /* ---------- 공유 코드 ---------- */
  function encode(answers) {
    var v = 0;
    for (var i = 0; i < Q.length; i++) if (answers[i] === 'a') v += (1 << i);
    return v.toString(36);
  }
  function decode(code) {
    var s = String(code || '').trim().toLowerCase();
    if (!/^[0-9a-z]{1,4}$/.test(s)) return null;
    var v = parseInt(s, 36);
    if (!isFinite(v) || v < 0) return null;
    var out = [];
    for (var i = 0; i < Q.length; i++) out.push((v & (1 << i)) ? 'a' : 'b');
    return out;
  }

  function compare(mine, theirs) {
    var same = 0, rows = [], i;
    for (i = 0; i < Q.length; i++) {
      var hit = mine[i] === theirs[i];
      if (hit) same++;
      rows.push({
        n: i + 1,
        q: Q[i].q,
        mine: Q[i][mine[i]] || '',
        theirs: Q[i][theirs[i]] || '',
        mineKey: mine[i],
        theirsKey: theirs[i],
        same: hit
      });
    }
    var pct = Math.round(same / Q.length * 100);
    var line;
    if (pct >= 90) line = '거의 같은 사람입니다. 이 정도면 말 안 해도 통하는 사이예요.';
    else if (pct >= 70) line = '취향이 꽤 비슷합니다. 같이 여행 가도 큰 싸움은 안 날 조합.';
    else if (pct >= 50) line = '반은 맞고 반은 다릅니다. 서로 다른 부분이 오히려 대화거리가 됩니다.';
    else if (pct >= 30) line = '생각하는 방향이 꽤 다릅니다. 같이 결정을 내리면 오래 걸릴 수 있어요.';
    else line = '정반대입니다. 그래서 서로 못 하는 걸 채워줄 수 있는 사이예요.';
    return { pct: pct, same: same, total: Q.length, rows: rows, line: line };
  }

  function shareText(result, url) {
    var t = result.type;
    return '⚖️ 밸런스 게임 10문항\n' +
      '내 유형: ' + t.emoji + ' ' + t.name + ' (' + result.code + ')\n' +
      '돈 ' + result.pcts[0] + '% · 계획 ' + result.pcts[1] + '% · 사람 ' + result.pcts[2] + '%\n' +
      '너는 뭐 나올까? 내 선택 링크로 바로 비교해보자\n' +
      (url || '');
  }

  root.BalanceCore = {
    Q: Q,
    AXES: AXES,
    TYPES: TYPES,
    emptyAnswers: emptyAnswers,
    computeResult: computeResult,
    axisRows: axisRows,
    encode: encode,
    decode: decode,
    compare: compare,
    shareText: shareText
  };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
