#!/usr/bin/env python3
"""Leave-one-case-out bag-of-words (naive Bayes) guess of the correct reason. Chance = 25%."""
import json,glob,re,math,sys
from collections import Counter
cases=[]
for f in sorted(glob.glob('src/server/mystery/cases/*.json')+glob.glob('src/server/mystery/campaign/*.json')):
    d=json.load(open(f)); d=d.get('case',d)
    if 'solution' not in d: continue
    sid=d['solution']['reasonId']
    cases.append((d['id'],[(r['id']==sid,re.findall(r"[a-z']+",r['text'].lower())) for r in d['reasons']]))
def train(cs):
    pos,neg=Counter(),Counter()
    for _,rs in cs:
        for ok,t in rs: (pos if ok else neg).update(set(t))
    return pos,neg
hit=0.0
for i,(cid,rs) in enumerate(cases):
    pos,neg=train(cases[:i]+cases[i+1:])
    np_=sum(1 for _,r in cases[:i]+cases[i+1:] for ok,_ in r if ok); nn=sum(1 for _,r in cases[:i]+cases[i+1:] for ok,_ in r if not ok)
    sc=[]
    for ok,t in rs:
        s=0
        for w in set(t):
            p=(pos[w]+1)/(np_+2); q=(neg[w]+1)/(nn+2)
            s+=math.log(p/q)
        sc.append(s)
    best=max(sc); top=[j for j,s in enumerate(sc) if s==best]
    if any(rs[j][0] for j in top): hit+=1/len(top)
print(f"leave-one-case-out NB guess rate: {100*hit/len(cases):.1f}% over {len(cases)} cases (chance 25%)")
