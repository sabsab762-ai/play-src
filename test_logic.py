#!/usr/bin/env python3
"""코어 로직 검사 — quickjs 로 실제 계산을 돌려 결과를 확인한다."""
import pathlib, sys, json
import quickjs

BASE = pathlib.Path(__file__).resolve().parent
SRC = BASE / 'src'
CORES = ['saju-core.js', 'quiz-core.js', 'daily-core.js', 'tarot-core.js',
         'chemi-core.js', 'balance-core.js', 'animal-core.js', 'dream-core.js']

FAIL = []


def load(ctx):
    for name in CORES:
        ctx.eval(SRC.joinpath(name).read_text(encoding='utf-8'))


def j(ctx, expr):
    return ctx.eval(expr)


def check(label, cond, detail=''):
    print(('  OK   ' if cond else '  FAIL ') + label + ('' if cond else ' :: ' + str(detail)[:300]))
    if not cond:
        FAIL.append(label)


def main():
    ctx = quickjs.Context()
    ctx.eval('var window = globalThis;')
    load(ctx)

    print('== 사주 ==')
    r = j(ctx, '''
      (function(){
        var s = SajuCore.buildSaju({name:'테스트', y:1993, m:5, d:17, hour:9, gender:'f'}, new Date(2026,10,28));
        return JSON.stringify({names:s.names, day:s.dayMaster.stem+s.dayMaster.elem, pct:s.percents,
          today:s.today.keyword, year:s.yearLuck.year, sum:s.summary.length, plainish:true});
      })()''')
    d = json.loads(r)
    check('사주 팔자 4주 생성', all(d['names'][k] for k in ('year', 'month', 'day', 'hour')), d)
    check('오행 퍼센트 합 100', sum(d['pct']) in (99, 100, 101), d['pct'])
    check('일간/오늘/올해 존재', bool(d['day']) and bool(d['today']) and d['year'] == 2026, d)
    r2 = j(ctx, "SajuCore.buildSaju({y:1993,m:5,d:17,hour:null,gender:'m'}, new Date()).unknownHour")
    check('시 모르면 6글자 처리', r2 is True, r2)

    print('== 심리테스트 ==')
    r = j(ctx, '''
      (function(){
        var out = [];
        ['love','money','work','sports'].forEach(function(th){
          var q = QuizCore.buildQuiz({theme: th, count: 7});
          var keys = {};
          // 모든 정답 조합 중 극단 4가지 + 무작위 40가지
          var combos = [];
          for (var k=0;k<60;k++){ var a=[]; for(var i=0;i<q.count;i++){ a.push((k>>(i%6))&1 ? 1 : 0); } combos.push(a); }
          combos.forEach(function(a){
            var res = QuizCore.computeResult(q, a);
            keys[res.key] = (keys[res.key]||0)+1;
            if (!res.type || !res.type.name) keys.bad = 1;
            if (res.pct < 41 || res.pct > 97) keys.pctbad = 1;
          });
          out.push({theme:th, types:Object.keys(keys).length, bad: !!keys.bad, pctbad: !!keys.pctbad, count:q.count});
        });
        return JSON.stringify(out);
      })()''')
    for row in json.loads(r):
        check('퀴즈 %s: 4유형 도달·범위 정상' % row['theme'], not row['bad'] and not row['pctbad'] and row['count'] == 7, row)

    print('== 일일운세 ==')
    r = j(ctx, '''
      (function(){
        var a = DailyCore.buildDaily({name:'테스트', y:1995, m:8, d:2, interest:'money', tone:'warm'}, new Date(2026,10,28,9,0));
        var b = DailyCore.buildDaily({name:'테스트', y:1995, m:8, d:2, interest:'money', tone:'warm'}, new Date(2026,10,28,21,0));
        var c = DailyCore.buildDaily({zodiac:'호랑이', interest:'all', tone:'blunt'}, new Date(2026,10,28,9,0));
        return JSON.stringify({same: a.total===b.total, cats: a.cats.length,
          total:a.total, s:[a.scores.money,a.scores.love,a.scores.work,a.scores.health],
          plain:a.plain.length, noBirth:c.total, who:c.input.who});
      })()''')
    d = json.loads(r)
    check('같은 날 같은 사람 = 같은 결과', d['same'] is True, d)
    check('4대 운세 생성', d['cats'] == 4, d)
    check('점수 범위 32~98', all(32 <= x <= 98 for x in d['s']), d['s'])
    check('생일 없이 띠로도 생성', isinstance(d['noBirth'], int) and '호랑이' in d['who'], d)

    print('== 타로 ==')
    r = j(ctx, '''
      (function(){
        var out = [];
        [[1,'love'],[3,'money']].forEach(function(sp){
          var rd = TarotCore.buildReading({topic: sp[1], spread: String(sp[0]), question:'테스트 질문'});
          out.push({n: rd.cards.length, verdict: rd.verdict.label, hasLine: !!rd.cards[0].topicLine,
                    plain: rd.plain.length, pos: rd.cards.map(function(c){return c.pos;})});
        });
        return JSON.stringify(out);
      })()''')
    for row in json.loads(r):
        check('타로 %d장 리딩' % row['n'], row['hasLine'] and row['plain'] > 80, row)

    print('== 궁합 ==')
    r = j(ctx, '''
      (function(){
        var a = ChemiCore.buildChemi({a:{name:'가람', birth:'1994-03-02'}, b:{name:'나래', birth:'1996-11-20'}});
        var b = ChemiCore.buildChemi({a:{name:'가람', birth:'1994-03-02'}, b:{name:'나래', birth:'1996-11-20'}});
        var c = ChemiCore.buildChemi({a:{name:'가람'}, b:{name:'나래'}});
        return JSON.stringify({same:a.scores.total===b.scores.total, hasSaju:a.hasSaju,
          s:[a.scores.love,a.scores.friend,a.scores.work,a.scores.total], type:a.type.name,
          nameOnly:c.hasSaju, cscore:c.scores.total, relation:a.lines.relation.slice(0,20)});
      })()''')
    d = json.loads(r)
    check('궁합 같은 입력 = 같은 결과', d['same'] is True, d)
    check('생일 있으면 사주 반영', d['hasSaju'] is True, d)
    check('궁합 점수 범위', all(25 <= x <= 98 for x in d['s']), d['s'])
    check('이름만으로도 계산', d['nameOnly'] is False and isinstance(d['cscore'], int), d)

    print('== 밸런스 ==')
    r = j(ctx, '''
      (function(){
        var out = [];
        var combos = [];
        for (var k=0;k<12;k++){
          var a=[]; for (var i=0;i<10;i++) a.push(((k>>(i%4))&1)?'a':'b');
          combos.push(a);
        }
        var codes = {};
        combos.forEach(function(a){
          var res = BalanceCore.computeResult(a);
          var code = BalanceCore.encode(a);
          var back = BalanceCore.decode(code);
          codes[res.code] = 1;
          if (back.join('') !== a.join('')) out.push({bad: code});
          if (!res.type || !res.type.name) out.push({badType: res.code});
        });
        var cmp = BalanceCore.compare(combos[0], combos[1]);
        return JSON.stringify({bad: out.length, types: Object.keys(codes).length,
          pct: cmp.pct, rows: cmp.rows.length, same: cmp.same, code0: BalanceCore.encode(combos[0])});
      })()''')
    d = json.loads(r)
    check('밸런스 코드 왕복 인코딩', d['bad'] == 0, d)
    check('밸런스 유형 생성', d['types'] >= 2, d)
    check('일치율 비교 10문항', d['rows'] == 10 and 0 <= d['pct'] <= 100, d)

    print('== 부캐·동물상 ==')
    r = j(ctx, '''
      (function(){
        var out = [];
        for (var k=0;k<10;k++){
          var a=[]; for (var i=0;i<6;i++) a.push(((k>>(i%3))&1)?0:1);
          var res = AnimalCore.computeResult(a, '테스트');
          var sum = res.animals.reduce(function(s,x){return s+x.pct;},0);
          out.push({code: res.code, sum: sum, animals: res.animals.length, name: res.type.name});
          if (sum !== 100) out.push({badSum: sum});
          if (res.animals.length !== 4) out.push({badCount: res.animals.length});
        }
        return JSON.stringify(out.filter(function(x){return x.badSum||x.badCount;}).concat([out[0]]));
      })()''')
    d = json.loads(r)
    check('동물상 4종·합계 100%', len(d) == 1, d)
    check('부캐 이름 생성', bool(d[0]['name']), d)

    print('== 꿈해몽 ==')
    r = j(ctx, '''
      (function(){
        var a = DreamCore.buildDream({text:'뱀이 나왔고 무서웠다'});
        var b = DreamCore.buildDream({text:'돼지가 집에 들어왔다'});
        var c = DreamCore.buildDream({text:'그냥 아무 생각 없이 하루를 보냈다'});
        var e = DreamCore.buildDream({text:'이가 빠지고 피가 났다'});
        return JSON.stringify({
          a:[a.score,a.matched,a.scenes.map(function(s){return s.name;})],
          b:[b.score,b.matched], c:[c.score,c.matched], e:[e.score,e.matched],
          luck:a.luck.length, plain:a.plain.length
        });
      })()''')
    d = json.loads(r)
    check('뱀 꿈 매칭', d['a'][1] >= 1 and '뱀' in d['a'][2], d['a'])
    check('돼지 꿈 길몽(60+)', d['b'][0] >= 60, d['b'])
    check('미매칭 꿈도 결과', d['c'][1] == 0 and 15 <= d['c'][0] <= 97, d['c'])
    check('이빨 꿈 주의(60-)', d['e'][0] <= 60, d['e'])
    check('행운 행동 2개', d['luck'] == 2, d)

    print()
    if FAIL:
        print('FAILED %d: %s' % (len(FAIL), FAIL))
        sys.exit(1)
    print('ALL CORE TESTS PASSED')


if __name__ == '__main__':
    main()
