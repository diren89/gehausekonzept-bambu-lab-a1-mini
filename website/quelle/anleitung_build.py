# Baut web/anleitung.html, web/daten/schritte.json und web/downloads/ aus CAD-Projekt und Druckdateien.
import json,re,html,zipfile,shutil
from collections import Counter
from pathlib import Path
Q=Path(__file__).resolve().parent; W=Q.parent/'web'; R=Q.parents[1]; D=W/'downloads'
bau=json.load(open(R/'cad/projekt/build_it.tab.txt')); mod=json.load(open(Q/'modell-export.json'))
E=html.escape
ohne=lambda i:re.sub(r'\[\d+\]','',i)
# Name im Modell: (Bezeichnung, Mehrzahl, STL-Datei oder None)
N={'ecken_a':('Ecke A','Ecken A','ecke-a'),'ecken_b':('Ecke B','Ecken B','ecke-b'),'schienen_x':('Schiene 150 mm','Schienen 150 mm','schiene-150'),'schienen_t':('Schiene 130 mm','Schienen 130 mm','schiene-130'),
'kappen':('Abdeckkappe','Abdeckkappen','abdeckkappe'),'fuesse':('Fuß','Füße','fuss'),'klammern':('Scheibenklammer','Scheibenklammern','scheibenklammer'),'blendenklammern':('Blendenklammer','Blendenklammern','blendenklammer'),
'scharniere':('Scharnier am Rahmen','Scharniere am Rahmen','scharnier-rahmen'),'anschlag':('Türanschlag','','tueranschlag'),'magnetdeckel':('Magnetdeckel','','magnetdeckel'),
'blende_links':('Blende links','','blende-links'),'blende_mitte':('Blende mit Hygrometer-Loch','','blende-mitte'),'blende_rechts':('Blende rechts','','blende-rechts'),
'filterkasten':('Filterkasten','','filterkasten'),'stutzen':('Schlauchstutzen','','schlauchstutzen'),'filterdeckel':('Filterdeckel','','filterdeckel'),'gitter':('Schutzgitter innen','','schutzgitter'),
'leistenhalter':('Halter für die Steckdosenleiste','Halter für die Steckdosenleiste','leistenhalter'),'spulenhalter':('Spulenhalter','','spulenhalter'),'filamentfuehrung':('Filamentführung','','filamentfuehrung'),
'tuer.baender':('Scharnier an der Tür','Scharniere an der Tür','scharnier-tuer'),'tuer.griff':('Türgriff','','tuergriff'),
'stangen_x':('Gewindestange M4, 493 mm','Gewindestangen M4, 493 mm'),'stangen_y':('Gewindestange M4, 583 mm','Gewindestangen M4, 583 mm'),'stangen_z':('Gewindestange M4, 594,5 mm','Gewindestangen M4, 594,5 mm'),
'muttern':('Mutter M4','Muttern M4'),'stifte':('Zylinderstift 4 × 16','Zylinderstifte 4 × 16'),'klammerschrauben':('Schraube M3 × 10','Schrauben M3 × 10'),'magnetschrauben':('Schraube M3 × 10','Schrauben M3 × 10'),
'bolzen':('Schraube M4 × 60','Schrauben M4 × 60'),'bolzenmuttern':('Sicherungsmutter M4','Sicherungsmuttern M4'),'magnete':('Magnet 10 × 3 mm','Magnete 10 × 3 mm'),
'blendenschrauben':('Schraube M3 × 12','Schrauben M3 × 12'),'kleinmuttern':('Mutter M3','Muttern M3'),'deckelschrauben':('Schraube M3 × 12','Schrauben M3 × 12'),
'luefterschrauben':('Schraube M4 × 45','Schrauben M4 × 45'),'kastenschrauben':('Schraube M4 × 45','Schrauben M4 × 45'),'abluftmuttern':('Sicherungsmutter M4','Sicherungsmuttern M4'),
'leistenschrauben':('Schraube M4 × 25','Schrauben M4 × 25'),'leistenmuttern':('Sicherungsmutter M4','Sicherungsmuttern M4'),'verbinder':('Verbindungsmutter M4 × 12','Verbindungsmuttern M4 × 12'),
'bodenschrauben':('Senkschraube M4 × 10','Senkschrauben M4 × 10'),'dachschrauben':('Schraube M4 × 20','Schrauben M4 × 20'),'dachmuttern':('Sicherungsmutter M4','Sicherungsmuttern M4'),
'tuer.bandschrauben':('Schraube M3 × 16','Schrauben M3 × 16'),'tuer.bandmuttern':('Sicherungsmutter M3','Sicherungsmuttern M3'),'tuer.griffschrauben':('Schraube M4 × 10','Schrauben M4 × 10'),
'seiten':('Seitenscheibe','Seitenscheiben'),'dach':('Dachplatte',''),'rueckwand':('Rückwand',''),'bodenplatte':('Bodenplatte',''),'tuer.scheibe':('Türscheibe',''),
'hygrometer':('Thermo-Hygrometer',''),'luefter':('Lüfter 120 mm',''),'filter':('Aktivkohlematte','Aktivkohlematten'),'fingergitter':('Fingerschutzgitter','Fingerschutzgitter'),
'leiste':('Steckdosenleiste',''),'drucker':('Drucker',''),'bett':('Druckbett',''),'spule':('Filamentspule','')}
menge=Counter(ohne(b['id'].split('#')[1]) for b in mod['bodies'])
assert set(menge)==set(N),set(menge)^set(N)
druck={ohne(b['id'].split('#')[1]):b['print'] for b in mod['bodies'] if b.get('print')}
assert sum(menge[n] for n in druck)==118 and all(len(N[n])==3 for n in druck)
zahl=lambda n,k:f'{k} × {N[n][1] if k>1 and N[n][1] else N[n][0]}'

# ---- Downloads
shutil.rmtree(D,ignore_errors=True); D.mkdir(parents=True)
def packen(ziel,dateien):
    with zipfile.ZipFile(D/ziel,'w',zipfile.ZIP_DEFLATED) as z:
        for f in dateien: z.write(f,f.name)
        z.writestr('LIESMICH.txt','Gehäuse für den Bambu Lab A1 mini\nhttps://diren89.github.io/gehausekonzept-bambu-lab-a1-mini/anleitung.html\n\nEntwurf vom Rechner: noch nicht gebaut, nicht zertifiziert. PETG ist brennbar.\nVor der Benutzung von einer Fachperson prüfen lassen, Rauchmelder aufhängen,\nnur unter Aufsicht drucken. Erst den eigenen Drucker nachmessen, dann bestellen.\n\nLizenz: CC BY-SA 4.0, (c) 2026 diren89\nhttps://creativecommons.org/licenses/by-sa/4.0/deed.de\n')
platten=sorted((R/'druckdateien/platten').glob('*.3mf')); stl=sorted((R/'druckdateien/stl').glob('*.stl'))
assert {s.stem for s in stl}=={N[n][2] for n in druck},{s.stem for s in stl}^{N[n][2] for n in druck}
for f in [*platten,*stl,R/'druckdateien/gehaeuse-a1-mini.step']: shutil.copy(f,D/f.name)
packen('druckplatten-a1-mini-3mf.zip',platten); packen('einzelteile-stl.zip',stl)
packen('schnittdateien.zip',[*sorted((R/'schnittdateien').glob('*.dxf')),R/'schnittdateien/plattenzeichnungen.pdf'])
mb=lambda f:f'{(D/f).stat().st_size/1e6:.1f}'.replace('.',',')+'&nbsp;MB'

# ---- Schritte: Zusammengehöriges finden, damit jeder Schritt nur seine Baugruppe zeigt
gruppe={}
def wurzel(a):
    gruppe.setdefault(a,a)
    while gruppe[a]!=a: a=gruppe[a]
    return a
ids=[b['id'].split('#')[1] for b in mod['bodies']]
alle=lambda x:[y for a in ([x] if isinstance(x,str) else x or []) for y in ([a] if a in ids else [i for i in ids if ohne(i)==a])]   # „filter“ meint alle Kopien
da=[]; schritte=[]
BLICK=[(-35,14),(-150,14),(-60,14),(-60,14),(50,10),(35,14),(60,14),(-50,10),(150,12),(150,12),(-20,10),(-25,8),(35,16),(35,16),(35,16),(-25,-14),(-30,-16),(155,12),(160,12),(-40,8),(150,12),(-15,8),(-148,14),(-30,-24),(-30,14),(-55,8),(-30,10),(-12,8),(-35,18),(150,14)]
assert len(BLICK)==len(bau['steps'])
for s,(az,el) in zip(bau['steps'],BLICK):
    neu={}; frisch=[]; letzte=None     # neu: orange, mit Einbaurichtung; frisch: erstmals verwendet
    for m in s.get('moves',[]):
        on=m.get('on')
        for x in alle(on):
            if x not in da: da.append(x); frisch.append(x); neu[x]=''
            letzte=x
        for a in alle(m.get('add')):
            if a in da:                                       # vormontiert: ganze Baugruppe bewegt sich
                for y in [y for y in da if wurzel(y)==wurzel(a)]: neu[y]=m['from']
            else: da.append(a); frisch.append(a); neu[a]=m['from']
            gruppe[wurzel(a)]=wurzel(letzte)
    ziel=wurzel(letzte) if letzte else wurzel('ecken_a[0]')
    schritte.append(dict(neu=[[a,f] for a,f in neu.items()],frisch=frisch,zeigen=[a for a in da if wurzel(a)==ziel],az=az,el=el))
assert len(da)==len(set(da))==len(ids)
fehlt={b['id'].split('#')[1] for b in mod['bodies']}-set(da); assert not fehlt,fehlt
json.dump([{k:v for k,v in s.items() if k!='frisch'} for s in schritte],open(W/'daten/schritte.json','w'),separators=(',',':'))

# ---- HTML
def liste(neu):
    c={}
    for a in neu: k=N[ohne(a)][0]; c.setdefault(k,[ohne(a),0])[1]+=1
    return ''.join(f'<li>{zahl(n,k)}</li>' for n,k in c.values())
saetze=lambda t:''.join(f'<li>{E(z)}</li>' for z in t.split('\n') if z)
S=''
for i,(s,x) in enumerate(zip(bau['steps'],schritte),1):
    teile=f'<ul class="teile" aria-label="Teile für diesen Schritt">{liste(x["frisch"])}</ul>' if x['frisch'] else ''
    S+=f'''      <article class="schritt" id="schritt-{i}" data-schritt="{i-1}">
        <p class="nummer">Schritt {i} von {len(schritte)}</p>
        <h3 class="odsv-h2">{E(s["title"])}</h3>
        {teile}
        <ul class="saetze">{saetze(s["note"])}</ul>
        <label class="fertig"><input type="checkbox" data-fertig="{i}"> Erledigt</label>
      </article>
'''
def tabelle(titel,kopf,zeilen):
    return f'<div class="odsv-table-wrap" role="region" aria-label="{titel}" tabindex="0"><table class="odsv-table"><caption class="odsv-sr-only">{titel}</caption><thead><tr>'+''.join(f'<th scope="col">{k}</th>' for k in kopf)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{z}</td>' for z in r)+'</tr>' for r in zeilen)+'</tbody></table></div>'
norm={}
for n in N:
    if n not in druck and re.search('schraube|mutter|stift|magnete|stangen|bolzen|verbinder',n): norm[N[n][0]]=norm.get(N[n][0],0)+menge[n]
NORM=tabelle('Schrauben und Normteile',['Teil','Stück'],sorted([[k,v] for k,v in norm.items()],key=lambda r:r[0]))
kauf=[['Thermo-Hygrometer, rund',1,'Einbauloch 46&nbsp;mm'],['Lüfter 120 × 120 × 25&nbsp;mm',1,'12&nbsp;V, mit Drehzahlregler'],['Fingerschutzgitter 120&nbsp;mm',2,'Aus Draht, höchstens 9&nbsp;mm Lücke'],['Aktivkohlematte 130 × 130 × 10&nbsp;mm',2,''],['Steckdosenleiste, 3-fach mit Schalter',1,'Das Modell rechnet mit 265 × 75 × 50&nbsp;mm']]
kauf+=[[E(b['name']),b['count'],E(b.get('note',''))] for b in bau['buy'][1:]]
KAUF=tabelle('Kaufteile',['Teil','Stück','Worauf achten'],kauf)
PL=tabelle('Platten',['Platte','Stück','Maß','Material'],[['Türscheibe',1,'416 × 449 × 3&nbsp;mm','Polycarbonat klar'],['Seitenscheibe',2,'541 × 541 × 3&nbsp;mm','Polycarbonat klar'],['Dachplatte',1,'451 × 541 × 3&nbsp;mm','Alu-Verbund weiß, FR'],['Rückwand',1,'451 × 541 × 3&nbsp;mm','Alu-Verbund weiß, FR'],['Bodenplatte',1,'530 × 665 × 5&nbsp;mm','Aluminium EN AW-6082 T6']])
STL=tabelle('Einzelteile als STL',['Teil','Stück','Wände','Füllung','Datei'],[[N[n][0],menge[n],p['walls'],f"{p['infill']}&nbsp;%",f'<a class="odsv-link" href="downloads/{N[n][2]}.stl" download aria-label="{N[n][0]} als STL laden">STL</a>'] for n,p in druck.items()])
def inhalt(f):
    z=zipfile.ZipFile(f); t=z.read('3D/3dmodel.model').decode()
    W2={'Eckknoten':'Ecke','Rahmenschiene':'Schiene','Standfuß':'Fuß','Türanschlag mit Magneten':'Türanschlag','Lüftungsblende links':'Blende links','Lüftungsblende rechts':'Blende rechts','Mittelblende mit Hygrometer':'Blende mit Hygrometer-Loch'}
    return Counter(W2.get(html.unescape(x),html.unescape(x)) for x in re.findall(r'<object [^>]*?name="([^"]+)"',t))
summe=Counter(); P=''
for i,f in enumerate(platten,1):
    c=inhalt(f); summe+=c
    P+=f'<li><a class="platte-link" href="downloads/{f.name}" download><b>Platte {i}</b><span>{", ".join(f"{v} × {E(k)}" for k,v in c.items())}</span><em>3MF laden</em></a></li>\n'
assert sum(summe.values())==118,sum(summe.values())
v=lambda t:re.sub(r'\{([^}]*)\}',lambda m:WERTE[m[1]],t)
WERTE={'main.breite - 48 mm as length':'452 mm','main.tiefe - 48 mm as length':'542 mm','main.hoehe - 9 mm + 15 mm as length':'596 mm','blende_mitte.hygrometer_d as length':'46 mm','main.leiste_l as length':'265 mm','main.leiste_b as length':'75 mm','main.leiste_h as length':'50 mm','main.spule_d as length':'200 mm','main.spule_b as length':'70 mm','main.spule_loch as length':'53 mm'}
VOR=''.join(f'<div><h3 class="odsv-h3">{E(b["title"])}</h3><ul class="saetze">{saetze(v(b["note"]))}</ul></div>' for b in bau['before'])
h=open(Q/'anleitung.html').read()
index=open(W/'index.html').read()
sp=open(Q/'odsv-icons.svg').read()
use=set(re.findall(r'#(odsv-icon-[\w-]+)',h)); sym=[s for s in re.findall(r'<symbol.*?</symbol>',sp,re.S) if re.search(r'id="([^"]+)"',s)[1] in use]; assert len(sym)==len(use)
for k,w in dict(SPRITE='<svg xmlns="http://www.w3.org/2000/svg" class="odsv-sprite" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">'+''.join(sym)+'</svg>',VORHER=VOR,PLATTEN=PL,NORMTEILE=NORM,KAUFTEILE=KAUF,WERKZEUG=''.join(f'<li>{E(t)}</li>' for t in bau['tools']),DRUCKPLATTEN=P,STL=STL,SCHRITTE=S,MB3MF=mb('druckplatten-a1-mini-3mf.zip'),MBSTL=mb('einzelteile-stl.zip'),MBSTEP=mb('gehaeuse-a1-mini.step')).items():
    assert '{{'+k+'}}' in h,k; h=h.replace('{{'+k+'}}',w)
assert '{{' not in h
open(W/'anleitung.html','w').write(h)
