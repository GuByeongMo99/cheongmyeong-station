"""Procedural groom guides in scan registration coordinates. Produces real tapered geometry."""
import numpy as np
from scipy.interpolate import CubicSpline,make_interp_spline
from build_mesh import ROOT,TMP,normalize,s
from pathlib import Path
from collections import defaultdict
from scipy.spatial import cKDTree
import json,sys
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

rng=np.random.default_rng(2041)
uniform=rng.uniform
randn=rng.normal
def unit(a):
    return a/np.maximum(1.e-8,np.linalg.norm(a,axis=-1,keepdims=True))

def out(data,folder):
    folder.mkdir(parents=True,exist_ok=True)
    spec={}
    for name,arr in data.items():
        val=np.ascontiguousarray(arr,dtype=np.uint32 if name.endswith('tri') else np.float32)
        assert np.isfinite(val).all(),name
        val.tofile(folder/(name+'.bin'))
        spec[name]=[len(val),val.size//len(val),val.dtype.name]
    (folder/'config.json').write_text(json.dumps(spec))
class Parts:
    def __init__(self):self.data={}
    def ribbons(self,name,p,n,w,c,delta=None,across=1,bulge=.0,st=None):
        # p,n: [strands, knots, 3]. w is the actual full width in portrait units.
        m,k=p.shape[:2]
        i=np.arange(across+1,dtype=float)/across
        if not m:return
        n=unit(n)
        direction=unit(np.gradient(p,axis=1))
        right=unit(np.cross(n,direction))
        nor=unit(np.cross(direction,right))
        cols=i[None,None,:,None]-.5
        offset=(right[:,:,None,:]*cols+bulge*nor[:,:,None,:]*(1.-4.*cols*cols))*w[:,:,None,None]
        loc=p[:,:,None,:]+offset
        axis=unit(n*.73+nor*.27)
        normals=unit(axis[:,:,None,:]+right[:,:,None,:]*(4.*bulge*cols))
        attr={'p':loc,'n':normals,'c':np.broadcast_to(c[:,:,None,:],loc.shape)}
        if delta is not None:
            for index,key in enumerate(['blink','focus','calm']):
                attr[key]=np.broadcast_to(delta[:,:,None,index*3:index*3+3],loc.shape)
        if st is not None:
            uv=np.zeros((m,k,across+1,2))
            uv[:,:,:,0]=(st[:,None,None]+i[None,None,:]*.982+.009)/4
            uv[:,:,:,1]=np.linspace(.003,.997,k)[None,:,None]
            attr['uv']=uv
            attr['flow']=np.broadcast_to(direction[:,:,None,:],loc.shape)
        ids=np.arange(np.prod(loc.shape[:3])).reshape(*loc.shape[:3])
        corners=ids[:,:-1,:-1].ravel()
        r=across+1
        faces=corners[:,None]+np.array([0,r,1,1,r,r+1])
        start=0 if name+'p' not in self.data else len(self.data[name+'p'])
        attr['tri']=(faces+start).reshape(-1,3)
        for key,item in attr.items():
            v=item.reshape(-1,item.shape[-1])
            key=name+key
            self.data[key]=np.vstack([self.data[key],v]) if key in self.data else v.copy()
    def save(self,folder):
        out(self.data,folder)
        print('Groom',[(k,len(v)) for k,v in self.data.items() if k.endswith('tri')])

class Surface:
    def __init__(self):
        a=np.load(TMP/'face-geometry.npz')
        self.p=a['p'];self.n=a['n'];self.f=a['f']
        self.attrs=a['features']; self.change=a['changes']
        self.sc=EmbreeScene();self.mesh=TriangleMesh(self.sc,self.p.astype('f'),self.f.astype('i'))
        self.tree=cKDTree(self.p)
    def front(self,x,y):
        o=np.column_stack((x,y,np.zeros_like(x))).astype('f')
        d=np.zeros_like(o);d[:,2]=1
        z=self.sc.run(o,d,np.full(len(o),2000,'f'),query='DISTANCE')
        o[:,2]=z
        return o
    def sample(self,x):
        dist,idx=self.tree.query(x,k=4)
        w=1./(.4+dist)**2
        w=(w/w.sum(1)[:,None])[:,:,None]
        return unit((self.n[idx]*w).sum(1)),(self.change[idx]*w).sum(1)

def fibers(parts,loc,n,delta,vec,mid,width,rgb,taper=.9,part='vellum',k=4):
    count=len(loc)
    t=np.linspace(0,1,k)[None,:,None]
    p=loc[:,None,:]+vec[:,None,:]*t+mid[:,None,:]*(4.*t*(1.-t))
    n=np.broadcast_to(n[:,None,:],p.shape)
    d=None if delta is None else np.broadcast_to(delta[:,None,:],(count,k,9))
    w=width[:,None]*(1.-t[:,:,0]*taper)
    c=rgb[:,None,:]*(.71+.62*t)
    parts.ribbons(part,p,n,w,c,d)

def lashes(parts,surface):
    a=surface.attrs
    for side in [-1,1]:
        for upper in [True,False]:
            eligible=(a[:,0]*(1 if upper else -1)>.70)&(surface.p[:,0]*side>0)&(a[:,3]>1.45)&(a[:,3]<2.38)
            loc,normal,delta=surface.p[eligible],surface.n[eligible],surface.change[eligible]
            x=loc[:,0]*side
            idx=np.argsort(x)
            m=90 if upper else 56
            xx=np.linspace(87 if upper else 95,207,m)+randn(0,.72,m)
            def interp(v):
                return np.array([np.interp(xx,x[idx],a[idx]) for a in v.T]).T
            p=interp(loc)
            close=interp(delta)
            n=unit(interp(normal))
            f=s(80,132,xx)*s(214,186,xx)
            size=((5.+10.*f) if upper else (3.+6.1*f))*uniform(.76,1.28,m)
            u=uniform(-1.,1.,(m,3))
            p+=u*[.68,.65,1.]
            v=np.column_stack([side*(xx-130.)*.0075+u[:,0]*.2,u[:,1]*.25+(-.16 if upper else .84),u[:,2]*.17+(-1. if upper else -.5)])
            v=unit(v)*size[:,None]
            off=np.zeros_like(v)
            off[:,1]=(1.45 if upper else .68)*uniform(.5,1.25,m)
            off[:,2]=(1.0 if upper else -.6)
            w=uniform(.75,1.29,m) if upper else uniform(.33,.66,m)
            c=np.array([.014,.007,.004])[None,:]*uniform(.48,2.1,(m,1))*(1 if upper else 2.1)
            # Move with the exact eyelid strip, including blend shapes.
            t=np.linspace(0,1,4)[None,:,None]
            xyz=p[:,None,:]+v[:,None,:]*t+off[:,None,:]*4.*t*(1.-t)
            dn=np.broadcast_to(close[:,None,:],(m,4,9)).copy()
            dn[:,:,1:2]+=size[:,None,None]*(.92 if upper else .14)*t
            dn[:,:,2:3]+=size[:,None,None]*(.38 if upper else .19)*t
            parts.ribbons('vellum',xyz,np.broadcast_to(n[:,None,:],xyz.shape),w[:,None]*(1.-.92*t[:,:,0]),c[:,None,:]*(.74+.39*t),dn)

def eyebrows(parts,surface):
    for side in [-1,1]:
        m=355
        phase=rng.beta(1.28,1.20,m)
        x=51.+198.*phase
        y=510.-22*np.sin(phase*np.pi*.90)+11.*s(.69,1,phase)+randn(0.,1.,m)*(8.-2.5*phase)-2*side
        p=surface.front(side*x,y)
        n,delta=surface.sample(p)
        direction=np.column_stack((side*(.45+.85*phase),-.58+1.24*phase,np.zeros(m)))+randn(0,.19,(m,3))
        v=unit(direction-(n*direction).sum(1,keepdims=True)*n)*uniform(9.,25.,(m,1))
        v+=n*uniform(.75,3.5,(m,1))
        off=n*uniform(1,3.,(m,1))+randn(0,.75,(m,3))
        c=uniform(.35,2.3,(m,1))*[.023,.012,.009]
        fibers(parts,p+n*.14,n,delta,v,off,uniform(.65,1.44,m),c)
def beard(parts,surface):
    p,n,tri=surface.p,surface.n,surface.f
    cent=p[tri].mean(1)
    x,y,z=cent.T
    region=(y>668)&(y<1152)&(z<545)&(abs(x)<324)
    triangles=tri[region]
    a,b,c=p[triangles].transpose(1,0,2)
    mass=np.linalg.norm(np.cross(b-a,c-a),axis=1)
    m=18000
    ix=rng.choice(len(triangles),size=m,p=mass/mass.sum())
    w=rng.dirichlet([1.,1.,1.],size=m)[:,:,None]
    pos=(p[triangles[ix]]*w).sum(1)
    nn=unit((n[triangles[ix]]*w).sum(1))
    delta=(surface.change[triangles[ix]]*w).sum(1)
    xx,y,z=pos.T
    x=abs(xx)
    tache=(s(2,32,x)*.84+.16)*s(162,118,x)*s(801,827,y)*np.exp(-((y-(816.+.00255*x*x))/20.)**2)
    soul=np.exp(-((y-957.)/18)**2-(x/34.)**2)
    jaw=s(941.,1055.,y+.00151*x*x)*s(423.,268.,z)*s(1130.,1069.,y)
    chin=s(962.,1056.,y)*s(160.,87.,x)
    cheeks=s(655.,825.,y+(x-220.)*.41)*s(90.,202.,x)*s(542.,366.,z)*s(914.,865.,y)*s(325.,300.,x)
    inside=(nn[:,1]<-.34)&(y>1035.)
    weights=np.clip((2.35*tache+1.72*soul+.37*jaw+.52*chin+.116*cheeks),0,1)
    weights*=s(1135,1090,y)*s(137,187,z+np.maximum(0.,177.-x))*s(336.,298.,x)
    keep=(uniform(0,1,m)<weights)&(~inside)&(nn[:,2]<.27)&(z<465)
    p=pos[keep];n=nn[keep];delta=delta[keep]
    m=len(p)
    strong=(chin+tache+soul)[keep]
    v=np.column_stack([np.sign(xx[keep])*(.19+.59*tache[keep]),np.ones(m),np.zeros(m)])
    v=unit(v+randn(0,.45,v.shape))
    v=unit(v-(v*n).sum(1,keepdims=True)*n+n*uniform(.15,.88,(m,1)))
    v*=uniform(4.,13.,(m,1))*(.83+strong[:,None]*.63)
    w=uniform(.7,1.3,m)*(.74+.21*strong)
    c=(uniform(.38,2.6,(m,1))**1.43)*[.034,.017,.010]
    c[rng.random(m)<.035]*=3.9
    fibers(parts,p-n*.15,n,delta,v,randn(0,1.05,v.shape)+n*uniform(0.,2.1,(m,1)),w,c,taper=.72,k=3)

if __name__=='__main__':
    parts=Parts()
    surface=Surface()
    lashes(parts,surface)
    eyebrows(parts,surface)
    beard(parts,surface)
    if 'hair' in sys.argv:
        from locks import haircut
        haircut(parts,surface)
    parts.save(TMP/'groom')
