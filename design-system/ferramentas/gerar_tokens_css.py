"""Gera design-system/tokens.css a partir de design-system/tokens.json.

O formato é o mesmo que a página do Design System gera: um bloco por tema
(`:root, [data-theme="light"]`, depois `[data-theme="dark"]`, `light-hc` e
`dark-hc`), as medidas em `:root`, uma classe por estilo de texto e o
@font-face da Literata. Só usa a biblioteca padrão do Python.

Uso, na raiz do repositório:
    python3 design-system/ferramentas/gerar_tokens_css.py
"""
import json
import re
from pathlib import Path

DS = Path(__file__).resolve().parent.parent
TOKENS = json.loads((DS / 'tokens.json').read_text(encoding='utf-8'))
THEMES = [t['id'] for t in TOKENS['color']['themes']]


def css_value(value):
    alias = re.fullmatch(r'\{(.+)\}', value)
    return f'var(--{alias.group(1)})' if alias else value


def theme_value(token, theme):
    value = token['value']
    if isinstance(value, str):
        return value
    return value.get(theme, value[THEMES[0]])


def build():
    out = ['/* Videira Goianira — gerado a partir de tokens.json. Não edite à mão: '
           'mude tokens.json e rode ferramentas/gerar_tokens_css.py. */', '']
    for font in TOKENS['type'].get('fonts', []):
        out.append('@font-face {\n'
                   f'  font-family: "{font["family"]}";\n'
                   f'  src: url("{font["file"]}") format("woff2");\n'
                   f'  font-weight: {font["weight"]};\n'
                   f'  font-style: {font.get("style", "normal")};\n'
                   '  font-display: swap;\n}\n')
    for i, theme in enumerate(THEMES):
        selector = f':root, [data-theme="{theme}"]' if i == 0 else f'[data-theme="{theme}"]'
        lines = [f'  --{t["name"]}: {css_value(theme_value(t, theme))};' for t in TOKENS['color']['tokens']]
        lines += [f'  --{t["name"]}: {theme_value(t, theme)};' for t in TOKENS.get('shadow', {}).get('tokens', [])]
        out.append(selector + ' {\n' + '\n'.join(lines) + '\n}\n')
    root = []
    for family in ('spacing', 'radius', 'size'):
        root += [f'  --{t["name"]}: {t["value"]};' for t in TOKENS.get(family, {}).get('tokens', [])]
    root += [f'  --font-{key}: {stack};' for key, stack in TOKENS['type']['families'].items()]
    out.append(':root {\n' + '\n'.join(root) + '\n}\n')
    for group in TOKENS['type']['groups']:
        for style in group['styles']:
            family = style.get('family', group['family'])
            out.append(f'.{style["name"]} {{ font-family: var(--font-{family}); font-size: {style["fontSize"]}; '
                       f'line-height: {style["lineHeight"]}; font-weight: {style["fontWeight"]}; }}')
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    (DS / 'tokens.css').write_text(build(), encoding='utf-8')
    print('tokens.css gerado em', DS / 'tokens.css')
