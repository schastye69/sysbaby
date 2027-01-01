# у Sofia Sans по умолчанию болгарские буквы (т как m, и как u). Ставлю русские формы прямо в таблицу символов
from fontTools.ttLib import TTFont
import glob
p='/tmp/claude-0/s/840217910321/scratchpad/menu/npm/node_modules/@fontsource-variable/sofia-sans-condensed/files/sofia-sans-condensed-cyrillic-wght-normal.woff2'; f=TTFont(p); g=f['GSUB'].table; M={}
for sr in g.ScriptList.ScriptRecord:
    for lr in sr.Script.LangSysRecord:
        print(sr.ScriptTag,lr.LangSysTag,[g.FeatureList.FeatureRecord[i].FeatureTag for i in lr.LangSys.FeatureIndex][:12])
        if lr.LangSysTag.strip() in('RUS',):
            for i in lr.LangSys.FeatureIndex:
                fr=g.FeatureList.FeatureRecord[i]
                if fr.FeatureTag=='locl':
                    for li in fr.Feature.LookupListIndex:
                        for st in g.LookupList.Lookup[li].SubTable: st=getattr(st,'ExtSubTable',st); M.update(getattr(st,'mapping',{}))
print(len(M),list(M.items())[:6])
for t in f['cmap'].tables:
    for c,n in list(t.cmap.items()):
        if n in M: t.cmap[c]=M[n]
f.flavor='woff2'; f.save('/home/user/sysbaby/nochetsvet/menu/art/sofia-cyrillic.woff2')
