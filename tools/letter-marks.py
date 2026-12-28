"""Finds the letter's three phrases in the rendered close-up. Needs the same page as tools/docs and the same camera."""
import json, math, sys, re
from playwright.sync_api import sync_playwright
sys.path.insert(0,'/root/work/docs'); src=open('/root/work/docs/make.py').read(); ns={}
exec(src[:src.index("with sync_playwright")].replace("open('fonts.css')","open('/root/work/docs/fonts.css')"),ns); w,h,html=ns['D']['letter']
Q=dict(final=['full and final settlement'],days=['ten (10) days'],statement=['record a brief statement'])
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport=dict(width=w,height=h)); g.set_content(ns['base']+html)
    R=g.evaluate("""q=>{const o={};const w=document.createTreeWalker(document.body,4);let t='',m=[];while(w.nextNode()){const n=w.currentNode;for(let i=0;i<n.data.length;i++){m.push([n,i]);t+=n.data[i]}}
      for(const k in q){const i=t.indexOf(q[k][0]);const r=document.createRange();r.setStart(...m[i]);const e=m[i+q[k][0].length-1];r.setEnd(e[0],e[1]+1);const L={};for(const c of r.getClientRects()){const y=Math.round(c.top/9);L[y]=L[y]?[Math.min(L[y][0],c.left),Math.min(L[y][1],c.top),Math.max(L[y][2],c.right),Math.max(L[y][3],c.bottom)]:[c.left,c.top,c.right,c.bottom]}o[k]=Object.values(L)}return o}""",Q); b.close()
J=json.load(open('/mnt/user-data/outputs/render/p10-list.json'))[0]; px,py,rot=J['solo']['letter']; cam,at,lens=J['cam'],J['at'],J['lens']; W,H=J['w'],J['h']
sub=lambda a,b:[x-y for x,y in zip(a,b)]; norm=lambda v:[x/math.sqrt(sum(q*q for q in v)) for x in v]; cross=lambda a,b:[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; dot=lambda a,b:sum(x*y for x,y in zip(a,b))
f=norm(sub(at,cam)); r=norm(cross(f,[0,0,1])); u=cross(r,f)
def pt(x,y):
    a,c=(x/w-.5)*21.6,(.5-y/h)*27.9; t=math.radians(rot); q=[a*math.cos(t)-c*math.sin(t)+px,a*math.sin(t)+c*math.cos(t)+py,.12]; d=sub(q,cam); z=dot(d,f); s=lens/36*W; return dot(d,r)/z*s+W/2,H/2-dot(d,u)/z*s
out={}
for k,L in R.items():
    out[k]=[]
    for a,b_,c,d in L:
        m=(b_+d)/2; A,B,C=pt(a-5,m+1),pt((a+c)/2,m-1),pt(c+6,m+.5); t,bm=pt((a+c)/2,b_),pt((a+c)/2,d); out[k].append(dict(d='M%.0f %.0fQ%.0f %.0f %.0f %.0f'%(*A,*B,*C),w=round(math.hypot(t[0]-bm[0],t[1]-bm[1])*1.02)))
json.dump(out,open('/home/claude/dunmore-pike/src/data/letter.json','w'),indent=1); print(out)
