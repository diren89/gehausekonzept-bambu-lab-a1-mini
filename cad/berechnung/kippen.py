import json
from pathlib import Path
Q=Path(__file__).resolve().parent
R=json.load(open(Q/'gewichte.json')); g=9.81; hx=51.
J=json.load(open(Q/'../../website/quelle/modell-export.json'));P={b['id'] for b in J['bodies'] if b.get('print')}
alu=[q for a,f,q,w in R if a.endswith('bodenplatte')][0]
tot=sum(r[2] for r in R);pr_=sum(r[2] for r in R if r[0] in P)
k=(21193-(tot-pr_))/pr_;print('voll',tot,'Druck voll',pr_,'Faktor',k)
R=[(a,f,q*k if a in P else q,w) for a,f,q,w in R]
def case(plate,printer,spool,edge=-60.):
    m=s=0
    for a,f,q,w in R:
        n=a.split('#')[1]; q/=1000
        if n=='bodenplatte': q=plate; w=[250,272.5,0]
        if n in('drucker','bett') and not printer: continue
        if n=='spule' and not spool: continue
        y=-(w[0]-hx) if n.startswith('tuer.') else w[1]
        m+=q; s+=q*(y-edge)
    return m, s*g/((450-hx)+edge)
print('ohne Platte, Fuss vorn y=10:',case(0,0,0,10.))
for nm,p in(('Faserzement10',6.70),('Alu5',4.70),('Alu6',5.64),('Alu8',7.52)):
    print(nm,[('Drucker' if pr else 'ohne','Spule' if sp else '-','%.1fkg %.0fN'%case(p,pr,sp)) for pr in(1,0) for sp in(1,0)])
F=217.; fx=37.; fy=-399.
W=[(q/1000*g,w) for a,f,q,w in R if a.split('#')[1] not in('bodenplatte','drucker','bett')]
mg=sum(a for a,_ in W); cx=sum(a*w[0] for a,w in W)/mg; cy=sum(a*w[1] for a,w in W)/mg
def split(P,x,y):
    l=(488-x)/476; v=(572-y)/554
    return [P*l*v,P*(1-l)*v,P*l*(1-v),P*(1-l)*(1-v)]
r=[a+b for a,b in zip(split(mg,cx,cy),split(F,fx,fy))]
print('Gehaeuse %.0f N, Schwerpunkt %.0f %.0f; Fuesse VL VR HL HR'%(mg,cx,cy),[round(x) for x in r])
