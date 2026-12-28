"""Makes the two font files in src/assets/fonts. Only needed again when Chinese text is added or changed.

  pip install fonttools brotli
  python scripts/make-fonts.py Archivo.ttf NotoSansSC.ttf

Both sources are the variable fonts from Google Fonts (SIL Open Font License, see the licence files next to
the results). Archivo keeps its weight and width axes, because headings and the big weight number use them.
Noto Sans SC is cut to one heavy weight and to the characters that really appear in the app's texts.
"""
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / 'assets' / 'fonts'
ZH_WEIGHT = 800


def save_subset(font, characters, name, features):
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = features
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=sorted(characters))
    subsetter.subset(font)
    font.flavor = 'woff2'
    target = OUT / name
    font.save(target)
    print(f'{name}: {target.stat().st_size / 1024:.1f} KB, {len(characters)} characters')


def main(archivo, noto):
    latin = set(range(0x20, 0x7F)) | set(range(0xA0, 0x100))
    latin |= {ord(c) for c in '–—‘’“”•…−→←↑↓€™′'}
    save_subset(TTFont(archivo), latin, 'archivo.woff2', ['kern', 'liga', 'tnum', 'lnum', 'mark', 'mkmk', 'ccmp', 'locl', 'case'])

    texts = ''.join(path.read_text(encoding='utf-8') for path in sorted((ROOT / 'src').rglob('*.ts*')) if '.test.' not in path.name)
    chinese = {ord(c) for c in re.findall('[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]', texts)}
    noto_font = instancer.instantiateVariableFont(TTFont(noto), {'wght': ZH_WEIGHT})
    save_subset(noto_font, chinese, 'noto-sans-sc-heavy.woff2', ['kern', 'locl', 'ccmp'])


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
