#!/usr/bin/env python3
"""Build 김카마 놀이터: inline src/*.js into src/shell.html -> index.html"""
import os, sys

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, 'src')
ORDER = [
    'core.js',
    'saju-core.js',
    'quiz-core.js',
    'daily-core.js',
    'tarot-core.js',
    'chemi-core.js',
    'balance-core.js',
    'animal-core.js',
    'dream-core.js',
    'app.js',
]


def main():
    with open(os.path.join(SRC, 'shell.html'), encoding='utf-8') as f:
        shell = f.read()

    parts = []
    for name in ORDER:
        with open(os.path.join(SRC, name), encoding='utf-8') as f:
            parts.append('/* ===== ' + name + ' ===== */\n' + f.read())
    js = '\n'.join(parts)

    if '/*__APP_JS__*/' not in shell:
        sys.exit('placeholder /*__APP_JS__*/ missing in shell.html')
    out = shell.replace('/*__APP_JS__*/', js)
    with open(os.path.join(BASE, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(out)
    with open(os.path.join(BASE, '.build-app.js'), 'w', encoding='utf-8') as f:
        f.write(js)
    print('wrote index.html', len(out), 'chars · js', len(js), 'chars')


if __name__ == '__main__':
    main()
