/* =====================================================================
   animal-core · 🐾 부캐·동물상 자판기 (DOM 의존 없음)

   - 질문 6개 → 3축(사람/혼자 · 상상/현실 · 계획/즉흥) → 8가지 부캐
   - 부캐마다 동물상 4종과 비율, 한 줄 밈, 궁합 부캐를 줍니다.
   - 같은 답이면 같은 결과(시드 고정). 재미용 콘텐츠입니다.
   ===================================================================== */
(function (root) {
  'use strict';

  var Q = [
    {
      axis: 0,
      q: '약속이 갑자기 취소됐다. 솔직한 내 속마음은?',
      o: [
        { t: '아쉽다. 다른 사람 불러서라도 나간다', v: 1 },
        { t: '좋다. 오늘 하루가 통째로 내 것이 됐다', v: -1 }
      ]
    },
    {
      axis: 0,
      q: '새벽 2시, 가장 하고 싶은 건?',
      o: [
        { t: '누군가와 통화하거나 단톡방에 말 걸기', v: 1 },
        { t: '이어폰 끼고 혼자 영상·음악 정주행', v: -1 }
      ]
    },
    {
      axis: 1,
      q: '길을 걷다 낯선 골목을 만나면?',
      o: [
        { t: '저 안에 뭐가 있을지 상상하며 들어가 본다', v: 1 },
        { t: '지도부터 켜서 이 길이 어디로 나는지 확인한다', v: -1 }
      ]
    },
    {
      axis: 1,
      q: '영화를 보고 나서 남는 건?',
      o: [
        { t: '“저 장면이면 실제로 어떻게 될까” 같은 상상', v: 1 },
        { t: '스토리보다 현실적인 디테일과 설정', v: -1 }
      ]
    },
    {
      axis: 2,
      q: '여행 전날 밤, 내 가방은?',
      o: [
        { t: '체크리스트대로 다 싸 두고 잠든다', v: -1 },
        { t: '아침에 대충 챙기고 나선다', v: 1 }
      ]
    },
    {
      axis: 2,
      q: '갑자기 생긴 하루 휴가, 나는?',
      o: [
        { t: '그 자리에서 끌리는 대로 움직인다', v: 1 },
        { t: '미뤄둔 일 목록을 하나씩 지운다', v: -1 }
      ]
    }
  ];

  var TYPES = {
    'ENJ': {
      key: 'ENJ', name: '기획형 흥부자', emoji: '🎪', tag: '판은 내가 벌이고 마무리도 내가 한다',
      desc: '사람이 많을수록 신나고, 그 판을 머릿속으로 이미 다 그려놓습니다. 모임을 만들면 진행표까지 짜는 타입이라 사람들이 “너 없으면 안 돌아가”라고 말합니다.',
      meme: '“내가 계획한 건 재밌어. 안 재밌으면 네가 이상한 거야.”',
      traits: ['모임 기획', '진행 총괄', '텐션 담당'],
      caution: '계획대로 안 흘러가면 은근히 예민해집니다. 30%는 비워 두세요.',
      match: '내 멋대로 관찰자',
      animals: [
        { n: '미어캣', e: '🐹', d: '다 같이 서서 상황 파악하고 제일 먼저 경계하는 역할' },
        { n: '수달', e: '🦦', d: '물만 보면 들뜨고 사람만 보면 말리는 타입' },
        { n: '앵무새', e: '🦜', d: '분위기 살리는 입담, 한 번 열면 안 멈춤' },
        { n: '사자', e: '🦁', d: '무리 앞에 서면 목소리가 달라지는 리더' }
      ]
    },
    'ENP': {
      key: 'ENP', name: '즉흥 아이디어 뱅크', emoji: '🎈', tag: '일단 재밌으면 하고 본다',
      desc: '머릿속에 아이디어가 줄 서 있고, 그중 하나를 그 자리에서 시작합니다. 계획은 없지만 사람을 끌어당기는 힘은 최고라, 어느새 판이 커져 있습니다.',
      meme: '“이거 진짜 재밌을 것 같은데? 일단 해보자.”(준비는 안 함)',
      traits: ['번뜩임', '분위기 메이커', '말발'],
      caution: '벌여 놓은 일이 많습니다. 오늘 하나만 끝내도 충분해요.',
      match: '조용한 설계자',
      animals: [
        { n: '다람쥐', e: '🐿️', d: '이것저것 모으다가 까먹는 재주꾼' },
        { n: '강아지', e: '🐶', d: '누구든 일단 반가운 타입' },
        { n: '원숭이', e: '🐵', d: '새로운 거 보면 손이 먼저 나감' },
        { n: '여우', e: '🦊', d: '말로 분위기를 바꾸는 재주' }
      ]
    },
    'ERJ': {
      key: 'ERJ', name: '현실 챙김 대장', emoji: '📋', tag: '말없이 다 해놓고 “어? 이건 내가” 한다',
      desc: '사람을 챙기면서 동시에 현실도 챙깁니다. 약속 시간 10분 전 도착, 예약은 미리, 계산서는 미리 확인. 이 타입이 있는 모임은 사고가 안 납니다.',
      meme: '“그거 내가 예약했어.” (이미 일주일 전에)',
      traits: ['준비성', '책임감', '체크리스트'],
      caution: '남이 못 챙기는 게 답답해 혼자 다 합니다. 하나는 놓아도 됩니다.',
      match: '혼자 상상하는 몽상가',
      animals: [
        { n: '개미', e: '🐜', d: '조용히 쌓아서 어느새 다 해놓는 타입' },
        { n: '말', e: '🐴', d: '맡은 일은 끝까지 끌고 가는 체력' },
        { n: '개', e: '🐕', d: '사람 챙기는 게 본능' },
        { n: '곰', e: '🐻', d: '묵묵히 자리를 지키는 존재감' }
      ]
    },
    'ERP': {
      key: 'ERP', name: '현장 해결사', emoji: '🔧', tag: '일단 뛰고 보는 몸으로 하는 사람',
      desc: '앉아서 회의하는 것보다 몸으로 부딪히는 걸 좋아합니다. 말보다 결과로 보여주고, 사람들과 어울리며 그 자리에서 문제를 풉니다.',
      meme: '“말로 하지 말고 한번 해보자.”',
      traits: ['추진력', '순발력', '현장 감각'],
      caution: '빠르게 가다 방향이 틀리면 크게 돌아옵니다. 시작 전 10분만 확인하세요.',
      match: '기획형 흥부자',
      animals: [
        { n: '보더콜리', e: '🐕‍🦺', d: '시키지 않아도 알아서 뛰는 타입' },
        { n: '수달', e: '🦦', d: '놀면서도 결과를 만든다' },
        { n: '까치', e: '🐦', d: '소식 빠르고 행동 빠름' },
        { n: '호랑이', e: '🐯', d: '한 번 물면 놓지 않는 추진력' }
      ]
    },
    'INJ': {
      key: 'INJ', name: '조용한 설계자', emoji: '📐', tag: '말은 적은데 이미 다 짜놨다',
      desc: '사람들 사이에 있으면서도 머릿속은 늘 다음 수를 계산합니다. 앞에 나서기보다 뒤에서 판을 짜고, 결정적인 순간에 정확한 한마디를 던집니다.',
      meme: '“그거 3주 전에 말했어.”(정말로 말했었음)',
      traits: ['전략', '관찰', '기록'],
      caution: '공을 인정받지 못할 때가 있습니다. 결과를 한 줄로 공유하는 습관을 들이세요.',
      match: '즉흥 아이디어 뱅크',
      animals: [
        { n: '부엉이', e: '🦉', d: '밤에 제일 또렷해지는 관찰자' },
        { n: '고양이', e: '🐈', d: '부르면 안 오지만 알고는 있음' },
        { n: '여우', e: '🦊', d: '계산 빠르고 뒷걸음도 빠름' },
        { n: '늑대', e: '🐺', d: '무리에 있지만 늘 혼자인 그 느낌' }
      ]
    },
    'INP': {
      key: 'INP', name: '혼자 상상하는 몽상가', emoji: '☁️', tag: '머릿속에서 이미 세계를 두 개 굴린다',
      desc: '혼자 있는 시간에 상상이 폭발합니다. 아이디어와 감수성이 깊고, 혼자 만든 세계가 나중에 콘텐츠가 됩니다. 사람은 적게, 깊게 만납니다.',
      meme: '“그거 내가 꿈에서 봤어.”(진짜로 봄)',
      traits: ['상상력', '감수성', '몰입'],
      caution: '시작을 계속 미룹니다. 초안이라도 오늘 한 장 만들어 두세요.',
      match: '현실 챙김 대장',
      animals: [
        { n: '코알라', e: '🐨', d: '하루 20시간을 꿈꾸는 타입' },
        { n: '고양이', e: '🐈‍⬛', d: '혼자 있는 게 제일 편한 존재' },
        { n: '토끼', e: '🐰', d: '겁은 많은데 상상은 큼' },
        { n: '사슴', e: '🦌', d: '조용하고 예민하지만 한 번에 멀리 감' }
      ]
    },
    'IRJ': {
      key: 'IRJ', name: '조용한 관리자', emoji: '🗂️', tag: '소리 없이 다 정리되어 있는 사람',
      desc: '혼자서도 계획대로 해내고, 남의 일도 조용히 정리해 둡니다. 티를 내지 않아서 잘 모르지만, 이 사람이 빠지면 팀이 흔들립니다.',
      meme: '“그거 내가 정리해놨어.”(폴더까지 정리함)',
      traits: ['꼼꼼함', '지속력', '신뢰'],
      caution: '혼자 다 해결하려다 지칩니다. 도움을 요청하는 것도 실력입니다.',
      match: '현장 해결사',
      animals: [
        { n: '거북이', e: '🐢', d: '느려도 절대 안 멈추는 타입' },
        { n: '개미', e: '🐜', d: '혼자서도 끝까지 해내는 성실함' },
        { n: '펭귄', e: '🐧', d: '추운 데서도 자기 자리를 지킴' },
        { n: '곰', e: '🐻', d: '겨울엔 조용히, 필요할 땐 강하게' }
      ]
    },
    'IRP': {
      key: 'IRP', name: '내 멋대로 관찰자', emoji: '🍃', tag: '흥미 없으면 안 하고, 하면 끝까지',
      desc: '남들이 뭐라 하든 내 리듬대로 삽니다. 관심 없는 일에는 손도 안 대지만, 꽂히면 밤을 새워서라도 파고듭니다.',
      meme: '“그건 좀 아닌 것 같아.”(이미 마음속으로 결정남)',
      traits: ['마이웨이', '집중력', '취향'],
      caution: '말을 아끼다 보니 무관심처럼 보입니다. 한 줄 설명을 붙여 주세요.',
      match: '기획형 흥부자',
      animals: [
        { n: '고양이', e: '🐈', d: '내키면 오고 아니면 안 오는 자유로움' },
        { n: '판다', e: '🐼', d: '내 속도가 제일 중요한 타입' },
        { n: '햄스터', e: '🐹', d: '혼자 자기 세계에서 열심히' },
        { n: '여우', e: '🦊', d: '관심 있는 것만 예리하게 파고듦' }
      ]
    }
  };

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
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function emptyAnswers() {
    var out = [];
    for (var i = 0; i < Q.length; i++) out.push(null);
    return out;
  }

  function computeResult(answers, name) {
    var sums = [0, 0, 0], counts = [0, 0, 0], i;
    for (i = 0; i < Q.length; i++) {
      var ax = Q[i].axis;
      counts[ax]++;
      if (answers[i] == null) continue;
      sums[ax] += Q[i].o[answers[i]].v;
    }
    var code = '';
    for (i = 0; i < 3; i++) {
      if (i === 0) code += sums[i] >= 0 ? 'E' : 'I';
      if (i === 1) code += sums[i] >= 0 ? 'N' : 'R';
      if (i === 2) code += sums[i] >= 0 ? 'P' : 'J';
    }
    var type = TYPES[code] || TYPES['INP'];

    /* 동물상 비율: 답 + 이름 시드로 고정 */
    var seed = xmur3(code + '|' + (name || '') + '|' + answers.join(''));
    var rng = mulberry32(seed);
    var pool = type.animals.slice();
    var out = [];
    var weights = [46 + Math.floor(rng() * 10), 22 + Math.floor(rng() * 8), 13 + Math.floor(rng() * 6), 8 + Math.floor(rng() * 5)];
    var rest = 100;
    for (i = 0; i < pool.length; i++) {
      var w = (i === pool.length - 1) ? rest : weights[i];
      rest -= w;
      out.push({ name: pool[i].n, emoji: pool[i].e, desc: pool[i].d, pct: Math.max(3, w) });
    }
    if (out.length) {
      var diff = 100 - out.reduce(function (s, x) { return s + x.pct; }, 0);
      out[0].pct = clamp(out[0].pct + diff, 1, 96);
    }

    var pcts = [];
    for (i = 0; i < 3; i++) {
      var n = counts[i] || 1;
      pcts.push(clamp(Math.round((sums[i] + n) / (2 * n) * 100), 5, 95));
    }

    var summary = (name ? name + '님의 부캐는 ' : '내 부캐는 ') + type.emoji + ' ' + type.name +
      ', 동물상은 ' + out[0].emoji + ' ' + out[0].name + ' (' + out[0].pct + '%).';

    var plain = [
      '🐾 부캐·동물상 결과' + (name ? ' — ' + name : ''),
      type.emoji + ' ' + type.name + ' (' + type.code + ')',
      type.tag,
      '',
      '[부캐 설명]',
      type.desc,
      '',
      '[동물상]',
    ].concat(out.map(function (x) {
      return '· ' + x.emoji + ' ' + x.name + ' ' + x.pct + '% — ' + x.desc;
    })).concat([
      '',
      '[한 줄 밈] ' + type.meme,
      '',
      '[포인트] ' + type.traits.join(' · '),
      '[조심] ' + type.caution,
      '[찰떡 부캐] ' + type.match,
      '',
      '재미로 보는 테스트입니다.'
    ]).join('\n');

    return {
      input: { name: (name || '').trim(), answers: answers.slice() },
      code: code,
      type: type,
      animals: out,
      mainAnimal: out[0],
      pcts: pcts,
      summary: summary,
      plain: plain
    };
  }

  root.AnimalCore = {
    Q: Q,
    TYPES: TYPES,
    emptyAnswers: emptyAnswers,
    computeResult: computeResult
  };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
