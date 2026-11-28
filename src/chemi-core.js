/* =====================================================================
   chemi-core · 💘 궁합·케미 자판기 (DOM 의존 없음)

   - 두 사람의 이름 + (선택) 생년월일로 연애·우정·직장 케미를 냅니다.
   - 생년월일이 둘 다 있으면 사주(saju-core)의 일간 오행·일지 관계를 반영하고,
     없으면 이름 글자에서 뽑은 고정 시드로 계산합니다(같은 이름 = 같은 결과).
   - 재미·콘텐츠용입니다.
   ===================================================================== */
(function (root) {
  'use strict';

  var ELEM_KO = ['목', '화', '토', '금', '수'];

  /* 상생: 목→화→토→금→수→목 */
  function saeng(a, b) { return (a + 1) % 5 === b; }
  function geuk(a, b) { return (a + 2) % 5 === b; }

  var REL = {
    same: { love: 3, friend: 5, work: 1, label: '같은 결', line: '같은 기운이라 말이 통하고 취향도 비슷합니다. 대신 둘 다 물러서지 않으면 그대로 부딪힙니다.' },
    saengAB: { love: 6, friend: 4, work: 3, label: '내가 채워주는 결', line: '한쪽이 다른 쪽을 살려주는 관계입니다. 챙기는 쪽이 지치지만 않으면 오래 갑니다.' },
    saengBA: { love: 5, friend: 4, work: 3, label: '받아서 크는 결', line: '한쪽이 자연스럽게 기대고 다른 쪽이 받아주는 그림입니다. 받는 쪽이 고마움을 말로 하면 오래 갑니다.' },
    geukAB: { love: -4, friend: -2, work: 2, label: '누르는 결', line: '한쪽이 다른 쪽을 조이고 있습니다. 일에서는 긴장이 성과가 되지만 사적으로는 서운함이 쌓입니다.' },
    geukBA: { love: -3, friend: -2, work: 2, label: '눌리는 결', line: '눌리는 쪽이 말을 아끼고 있습니다. 그 침묵이 오해로 쌓이기 전에 한 번은 꺼내야 합니다.' },
    neutral: { love: 0, friend: 0, work: 0, label: '무난한 결', line: '크게 당기지도 밀지도 않는 사이입니다. 같이 하는 일이 생기면 그때 가까워집니다.' }
  };

  function relationOf(ea, eb) {
    if (ea === eb) return REL.same;
    if (saeng(ea, eb)) return REL.saengAB;
    if (saeng(eb, ea)) return REL.saengBA;
    if (geuk(ea, eb)) return REL.geukAB;
    if (geuk(eb, ea)) return REL.geukBA;
    return REL.neutral;
  }

  /* 띠 관계: 육합 +, 충 - */
  var HAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  function branchRel(a, b) {
    if (a == null || b == null) return { score: 0, label: '', line: '' };
    var d = ((a - b) % 12 + 12) % 12;
    if (d === 0) return { score: 2, label: '같은 띠', line: '같은 띠라 생활 리듬이 비슷합니다. 편한 대신 자극이 적어요.' };
    if (d === 6) return { score: -7, label: '서로 반대 띠', line: '정반대 띠라 처음엔 끌리고 나중엔 부딪히는 조합입니다.' };
    for (var i = 0; i < HAP.length; i++) {
      if ((a === HAP[i][0] && b === HAP[i][1]) || (a === HAP[i][1] && b === HAP[i][0])) {
        return { score: 6, label: '육합 띠', line: '띠가 서로 맞물리는 조합이라 오래 볼수록 편해집니다.' };
      }
    }
    return { score: 0, label: '', line: '' };
  }

  /* ---------------- 시드 RNG ---------------- */
  function xmur3(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = h << 13 | h >>> 19;
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------------- 유형 ---------------- */
  var TYPES = {
    '운명 콤비': { emoji: '🔥', tag: '말 안 해도 통하는 사이', desc: '한 명이 말을 꺼내기 전에 다른 한 명이 이미 고개를 끄덕이는 조합입니다. 같이 있으면 일이 빨리 굴러가고, 주변에서 “둘이 뭐 먹고 사니”라는 말을 듣습니다.' },
    '티격태격 단짝': { emoji: '🌶️', tag: '싸우면서 더 가까워지는 사이', desc: '취향도 말투도 달라서 잔소리가 끊이지 않는데, 그 잔소리가 곧 애정입니다. 남이 못 알아듣는 농담을 둘만 알아듣습니다.' },
    '든든한 편': { emoji: '🛟', tag: '한 명이 기대면 다른 한 명이 받는다', desc: '한쪽이 흔들릴 때 다른 쪽이 조용히 자리를 잡아주는 관계입니다. 화려하진 않지만 오래 가는 쪽은 늘 이 조합입니다.' },
    '느슨한 동료': { emoji: '🫱', tag: '가끔 만나면 딱 좋은 사이', desc: '매일 붙어 있으면 서로 피곤하지만, 한 달에 한 번 만나면 세 시간이 순식간에 갑니다. 거리 두는 게 이 관계의 기술입니다.' },
    '한쪽만 애쓰는 사이': { emoji: '🫠', tag: '마음의 온도차가 있는 사이', desc: '한 명은 이미 마음을 다 열었는데 다른 한 명은 아직 문가에 서 있습니다. 이 차이가 서운함으로 쌓이기 전에 말로 확인해야 합니다.' },
    '묘하게 끌리는 사이': { emoji: '🧲', tag: '설명은 안 되는데 자꾸 보게 된다', desc: '취향도 생활도 다른데 자꾸 눈이 갑니다. 이 관계는 논리로 설명되지 않으니, 설명하려 들면 오히려 어긋납니다.' },
    '오래된 가족': { emoji: '🏡', tag: '말 안 해도 편한 사이', desc: '예의를 차리지 않아도 서운하지 않은 몇 안 되는 관계입니다. 대신 고마움을 말로 표현하는 걸 잊기 쉬워요.' },
    '서로 다른 세계': { emoji: '🌗', tag: '다르지만 각자 잘 크는 사이', desc: '같이 있으면 서로의 세계가 넓어집니다. 다만 같은 결정을 같이 내리려 하면 힘들어지니, 각자 영역을 인정하는 게 좋습니다.' }
  };

  /* ---------------- 문구 사전 ---------------- */
  var LOVE = {
    hi: [
      '지금 이 온도면 대놓고 표현해도 됩니다. 안 해서 후회하는 쪽이 더 큽니다.',
      '말이 필요 없을 만큼 편안한 조합입니다. 다만 편한 것에 기대어 표현을 아끼면 서운함이 남아요.'
    ],
    mid: [
      '끌림은 있는데 서로 한 발씩 물러서 있습니다. 먼저 한 걸음 내딛는 쪽이 유리합니다.',
      '설렘과 안정 사이 어딘가입니다. 자주 만날수록 좋아지고, 뜸해지면 금방 식는 조합이에요.'
    ],
    lo: [
      '지금은 연애보다 친구가 어울리는 조합입니다. 억지로 선을 넘으면 관계 전체가 어색해집니다.',
      '끌림이 약한 게 아니라 타이밍이 안 맞은 겁니다. 지금 밀면 오히려 멀어져요.'
    ]
  };
  var FRIEND = {
    hi: [
      '같이 있으면 시간이 빨리 갑니다. 여행·모임·동네 한 바퀴 다 잘 맞는 조합이에요.',
      '말이 잘 통하는 조합입니다. 다만 한쪽이 약속을 가볍게 잡으면 서운함이 쌓이니 시간은 꼭 지키세요.'
    ],
    mid: [
      '자주 안 만나도 한 번 만나면 어색하지 않은 사이입니다. 무리하게 붙지 않는 게 이 관계의 요령이에요.',
      '좋은 동네 친구. 깊어지려면 둘만의 공통 관심사를 하나 만들어야 합니다.'
    ],
    lo: [
      '관심사가 달라서 얘기가 짧아집니다. 공통 화제를 찾기보다 각자의 이야기를 들어주는 쪽이 낫습니다.',
      '거리를 둘 때 더 편한 사이입니다. 억지로 가까워지려 하면 둘 다 피곤해져요.'
    ]
  };
  var WORK = {
    hi: [
      '일에서는 서로의 빈칸을 정확히 채워줍니다. 한 명이 기획하면 한 명이 끝냅니다.',
      '이 조합으로 프로젝트를 하면 속도가 붙습니다. 다만 공을 나누는 말을 아끼면 틀어집니다.'
    ],
    mid: [
      '역할만 나누면 잘 굴러갑니다. 둘 다 비슷한 일을 하려 하면 마찰이 생겨요.',
      '일하는 속도가 달라서 답답함이 생깁니다. 마감일만이라도 미리 맞춰 두세요.'
    ],
    lo: [
      '같은 일을 시키면 방식이 달라 부딪힙니다. 업무를 정확히 쪼개야 합니다.',
      '일로 엮이면 손해를 볼 수 있는 조합입니다. 대신 서로의 영역을 인정하면 크게 다툴 일은 없어요.'
    ]
  };
  var PACK = {
    hi: [
      '팩폭 한 마디: 둘이 너무 잘 맞아서 주변 사람들이 조금 겉돕니다.',
      '팩폭 한 마디: 편하다는 이유로 예의를 빼먹는 순간 이 관계도 흔들립니다.',
      '팩폭 한 마디: 둘 다 “먼저 연락한 쪽이 지는 거야”를 하고 있습니다.'
    ],
    mid: [
      '팩폭 한 마디: 서로 괜찮은 척하면서 속으로 계산을 하고 있습니다.',
      '팩폭 한 마디: 연락이 뜸한 이유는 바빠서가 아니라 우선순위가 아니어서입니다.',
      '팩폭 한 마디: 한 명은 친구라고 생각하고 다른 한 명은 “썸”이라고 생각할 수 있습니다.'
    ],
    lo: [
      '팩폭 한 마디: 애매하게 굴면 둘 다 시간만 버립니다.',
      '팩폭 한 마디: 상대의 빈자리를 내가 채우려 하면 결국 나만 지칩니다.',
      '팩폭 한 마디: 지금 필요한 건 노력이 아니라 솔직한 확인 한 번입니다.'
    ]
  };
  var ADVICE = [
    '싸우면 당일 밤 11시 전에 한 마디라도 꺼내 두세요. 다음 날로 넘기면 그게 진짜 서운함이 됩니다.',
    '고마운 일은 다음 만남으로 미루지 말고 그 자리에서 말하세요. 이 조합은 그걸 기억합니다.',
    '둘 다 결정을 미루는 편이라 데이트 코스는 한 명이 정하고 다른 한 명이 보태는 식이 좋습니다.',
    '돈 얘기는 나중에 하지 말고 처음에 하세요. 이 관계는 그게 오히려 편합니다.',
    '각자 혼자 있는 시간을 하루 한 시간은 지켜 주세요. 그게 관계를 오래 가게 합니다.',
    '연락 텀은 서로 다르게 느낍니다. “나는 하루 두 번은 연락하고 싶어”처럼 숫자로 말해보세요.',
    '같이 하는 일에서는 역할을 미리 종이에 적어 두세요. 말로만 나누면 꼭 겹칩니다.'
  ];

  function band(score) { return score >= 82 ? 'hi' : (score >= 66 ? 'mid' : 'lo'); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function parseBirth(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3] };
  }

  function personInfo(p) {
    var info = { name: (p.name || '').trim() || '이름없음', birth: parseBirth(p.birth) };
    var SC = root.SajuCore;
    if (info.birth && SC) {
      try {
        var s = SC.buildSaju({ name: info.name, y: info.birth.y, m: info.birth.m, d: info.birth.d, hour: null, gender: 'm' });
        info.elem = s.counts ? s.counts.slice() : [0, 0, 0, 0, 0];
        info.dayElem = s.dayMaster ? ELEM_KO.indexOf(s.dayMaster.elem) : null;
        info.dayBranch = s.pillars && s.pillars.day ? s.pillars.day.branch : null;
        info.dayMaster = s.dayMaster ? (s.dayMaster.stem + s.dayMaster.elem) : '';
        info.dayTitle = s.dayMaster ? s.dayMaster.title : '';
        info.strength = s.strength ? s.strength.label : '';
        info.zodiac = s.zodiac || '';
        info.top = s.strongest ? s.strongest.name : '';
        info.weak = s.weakest ? s.weakest.name : '';
        info.ganji = s.names ? (s.names.year + ' ' + s.names.month + ' ' + s.names.day) : '';
      } catch (e) { info.birth = info.birth || null; }
    }
    return info;
  }

  function buildChemi(input) {
    var a = personInfo(input.a || {});
    var b = personInfo(input.b || {});
    var seedBase = (a.name + '|' + (a.birth ? a.birth.y + '-' + a.birth.m + '-' + a.birth.d : 'x')) + '¶' +
      (b.name + '|' + (b.birth ? b.birth.y + '-' + b.birth.m + '-' + b.birth.d : 'x'));
    var rng = mulberry32(xmur3(seedBase));

    var base = 58 + Math.floor(rng() * 30);
    var rel = REL.neutral, br = { score: 0, label: '', line: '' };
    var hasSaju = !!(a.dayElem != null && b.dayElem != null);
    if (hasSaju) {
      rel = relationOf(a.dayElem, b.dayElem);
      br = branchRel(a.dayBranch, b.dayBranch);
    }

    var love = clamp(Math.round(base + rng() * 14 - 7 + rel.love + (br.score * 0.8)), 25, 98);
    var friend = clamp(Math.round(base + rng() * 14 - 7 + rel.friend + (br.score * 0.6)), 25, 98);
    var work = clamp(Math.round(base + rng() * 12 - 6 + rel.work), 25, 98);
    var total = Math.round(love * 0.42 + friend * 0.33 + work * 0.25);

    var lb = band(love), fb = band(friend), wb = band(work);
    var loveLine = pick(rng, LOVE[lb]);
    var friendLine = pick(rng, FRIEND[fb]);
    var workLine = pick(rng, WORK[wb]);
    var pack = pick(rng, PACK[lb]);
    var advice = [pick(rng, ADVICE), pick(rng, ADVICE)];
    if (advice[0] === advice[1]) advice[1] = ADVICE[(ADVICE.indexOf(advice[0]) + 3) % ADVICE.length];

    /* 유형 고르기 */
    var typeName;
    if (total >= 85) typeName = '운명 콤비';
    else if (love >= 78 && friend >= 74) typeName = '묘하게 끌리는 사이';
    else if (friend >= 80) typeName = '오래된 가족';
    else if (love >= 70 && friend < 66) typeName = '티격태격 단짝';
    else if (work >= 76 && love < 66) typeName = '든든한 편';
    else if (total >= 68) typeName = '느슨한 동료';
    else if (love < 55 && friend < 60) typeName = '서로 다른 세계';
    else typeName = '한쪽만 애쓰는 사이';
    var type = TYPES[typeName];

    var relLine = hasSaju
      ? ('일간 오행으로 보면 ' + a.name + '님은 ' + ELEM_KO[a.dayElem] + ', ' + b.name + '님은 ' + ELEM_KO[b.dayElem] + ' — ' + rel.label + '입니다. ' + rel.line)
      : '생년월일을 넣지 않아 이름으로만 계산했어요. 두 사람 생일을 넣으면 오행·띠 관계까지 반영됩니다.';
    var brLine = (hasSaju && br.label) ? (br.label + ' · ' + br.line) : '';

    var summary = a.name + ' × ' + b.name + ' — 총 케미 ' + total + '점(' + typeName + '). 연애 ' + love + ' · 우정 ' + friend + ' · 직장 ' + work + '.';

    var plain = [
      '💘 ' + a.name + ' × ' + b.name + ' 궁합',
      '총 케미 ' + total + '점 · ' + typeName,
      '',
      '💕 연애 케미 ' + love + '점 — ' + loveLine,
      '🤝 우정 케미 ' + friend + '점 — ' + friendLine,
      '💼 직장 케미 ' + work + '점 — ' + workLine,
      '',
      type.tag,
      type.desc,
      '',
      pack,
      '',
      '[관계의 결] ' + relLine,
      (brLine ? '[띠] ' + brLine : ''),
      '',
      '[이렇게 해보세요]'
    ].concat(advice.map(function (x) { return '· ' + x; })).concat(['', '재미로 보는 궁합입니다.']).join('\n').replace(/\n{3,}/g, '\n\n');

    return {
      input: {
        a: { name: a.name, birth: a.birth },
        b: { name: b.name, birth: b.birth }
      },
      people: { a: a, b: b },
      scores: { love: love, friend: friend, work: work, total: total },
      bands: { love: lb, friend: fb, work: wb },
      lines: { love: loveLine, friend: friendLine, work: workLine, pack: pack, relation: relLine, branch: brLine },
      type: { name: typeName, emoji: type.emoji, tag: type.tag, desc: type.desc },
      advice: advice,
      hasSaju: hasSaju,
      summary: summary,
      plain: plain
    };
  }

  root.ChemiCore = {
    buildChemi: buildChemi,
    parseBirth: parseBirth,
    TYPES: TYPES
  };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
