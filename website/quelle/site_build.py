import json,re,html
from pathlib import Path
Q=str(Path(__file__).resolve().parent)
sv=json.load(open(Q+'/svg.json'))
P=[('tuerscheibe_416x449_1x','Türscheibe','1 Stück','416 × 449 × 3&nbsp;mm','Polycarbonat klar','10 Löcher: 8 × 3,4&nbsp;mm, 2 × 4,5&nbsp;mm'),
('seitenscheibe_541x541_2x','Seitenscheibe','2 Stück','541 × 541 × 3&nbsp;mm','Polycarbonat klar','Ohne Löcher'),
('dachplatte_451x541_1x','Dachplatte','1 Stück','451 × 541 × 3&nbsp;mm','Alu-Verbund weiß, FR','6 Löcher: 4,5&nbsp;mm'),
('rueckwand_451x541_1x','Rückwand','1 Stück','451 × 541 × 3&nbsp;mm','Alu-Verbund weiß, FR','8 Löcher 4,5&nbsp;mm, 1 Ausschnitt 122&nbsp;mm'),
('bodenplatte_alu5_530x665_1x','Bodenplatte','1 Stück','530 × 665 × 5&nbsp;mm','Aluminium EN AW-6082 T6','4 Löcher 4,5&nbsp;mm, unten 90° auf 9&nbsp;mm gesenkt')]
o=''
for f,n,k,m,mat,l in P:
    lg=6 if n in('Rückwand','Bodenplatte') else 4
    s=sv[f]
    o+=f'''      <li class="odsv-col-12 odsv-col-md-6 odsv-col-lg-{lg}"><article class="odsv-card platte" data-datei="{f}">
        <svg class="plan" viewBox="{(s['w']-530)/2:g} {s['h']-665:g} 530 665" data-w="{s['w']:g}" data-h="{s['h']:g}" role="img" aria-label="Zeichnung {n}, {l.replace('&nbsp;',' ')}">{s['svg']}</svg>
        <h3 class="odsv-card__title">{n}, {k}</h3>
        <p class="odsv-card__text">{m}<br>{mat}<br>{l}</p>
        <div class="odsv-cluster"><button type="button" class="odsv-btn odsv-btn--secondary odsv-btn--sm" data-svg aria-label="{n} als SVG laden">SVG laden</button><button type="button" class="odsv-btn odsv-btn--ghost odsv-btn--sm" data-dxf aria-label="DXF-Text der {n} kopieren">DXF kopieren</button></div>
      </article></li>
'''
h=open(Q+'/seite.html').read()
sp=open(Q+'/odsv-icons.svg').read()
use=set(re.findall(r'#(odsv-icon-[\w-]+)',h))
sym=[s for s in re.findall(r'<symbol.*?</symbol>',sp,re.S) if re.search(r'id="([^"]+)"',s).group(1) in use]
assert len(sym)==len(use),(use,len(sym))
sprite='<svg xmlns="http://www.w3.org/2000/svg" class="odsv-sprite" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">'+'\n'.join(sym)+'</svg>'
open(Q+'/../web/index.html','w').write(h.replace('{{SPRITE}}',sprite).replace('{{PLATTEN}}',o.rstrip()))
