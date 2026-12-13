# Project font subsetting only. Never mutate the source font.
from pathlib import Path
from io import BytesIO
from fontTools import subset
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parent
assets=root.parent.parent/'assets'
file=list((assets/'fonts').glob('*.TTF'))[0]
chars=set((root/'config-chars.txt').read_text(encoding='utf8'))
for directory in ('scripts','resources','prefabs'):
    for f in (assets/directory).rglob('*'):
        if f.suffix in {'.ts','.prefab','.fire','.json','.js'}: chars.update(f.read_text(encoding='utf8',errors='ignore'))
chars.update(chr(i) for i in range(32,256))
chars.update(chr(i) for i in range(0xff01,0xff5f))
chars.update('零一二三四五六七八九十百千万亿℃★⭐●…×＋◆·→—')
old=TTFont(file,recalcTimestamp=False)
required=set(old.getBestCmap()) & {ord(c) for c in chars}
buffer=BytesIO()
s=subset.Subsetter()
s.populate(unicodes=required)
s.subset(old)
# Reuse the snapshot timestamp so repeated builds produce the same checksum.
reference=next((assets.parent/'wechatgame').rglob('*.ttf'),None)
if reference:
    with TTFont(reference) as original:
        old['head'].modified=original['head'].modified
old.save(buffer)
font_bytes=buffer.getvalue()
assert not (required - set(TTFont(BytesIO(font_bytes)).getBestCmap()))
project=assets.parent
build=(project/'build'/'wechatgame').resolve()
if not build.is_relative_to(project.resolve()) or build == (project/'wechatgame').resolve():
    raise RuntimeError('Unexpected build path')
entry=build/'game.js'
js=entry.read_text(encoding='utf-8-sig')
if 'cc.view._maxPixelRatio = 4;' not in js and 'cc.view._maxPixelRatio = 2;' not in js:
    raise ValueError('Check Cocos Creator version and pixel ratio in game.js')
targets=[t for t in build.rglob('*') if t.is_file() and t.suffix.lower()=='.ttf']
if len(targets)!=1 or not targets[0].resolve().is_relative_to(build):
    raise RuntimeError('Expected one font in build/wechatgame')
configs={name:(project/'wechatgame'/name).read_bytes() for name in ('game.json','project.config.json')}
for t in [entry,*(build/n for n in configs)]:
    if not t.resolve().is_relative_to(build): raise ValueError('Unexpected output path')
entry.write_bytes(js.replace('cc.view._maxPixelRatio = 4;', 'cc.view._maxPixelRatio = 2;').encode('utf-8'))
for name, data in configs.items(): (build/name).write_bytes(data)
targets[0].write_bytes(font_bytes)
print('Prepared build/wechatgame with',len(required),'glyphs and',len(font_bytes),'font bytes.')
