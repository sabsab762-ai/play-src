#!/usr/bin/env python3
"""검사 도구 — JS 문법(esprima) + 개인정보 문자열 + 필수 기능 확인."""
import re, sys, pathlib, esprima

BASE = pathlib.Path(__file__).resolve().parent
HTML = BASE / 'index.html'

FAIL = []


def check_syntax(html):
    blocks = re.findall(r'<script>(.*?)</script>', html, re.S)
    print('script blocks:', len(blocks))
    for i, code in enumerate(blocks):
        try:
            esprima.parseScript(code, {'tolerant': False})
            print('  block %d: OK (%d chars)' % (i, len(code)))
        except Exception as e:
            msg = str(e)
            print('  block %d: SYNTAX ERROR %s' % (i, msg[:300]))
            m = re.search(r'Line (\d+)', msg)
            if m:
                n = int(m.group(1))
                lines = code.split('\n')
                for j in range(max(0, n - 3), min(len(lines), n + 2)):
                    print('    %4d| %s' % (j + 1, lines[j][:160]))
            FAIL.append('syntax')


def check_privacy(text):
    bad = ['안성택', 'sabsab762', '1989-02-09', '1989.02.09', '3354-2681', '33542681']
    hits = []
    for b in bad:
        n = text.count(b)
        print('  %-12s %d' % (b, n))
        if n:
            hits.append(b)
    if hits:
        FAIL.append('privacy:' + ','.join(hits))
    else:
        print('  privacy: 0 hits')


def check_features(text):
    need = ['kimkamatune.github.io/play', '#saju', '#quiz', '#daily', '#tarot', '#chemi',
            '#balance', '#animal', '#dream', '결과 이미지 저장', '링크 복사', 'toBlob',
            'navigator.share', '김카마 놀이터']
    for n in need:
        ok = n in text
        print('  %-34s %s' % (n, 'OK' if ok else 'MISSING'))
        if not ok:
            FAIL.append('missing:' + n)


def main():
    html = HTML.read_text(encoding='utf-8')
    print('== syntax ==')
    check_syntax(html)
    print('== privacy (index.html) ==')
    check_privacy(html)
    print('== features ==')
    check_features(html)
    print()
    if FAIL:
        print('FAILED:', FAIL)
        sys.exit(1)
    print('ALL CHECKS PASSED')


if __name__ == '__main__':
    main()
