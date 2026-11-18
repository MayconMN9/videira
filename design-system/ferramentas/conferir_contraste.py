"""Confere o contraste WCAG dos pares de relatorio-contraste.md com os valores atuais de tokens.json.

Cada linha do relatório diz o tema, o par (frente / fundo) e o mínimo exigido:
4,5:1 para texto, 3:1 para bordas, ícones e anéis de foco, 7:1 para texto nos
temas de alto contraste. O script recalcula todos os pares e aponta os que
ficaram abaixo do mínimo. Só usa a biblioteca padrão do Python.

Uso, na raiz do repositório:
    python3 design-system/ferramentas/conferir_contraste.py              # só confere
    python3 design-system/ferramentas/conferir_contraste.py --atualizar  # confere e reescreve a tabela

Sai com código 1 se algum par falhar, para poder rodar na integração contínua.
"""
import json
import re
import sys
from pathlib import Path

DS = Path(__file__).resolve().parent.parent
REPORT = DS / 'relatorio-contraste.md'
TOKENS = json.loads((DS / 'tokens.json').read_text(encoding='utf-8'))
THEMES = [t['id'] for t in TOKENS['color']['themes']]
COLORS = {t['name']: t['value'] for t in TOKENS['color']['tokens']}


def resolve(name, theme, depth=0):
    value = COLORS[name]
    if isinstance(value, dict):
        value = value.get(theme, value[THEMES[0]])
    alias = re.fullmatch(r'\{(.+)\}', value)
    if alias:
        if depth > 16:
            raise ValueError(f'alias em ciclo: {name}')
        return resolve(alias.group(1), theme, depth + 1)
    return value.lower()


def rgba(hex_color):
    h = hex_color.lstrip('#')
    if len(h) in (3, 4):
        h = ''.join(c * 2 for c in h)
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
    return r, g, b, a


def over(front, back):
    r1, g1, b1, a = front
    r2, g2, b2, _ = back
    return (r1 * a + r2 * (1 - a), g1 * a + g2 * (1 - a), b1 * a + b2 * (1 - a), 1.0)


def luminance(rgb):
    def channel(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (channel(c) for c in rgb[:3])
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(front_hex, back_hex, theme):
    back = rgba(back_hex)
    if back[3] < 1:
        back = over(back, rgba(resolve('bg-base', theme)))
    front = over(rgba(front_hex), back)
    l1, l2 = sorted((luminance(front), luminance(back)), reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)


def main():
    update = '--atualizar' in sys.argv
    lines = REPORT.read_text(encoding='utf-8').splitlines()
    out, failures, checked = [], [], 0
    for line in lines:
        cells = [c.strip() for c in line.strip().strip('|').split('|')] if line.startswith('|') else []
        if len(cells) == 7 and cells[0] in THEMES:
            theme, pair, _, _, _, minimum, _ = cells
            # o fundo pode trazer uma nota entre parênteses, como "(marca)" ou "(borda do botão)"
            front_name, back_name = (re.sub(r'\s*\(.*\)$', '', p).strip() for p in pair.split(' / '))
            front, back = resolve(front_name, theme), resolve(back_name, theme)
            need = float(minimum.split(':')[0])
            ratio = contrast(front, back, theme)
            ok = ratio >= need
            checked += 1
            if not ok:
                failures.append(f'{theme}: {pair} = {ratio:.2f}:1 (mínimo {minimum})')
            line = f'| {theme} | {pair} | {front} | {back} | {ratio:.2f}:1 | {minimum} | {"sim" if ok else "NÃO"} |'
        out.append(line)
    if update:
        REPORT.write_text('\n'.join(out) + '\n', encoding='utf-8')
    print(f'{checked} pares conferidos, {len(failures)} abaixo do mínimo.')
    for failure in failures:
        print('  -', failure)
    sys.exit(1 if failures else 0)


if __name__ == '__main__':
    main()
