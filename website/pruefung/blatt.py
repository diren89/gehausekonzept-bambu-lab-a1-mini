import sys,glob
from PIL import Image
def b(fs,cw,ch,n,o,s):
    W=Image.new('RGB',(cw*n,ch*-(-len(fs)//n)))
    for i,x in enumerate(fs):
        W.paste(Image.open(f'/tmp/s_{x}.png'),(cw*(i%n),ch*(i//n)))
    W.resize((int(W.width*s),int(W.height*s))).save(o)
t=sys.argv[1]
b([f'1440_{t}_'+x for x in ('start','hero8','manifest','datastepfenster5','datastephygro5','datastepspule5','datastepabluft5','datastepstrom5','datastepteile7','stoff','gross','ende')],1440,900,3,'/tmp/b1.png',.45)
b([f'390_{t}_'+x for x in('start','manifest','datastepfenster5','datastepabluft5','datastepteile7','gross','bedarf')],390,844,7,'/tmp/b2.png',.72)
