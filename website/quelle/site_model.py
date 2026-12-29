# Baut web/daten/modell.json: je Bauteil Netz, Farbe und Lagen aller Kopien.
import json,re,base64,struct,array
from pathlib import Path
Q=str(Path(__file__).resolve().parent)
d=json.load(open(Q+'/modell-export.json'))
b64=lambda a:base64.b64encode(a.tobytes()).decode()
shapes={}
for k,s in d['shapes'].items():
    p=array.array('f',base64.b64decode(s['positions'])); n=array.array('f',base64.b64decode(s['normals'])); i=array.array('I',base64.b64decode(s['indices']))
    big=len(p)//3>65535
    lo=[min(p[a::3]) for a in range(3)];hi=[max(p[a::3]) for a in range(3)]
    shapes[k]=dict(p=b64(p),n=b64(array.array('b',[max(-127,min(127,round(v*127))) for v in n])),i=b64(i if big else array.array('H',i)),w=4 if big else 2,c=[round((l+h)/2,2) for l,h in zip(lo,hi)])
ids={k:j for j,k in enumerate(shapes)}
parts={}
for b in d['bodies']:
    n=re.sub(r'\[\d+\]','',b['id'].split('#',1)[1]); m=b['matrix']
    if m[3] or m[7] or m[11]: m=[m[r*4+c] for c in range(4) for r in range(4)]   # nach spaltenweise
    q=parts.setdefault((n,b['shape']),dict(name=n,shape=ids[b['shape']],color=b['color'],mat=b['material'],m=[]))
    q['m'].append([round(v,4) for v in m])
out=list(parts.values())
json.dump(dict(shapes=list(shapes.values()),parts=out),open(Q+'/../web/daten/modell.json','w'),separators=(',',':'))
petg={}; 
for p in out:
    if p['mat']=='PETG' and p['name'] not in('spule',): petg[p['name']]=petg.get(p['name'],0)+len(p['m'])
print('gedruckt',sum(petg.values()),len(petg)); print('Gewicht ohne Drucker/Spule',sum(b['grams'] or 0 for b in d['bodies'] if not re.search('drucker|spule$|bett',b['id'])))
print({b['id']:b['grams'] for b in d['bodies'] if re.search('drucker|spule|bett|platte|dach$|wand|seiten|scheibe',b['id'])})
