import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve
nu=.33;E=70000.
xs=np.unique(np.r_[np.linspace(-15,12,4),np.linspace(12,488,30),np.linspace(488,515,4)])
ys=np.unique(np.r_[np.linspace(-60,18,9),np.linspace(18,572,34),np.linspace(572,605,4)])
nx,ny=len(xs),len(ys); N=nx*ny; I=lambda i,j:j*nx+i
def ke(a,b,t):
    P=[(0,0),(1,0),(0,1),(2,0),(1,1),(0,2),(3,0),(2,1),(1,2),(0,3),(3,1),(1,3)]
    pw=lambda x,n:0. if n<0 else x**n
    A=[]
    for x,y in((0,0),(a,0),(a,b),(0,b)):
        A+=[[pw(x,p)*pw(y,q) for p,q in P],[q*pw(x,p)*pw(y,q-1) for p,q in P],[-p*pw(x,p-1)*pw(y,q) for p,q in P]]
    Ai=np.linalg.inv(np.array(A)); D=E*t**3/12/(1-nu**2)*np.array([[1,nu,0],[nu,1,0],[0,0,(1-nu)/2]])
    def B(x,y): return np.array([[-p*(p-1)*pw(x,p-2)*pw(y,q) for p,q in P],[-q*(q-1)*pw(x,p)*pw(y,q-2) for p,q in P],[-2*p*q*pw(x,p-1)*pw(y,q-1) for p,q in P]])@Ai
    K=0
    for u,wu in zip(*np.polynomial.legendre.leggauss(3)):
        for v,wv in zip(*np.polynomial.legendre.leggauss(3)):
            b_=B(a*(u+1)/2,b*(v+1)/2); K=K+wu*wv*a*b/4*b_.T@D@b_
    return K,D@B(a/2,b/2)
feet=[(12,18),(488,18),(12,572),(488,572)]
def run(t,F,mg=108.,c=(241,312),fp=(37,-399),pr=54.,rho=2.67e-6):
    n=3*N+3; r=[];cc=[];v=[];f=np.zeros(n);el=[]
    for j in range(ny-1):
        for i in range(nx-1):
            a,b=xs[i+1]-xs[i],ys[j+1]-ys[j];K,S=ke(a,b,t)
            nd=[I(i,j),I(i+1,j),I(i+1,j+1),I(i,j+1)];d=np.array([[3*k,3*k+1,3*k+2] for k in nd]).ravel();el.append((d,S,(xs[i]+a/2,ys[j]+b/2)))
            r+=list(np.repeat(d,12));cc+=list(np.tile(d,12));v+=list(K.ravel())
            f[3*np.array(nd)]-=a*b*t*rho*9.81/4
    k0=1e6
    for x,y in feet:
        k=3*I(np.abs(xs-x).argmin(),np.abs(ys-y).argmin()); g=[(k,1.),(3*N,-1.),(3*N+1,-(x-250)/100),(3*N+2,-(y-290)/100)]
        for p,q in g:
            for p2,q2 in g: r.append(p);cc.append(p2);v.append(k0*q*q2)
    for P,(x,y) in((mg,c),(F,fp)): f[3*N]-=P;f[3*N+1]-=P*(x-250)/100;f[3*N+2]-=P*(y-290)/100
    for x,y in((90,170),(410,170),(90,420),(410,420)): f[3*I(np.abs(xs-x).argmin(),np.abs(ys-y).argmin())]-=pr/4
    K0=coo_matrix((v,(r,cc)),(n,n)).tocsc(); on=np.ones(N,bool);kc=1e3
    for it in range(200):
        dg=np.zeros(n);dg[3*np.arange(N)]=np.where(on,kc,1e-6)
        u=spsolve(K0+coo_matrix((dg,(range(n),range(n))),(n,n)).tocsc(),f); w=u[3*np.arange(N)]; new=w<0
        if (new==on).all(): break
        on=new
    R=[]
    for x,y in feet:
        k=3*I(np.abs(xs-x).argmin(),np.abs(ys-y).argmin());R.append(k0*(u[3*N]+u[3*N+1]*(x-250)/100+u[3*N+2]*(y-290)/100-u[k])*-1)
    m=max((6/t**2*np.sqrt(M[0]**2+M[1]**2-M[0]*M[1]+3*M[2]**2),p) for d,S,p in el for M in[S@u[d]])
    c_=[(xs[k%nx],ys[k//nx]) for k in np.where(on)[0]]
    ymax=max(p[1] for p in c_)
    return [round(float(x)) for x in R],'Hinterkante hebt %.1f mm'%w[I(nx//2,ny-1)],'max w %.1f'%w.max(),'Biegung %.0f MPa bei %s'%(m[0],np.round(m[1])),'Kontakt bis y=%.0f'%ymax,it
import sys
for F in(217,): print(run(5,F))
