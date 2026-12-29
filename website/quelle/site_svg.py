# Zeichnungen je Platte als SVG in mm, aus den DXF-Dateien.
import ezdxf,glob,os,json
from pathlib import Path
Q=str(Path(__file__).resolve().parent)
from ezdxf import path
out={}
for f in sorted(glob.glob(Q+'/../../schnittdateien/*.dxf')):
    d=ezdxf.readfile(f);S='';H=0;holes={}
    ms=list(d.modelspace());o=[e for e in ms if e.dxf.layer=='AUSSENKONTUR'][0]
    pts=[(v.x,v.y) for v in path.make_path(o).flattening(0.05)]
    W=max(p[0] for p in pts);H=max(p[1] for p in pts)
    S='<path d="M'+'L'.join(f'{x:.2f} {H-y:.2f}' for x,y in pts)+'Z"/>'
    for e in ms:
        if e is o: continue
        if e.dxftype()!='CIRCLE': print('!!',f,e.dxftype(),e.dxf.layer);continue
        c=e.dxf.center;S+=f'<circle cx="{c.x:.2f}" cy="{H-c.y:.2f}" r="{e.dxf.radius:.2f}"/>'
        k=(e.dxf.layer,round(2*e.dxf.radius,2));holes[k]=holes.get(k,0)+1
    out[os.path.basename(f)[:-4]]=dict(w=W,h=H,svg=S); print(os.path.basename(f),W,H,holes)
json.dump(out,open(Q+'/svg.json','w'))
