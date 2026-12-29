import ezdxf, math, os
from ezdxf import units
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Circle
from matplotlib.backends.backend_pdf import PdfPages
g=lambda cx,cy,sx,sy:[(cx+a*sx/2,cy+b*sy/2) for a in(-1,1) for b in(-1,1)]
door=[(x,z+d,3.4) for z in(40,383) for x in(13,31) for d in(-15,15)]+[(403,265-46,4.5),(403,265+46,4.5)]
hx,hy,fx,fy=115.5,191.5,233.5,150.5
roof=[(hx+a,hy+b,4.5) for a in(-4,26) for b in(34,74)]+[(fx,fy+22,4.5),(fx,fy-22,4.5)]
back=[(225.5,440.5,122)]+[(x,y,4.5) for x,y in g(225.5,440.5,120,147)+g(337.25,85.5,174.5,100.5)]
bx,by=500,590
base=[(15+x,60+y,4.5) for x in(12,bx-12) for y in(18,by-18)]
S=[('tuerscheibe','Türscheibe','Polycarbonat klar 3 mm','1x','von außen gesehen, Scharniere links',416,449,2,door,None),
('seitenscheibe','Seitenscheibe','Polycarbonat klar 3 mm','2x','Seiten gleich',541,541,2,[],None),
('dachplatte','Dachplatte','Alu-Verbund weiß FR (B-s1,d0) 3 mm','1x','von oben gesehen, Vorderkante unten',451,541,2,roof,None),
('rueckwand','Rückwand','Alu-Verbund weiß FR (B-s1,d0) 3 mm','1x','von innen (vorn) gesehen, Oberkante oben',451,541,2,back,None),
('bodenplatte_alu5','Bodenplatte','Aluminium massiv EN AW-6082 T6, 5 mm','1x','von oben gesehen, Vorderkante unten\nLöcher auf der Unterseite 90° auf 9 mm gesenkt,\nKanten entgratet',530,665,12,base,9)]
pdf=PdfPages('plattenzeichnungen.pdf')
for key,name,mat,n,view,w,h,r,holes,cs in S:
    d=ezdxf.new('R2010',setup=False); d.units=units.MM; d.header['$MEASUREMENT']=1
    for l,c in(('AUSSENKONTUR',7),('BOHRUNG',1),('SENKUNG_UNTERSEITE',5)):
        if l!='SENKUNG_UNTERSEITE' or cs: d.layers.add(l,color=c)
    m=d.modelspace(); b=math.tan(math.pi/8)
    m.add_lwpolyline([(r,0,0),(w-r,0,b),(w,r,0),(w,h-r,b),(w-r,h,0),(r,h,b),(0,h-r,0),(0,r,b)],format='xyb',close=True,dxfattribs={'layer':'AUSSENKONTUR'})
    for x,y,q in holes:
        m.add_circle((x,y),q/2,dxfattribs={'layer':'BOHRUNG'})
        if cs: m.add_circle((x,y),cs/2,dxfattribs={'layer':'SENKUNG_UNTERSEITE'})
    f=f'{key}_{w}x{h}_{n}.dxf'; d.saveas(f)
    e=ezdxf.readfile(f); a=e.audit(); ms=e.modelspace()
    from ezdxf import bbox
    bb=bbox.extents(ms); assert not a.errors and abs(bb.size.x-w)<.01 and abs(bb.size.y-h)<.01, bb
    for x,y,q in holes: assert min(x,y,w-x,h-y)>q/2+3
    print(f,len(ms.query('CIRCLE')),bb.size)
    fig,ax=plt.subplots(figsize=(8.27,11.69)); 
    t=[(p[0],p[1]) for p in ezdxf.path.make_path(ms.query('LWPOLYLINE')[0]).flattening(.1)]
    ax.plot(*zip(*t,t[0]),'k',lw=1.2)
    for x,y,q in holes: ax.add_patch(Circle((x,y),q/2,fill=False,ec='r',lw=.9))
    for i,(x,y,q) in enumerate(holes,1):
        ax.annotate(str(i),(x,y),(x+(q/2 if q<50 else 0)+4,y+4),fontsize=8,color='#a00')
    ax.set_aspect('equal'); ax.axis('off'); ax.set_xlim(-60,w+20); ax.set_ylim(-50,h+20)
    ax.annotate('',(0,-22),(w,-22),arrowprops=dict(arrowstyle='<->')); ax.text(w/2,-40,f'{w} mm',ha='center')
    ax.annotate('',(-22,0),(-22,h),arrowprops=dict(arrowstyle='<->')); ax.text(-42,h/2,f'{h} mm',va='center',rotation=90)
    fig.suptitle(f'{name}, {n}\n{mat}, Eckradius {r} mm\n{view}',fontsize=12,y=.97)
    if holes:
        fm=lambda v:f'{v:g}'.replace('.',',')
        rows=[[i,fm(x),fm(y),fm(q)] for i,(x,y,q) in enumerate(holes,1)]
        tb=fig.add_axes([.2,.03,.6,.02+.018*(len(rows)+1)]); tb.axis('off')
        tt=tb.table(rows,colLabels=['Nr.','X ab links (mm)','Y ab unten (mm)','Durchmesser (mm)'],loc='center',cellLoc='center'); tt.auto_set_font_size(False); tt.set_fontsize(9)
        ax.set_position([.08,.1+.018*(len(rows)+1),.84,.74-.018*(len(rows)+1)])
    pdf.savefig(fig); fig.savefig(f'/tmp/{key}.png',dpi=60); plt.close(fig)
pdf.close()
