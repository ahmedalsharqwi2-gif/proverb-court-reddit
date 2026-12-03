#!/usr/bin/env python3
"""Apply reason-text rewrites: edits file = JSON {caseId: {reasonId: newText}}. Only reason text changes; ids/order untouched."""
import json,glob,sys
edits=json.load(open(sys.argv[1]))
files={}
for f in glob.glob('src/server/mystery/**/*.json',recursive=True):
    try:d=json.load(open(f))
    except: continue
    for c in (d if isinstance(d,list) else [d]):
        if isinstance(c,dict) and c.get('id') in edits and 'reasons' in c: files[c['id']]=f
miss=set(edits)-set(files)
assert not miss,miss
for cid,rs in edits.items():
    f=files[cid];raw=open(f,encoding='utf8').read();d=json.loads(raw)
    c=d if isinstance(d,dict) else [x for x in d if x['id']==cid][0]
    for r in c['reasons']:
        if r['id'] in rs:
            old=json.dumps(r['text'],ensure_ascii=False)
            assert raw.count(old)==1,(cid,r['id'],raw.count(old))
            raw=raw.replace(old,json.dumps(rs[r['id']],ensure_ascii=False)); rs.pop(r['id'])
    assert not rs,(cid,rs)
    open(f,'w',encoding='utf8').write(raw)
print('ok',len(edits))
