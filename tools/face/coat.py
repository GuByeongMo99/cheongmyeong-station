"""Tailored portrait bust. Lofted garment panels, edging, stitches, straps and closures."""
from groom import Parts,Surface,unit,rng,uniform,randn,out
from build_mesh import TMP,s,occlude
from scipy.interpolate import CubicSpline,PchipInterpolator
import numpy as np
from collections import defaultdict
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
import json
pi=np.pi
NAVY=np.array([.035,.046,.060])
BLACK=np.array([.015,.017,.019])
LINER=np.array([.029,.031,.030])
RUST=np.array([.452,.084,.023])
ECRU=np.array([.38,.349,.256])
CANVAS=np.array([.065,.059,.043])
CORD=np.array([.115,.106,.083])
THREAD=np.array([.122,.117,.104])
GUN=np.array([.116,.101,.084])
STEEL=np.array([.23,.195,.154])
def uni(a):return unit(np.asarray(a))
def interp(nodes,n):
    points=np.array(nodes,dtype=float)
    key=np.r_[0,np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=-1)**.66)]
    return CubicSpline(key/key[-1],points,axis=0,bc_type='natural')(np.linspace(0,1,n))
def grad(v):return np.gradient(v,axis=0)
def dist(a,axis):
    b=np.linalg.norm(np.diff(a,axis=axis),axis=-1)
    return np.concatenate([np.zeros_like(np.take(b,[0],axis)),np.cumsum(b,axis=axis)],axis=axis)
def path_dist(a):
    return np.r_[0,np.cumsum(np.linalg.norm(np.diff(a,axis=0),axis=-1))]
def shifted(p,n,amt):
    return p+n*amt
class Garment:
    def __init__(self):
        self.data=defaultdict(list)
        self.sizes=defaultdict(int)
    def piece(self,p,n,color,uv,faces,group='cloth'):
        for k,v in zip(['p','n','c','uv','tri'],[p,n,color,uv,faces+self.sizes[group]]):
            values=v.reshape(-1,v.shape[-1])
            self.data[group+k].append(values)
        self.sizes[group]+=p.size//3
    def grid(self,p,color,group='cloth',flip=False,uv=None,normal=None,closed=False,grain=1):
        v,u,_=p.shape
        idx=np.arange(v*u).reshape(v,u)
        ids=idx[:-1,:-1].ravel()[:,None]
        tri=(ids+np.array([0,u,1,1,u,u+1])).reshape(-1,3)
        n=unit(np.cross(np.gradient(p,axis=0),np.gradient(p,axis=1)))
        if flip:
            tri=tri[:,::-1];n=-n
        if normal is not None:n=normal
        if closed:
            n[:,0]=n[:,-1]=unit(n[:,0]+n[:,-1])
        if uv is None:
            U=dist(p,1)
            V=dist(p,0)
            uv=np.stack([U,V],-1)*grain/216.
        self.piece(p,n,np.broadcast_to(color,p.shape).copy(),uv,tri,group)
        return n
    def tube(self,path,r,col,group='cloth',m=7):
        tangent=unit(np.gradient(path,axis=0))
        ref=np.array([1.,0,0]) if np.mean(abs(tangent[:,0]))<.7 else np.array([0.,1,0])
        a=uni(np.cross(tangent[0],ref))
        axes=[a]
        for t in tangent[1:]:
            a=uni(a-t*(t@a));axes.append(a)
        a=np.asarray(axes)
        b=unit(np.cross(tangent,a))
        angle=np.linspace(0.,2*pi,m+1)[None,:,None]
        normal=a[:,None,:]*np.cos(angle)+b[:,None,:]*np.sin(angle)
        r=np.broadcast_to(r,(len(a),))
        p=path[:,None,:]+normal*r[:,None,None]
        self.grid(p,col,group,flip=True,normal=normal,closed=True)
    def seam(self,path,n,r,col,edge=True):
        p=path+n*r*.36
        if edge:self.tube(p,r,col*.56,m=5)
        # Spaced lock stitches with a slight crown.
        d=path_dist(path)
        t=np.arange(7.,d[-1]-7,10.2)
        if len(t)<1:return
        knots=np.column_stack((t-3.1,t,t+3.1))
        loc=np.stack([np.interp(knots,d,a) for a in p.T],-1)
        norm=unit(np.stack([np.interp(knots,d,a) for a in n.T],-1))
        tangent=unit(np.gradient(loc,axis=1))
        width=unit(np.cross(norm,tangent))
        pos=loc+norm*(r*np.array([.99,1.13,.99])[None,:,None]+.62)
        pos=np.stack((pos-.62*width,pos+.62*width),axis=2)
        f=(np.arange(len(t))[:,None]*6+np.array([0,2,1,1,2,3,2,4,3,3,4,5])).reshape(-1,3)
        self.piece(pos,np.broadcast_to(norm[:,:,None,:],pos.shape),np.broadcast_to(col,pos.shape),np.zeros((*pos.shape[:-1],2)),f,'trim')
    def finish(self,face):
        arrays={name:np.vstack(v) for name,v in self.data.items()}
        pts=[face.p];faces=[face.f]
        cursor=len(face.p)
        for group in self.sizes:
            pts.append(arrays[group+'p'])
            faces.append(arrays[group+'tri']+cursor)
            cursor+=len(pts[-1])
        sc=EmbreeScene()
        mesh=TriangleMesh(sc,np.vstack(pts).astype('f'),np.vstack(faces).astype('i'))
        for group in self.sizes:
            p=arrays[group+'p'];n=arrays[group+'n']
            vis=np.zeros(len(p))
            samples=28
            o=(p+n*1.36).astype('f')
            for i in range(samples):
                ray=(unit(n+unit(randn(0,1,p.shape)))).astype('f')
                d=sc.run(o,ray,np.full(len(p),335,'f'),query='DISTANCE')
                vis+=1.-np.sqrt(d/335.)
            shade=np.clip(1-vis/samples,.13,1.)[:,None]**1.24
            arrays[group+'c']*=shade
        out(arrays,TMP/'coat')
        print('Garment triangles',[(k,len(arrays[k+'tri'])) for k in self.sizes])
def body(g):
    # Ribbed charcoal undershirt. Front neckline follows the sternum, rear climbs towards the nape.
    u=np.linspace(-pi,pi,117)[None,:]
    nodes=[
      [296,661,324,1206,87,61],
      [307,661,333,1202,88,61],
      [313,660,346,1213,88,65],
      [342,660,353,1244,92,70],
      [355,658,361,1263,93,62],
      [367,658,364,1269,92,61],
      [372,654,368,1280,92,56],
      [421,654,377,1368,94,48],
      [546,667,433,1413,77,11],
      [758,668,493,1498,52,15],
      [873,655,566,1650,38,14],
      [935,638,633,1943,15,0],
      [895,622,642,2370,0,0]]
    R,Z,D,Y,L,K=np.array(nodes)[:,:,None].transpose(1,0,2)
    fold=(np.sin(u*19.+Y*.012)*8.2+3.*np.cos(u*39.-Y*.022))*s(1330,1610,Y)
    x=np.sin(u)*(R+fold);y=Y+np.maximum(0,np.cos(u))*L-np.maximum(0,-np.cos(u))*K+4*np.sin(3*u+.26)
    z=Z-np.cos(u)*(D+fold)
    x*=1.-.31*s(1324.,1490.,Y)
    z=Z+(z-Z)*(1.-.19*s(1354.,1550.,Y))
    p=np.stack([x,y,z],axis=-1)
    color=np.broadcast_to(LINER,p.shape).copy();color[:6]*=.73
    n=g.grid(p,color,closed=True)
    for i in [2,4,6]:g.tube(p[i]+n[i],2.35,LINER*1.7,m=5)
    g.seam(p[4]+n[4]*2.,n[4],1.,THREAD*.53)
    # Chunky draped inner hood, formed as gathered layers and a rolled lip.
    U=np.linspace(-1,1,122)[None,:]
    u=U*(pi-.63)+pi
    layers=np.array([
      [371,670,298,1348,87],[348,670,311,1261,110],[343,664,329,1165,156],
      [371,657,382,1102,161],[421,649,416,1072,170],[480,654,447,1069,183],
      [505,664,475,1090,189],[522,659,490,1136,172],[510,657,496,1175,157],
      [547,654,523,1202,140],[596,649,567,1218,137],[621,648,595,1260,145],
      [606,652,585,1302,143],[607,659,589,1381,105],[510,667,512,1514,93]
    ])
    a=PchipInterpolator(np.arange(len(layers)),layers,axis=0)(np.linspace(0,len(layers)-1,35))
    R,Z,D,Y,L=a[:,:,None].transpose(1,0,2)
    y=Y+L*np.sin(U*pi*.5)**4+16*np.sin(3*u-.003*Y)+10*np.sin(7*u-2.+Y*.004)+6*np.cos(11*u)
    wav=(np.sin(11*u+Y*.012)*10+np.sin(6*u-Y*.004)*14+np.sin(24*u+Y*.027)*4)
    x=np.sin(u)*np.minimum(384.,(R+wav)*.85)
    z=Z-np.cos(u)*np.minimum(439.,(D+wav)*.85)+43.
    y+=56.-96.*s(.05,.64,-np.cos(u))*s(1380.,1170.,Y)
    hood=np.stack((x,y,z),axis=-1)
    col=np.broadcast_to(LINER*.78,hood.shape).copy()
    col[:9]*=.50
    norm=g.grid(hood,col,closed=True)
    g.seam(hood[12],norm[12],3.7,THREAD*.57)
    for j in [0,-1]:g.tube(hood[:,j],6,BLACK,m=6)

def coat(g):
    # Main outer shell. Angle, half width, centre, front depth, back depth, shoulder height, front drop.
    rows=np.array([
      [.424,421,630,392,411,1383,124],
      [.418,419,641,415,431,1272,116],
      [.440,416,640,453,469,1158,137],
      [.520,417,640,478,501,1064,156],
      [.525,422,638,485,524,1046,157],
      [.527,438,633,494,529,1044,156],
      [.526,451,632,499,534,1054,152],
      [.516,454,630,504,537,1076,151],
      [.478,459,624,508,549,1123,144],
      [.408,474,622,520,561,1209,124],
      [.346,482,620,521,585,1263,117],
      [.288,521,614,530,610,1313,103],
      [.214,614,614,548,635,1344,101],
      [.168,727,621,558,654,1376,105],
      [.111,877,619,571,672,1435,99],
      [.073,1022,631,581,671,1514,67],
      [.049,1116,646,616,674,1643,47],
      [.041,1165,661,646,667,1819,32],
      [.041,1174,657,687,653,2027,19],
      [.035,1138,648,716,633,2368,0]
    ])
    v=np.linspace(0,len(rows)-1,54)
    vals=PchipInterpolator(np.arange(len(rows)),rows,axis=0)(v)
    A,R,Z,D,E,Y,L=vals[:,:,None].transpose(1,0,2)
    u=np.linspace(-1,1,143)[None,:]
    a=pi+u*(pi-A)
    sn=np.sin(a);cs=np.cos(a)
    side=np.abs(sn)
    center=np.clip(np.cos(a),0,1)
    # Stress folds anchored at the zip, shoulder seam and nape.
    tension=(.31+.72*s(1150.,1485.,Y))*s(.998,.975,abs(u))
    tension*=1.-.35*s(0.,.36,side)*s(1150.,1350.,Y)
    wrinkle=(13.*np.sin(14*a-.017*Y)+7*np.sin(24*a+.018*Y)+4.3*np.cos(41*a-.012*Y)+10*np.cos(8*a+Y*.006))*tension
    close=1.-s(.89,1.,abs(u))
    x=sn*(R+wrinkle)+22.*np.sin(.005*Y+u*pi)*s(1590,1080,Y)
    y=Y+L*(center**2-.10*cs+side*.1)-np.maximum(-cs,0)*61.*s(1500,1160,Y)
    y+=14*np.cos(4*a-.004*Y)+19*np.sin(3*a+Y*.003)*s(1490,1040,Y)+8*np.cos(9*a-.009*Y)
    z=Z-cs*(np.where(cs>0,D,E)+wrinkle)+.7*wrinkle+14*np.sin(a*3-Y*.007)
    # A shallow zip channel and folded storm flap on one side.
    z-=10.*np.exp(-((1.-abs(u))/.022)**2)*s(1040,1170,Y)
    p=np.stack((x,y,z),axis=-1)
    color=np.broadcast_to(NAVY,p.shape).copy()
    color[:12]*=.40
    color*=((.903+.10*np.sin(a*2.3+Y*.01)+.067*np.cos(7*a-Y*.019))[:,:,None])
    color*=1.+s(1120,1010,Y)[:,:,None]*.25
    # The rescued orange field jacket panel and two weathered visibility stripes wrap the left shoulder.
    n=g.grid(p,color)
    g.seam(p[15],n[15],3.9,THREAD)
    g.seam(p[18],n[18],2.8,THREAD*.85)
    g.seam(p[32],n[32],3.5,THREAD*.85)
    for j in [0,-1]:
        guide=p[:,j]
        normal=n[:,j]
        # Fold the ends inside the collar, hiding the unfinished edge.
        g.tube(guide,9.,BLACK,m=9)
        g.tube(guide+normal*5.,4.,NAVY*1.4,m=6)
        oa=1 if j==0 else -2
        g.seam(p[14:,oa],n[14:,oa],3.2,THREAD*.93)
        path=guide[13:]+normal[13:]*4.
        zipper(g,path,normal[13:],1 if j==0 else -1)
    def shell(vv,jj):
        # Barycentric point on the EXACT exported triangle, not on a chord over the shoulder.
        vv=np.clip(vv,0.,52.9999)
        jj=np.clip(jj,0.,141.9999)
        i,k=vv.astype(int),jj.astype(int)
        a,b=(vv-i)[...,None],(jj-k)[...,None]
        f=np.minimum(1.-a,1.-b)
        def weights(array):
            return (array[i,k]*np.maximum(0.,1.-a-b)+array[i+1,k+1]*np.maximum(a+b-1.,0.)
             +array[i,k+1]*np.minimum(b,1.-a)+array[i+1,k]*np.minimum(a,1.-b))
        return weights(p),unit(weights(n))
    for first,last,j0,j1,offset,col in [(33.4,44.08,11.,57.,5.,RUST),(38.5,39.67,14.,54.,10.,ECRU),(40.42,41.58,14.4,53.7,10.,ECRU)]:
        row=np.linspace(first,last,24 if offset<8. else 5)[:,None]
        colid=np.linspace(j0,j1,79)[None,:]
        loc,normal=shell(row,colid)
        loc+=normal*offset
        # Worn high-visibility tape follows the bicep rather than a planar decal.
        var=.95+.08*np.sin(colid*1.31+row*2.6)+.041*randn(0.,1.,loc.shape[:2])
        g.grid(loc,col*var[...,None])
        for j in [0,-1]:
            g.tube(loc[j],3.1 if offset<8. else 1.95,col*.57,m=5)
            g.seam(loc[j],normal[j],1.2,col*1.29,False)
            g.tube(loc[:,j],2.4,col*.62,m=5)
    return shell

def zipper(g,path,n,direction):
    d=path_dist(path)
    knots=np.arange(4.,min(d[-1]-5.,1200.),11.4)
    def along(points):
        return np.column_stack([np.interp(knots,d,col) for col in points.T])
    loc=along(path)
    up=unit(along(n))
    tangent=unit(grad(loc))
    xaxis=unit(np.cross(tangent,up))*direction
    # Interlocking tarnished gunmetal links. Rounded die-pressed cross section.
    for j in range(len(knots)):
        x,y,z=xaxis[j],tangent[j],up[j]
        r=loc[j]+z*3.
        angles=np.linspace(0.,2.*pi,7)
        ring=2.65*np.cos(angles)[:,None]*z+3.4*np.sin(angles)[:,None]*y
        uu=r[None,None,:]+np.array([0.,6.8,12.9,14.])[:,None,None]*x[None,None,:]
        link=uu+np.array([1.,1.05,.86,.23])[:,None,None]*ring[None,:,:]
        g.grid(link,GUN*uniform(.85,1.24),'metal',flip=direction<0,closed=True)

def straps(g,shell):
    for side in [-1,1]:
        # v and u follow the curve around the shoulder. Transverse offsets vary along the strap.
        path=np.array([[52.95,8.5,0.,2.09],[50.,8.1,0.,2.03],[48.,8.36,.05,2.12],
            [46.,8.75,.07,2.14],[44.,9.44,.14,2.25],[42.,10.81,.61,2.39],
            [40.,13.73,1.31,2.38],[38.,17.06,1.67,1.96],[36.,22.,2.09,1.25],
            [34.65,27.,2.12,.58],[34.,34.,2.16,.05],[34.58,41.,2.17,-.63],
            [36.,47.,1.89,-1.38],[38.33,52.,1.55,-1.77],[41.,56.,.66,-2.15],
            [44.,59.5,.08,-2.23],[46.,60.6,.04,-2.17],[50.,61.5,0.,-2.09],[52.97,61.7,0.,-2.08]])
        r,jj,dr,dj=CubicSpline(np.arange(len(path)),path,axis=0)(np.linspace(0,len(path)-1,73)).T
        def landing(u):
            u=u[None,:]
            a=r[:,None]+dr[:,None]*u*side
            b=jj[:,None]+dj[:,None]*u*side
            loc,nn=shell(a,b if side==1 else 142.-b)
            return loc+nn*(8.5 if side==1 else 4.),nn
        c,n=landing(np.array([0.]))
        c=c[:,0];n=n[:,0]
        tangent=unit(grad(c))
        xaxis=unit(np.cross(tangent,n))
        width=np.full(len(c),206.)

        u=np.array([-1.,-.999,-.96,-.89,-.71,-.51,-.35,0.,.35,.51,.71,.89,.96,.999,1.])
        height=np.array([-12.,3.,13.,16.,18.,17.,18.,20.,18.,17.,18.,16.,13.,3.,-12.])
        from scipy.ndimage import gaussian_filter1d
        def smooth(v):return gaussian_filter1d(v,1.65,axis=0,mode='nearest')
        base,ns=landing(u)
        base,ns=smooth(base),unit(smooth(ns))
        p=base+ns*height[None,:,None]
        color=np.broadcast_to(CANVAS,p.shape).copy();color[:,[0,1,2,-1,-2,-3]]*=.52
        normals=g.grid(p,color,flip=True)
        back=base-ns*12.
        g.grid(back,LINER)
        for j in [2,-3]:g.tube(p[:,j],4.,BLACK)
        for j in [3,-4,4,-5]:g.seam(p[:,j],normals[:,j],1.25,THREAD*1.44,edge=False)
        # Narrow central webbing affixed with two seams, no free-floating buckle.
        u=np.array([-55.,-52.,-42.,0.,42.,52.,55.])
        height=np.array([18.,23.,24.,25.,24.,23.,18.])
        web,ns=landing(u/102.)
        web,ns=smooth(web),unit(smooth(ns))
        belt=web+ns*height[None,:,None]
        norms=g.grid(belt,BLACK*1.62,flip=True,grain=1.6)
        for j in [2,-3]:g.seam(belt[:,j],norms[:,j],1.4,THREAD*.66,edge=False)
        for j in [12,20]:
            origin=smooth(c)[j]+30.*n[j]
            p=[]
            for x,y in [(-70.,-33.),(-70.,25.),(-65.,34.),(-56.,37.),(53.,37.),(63.,34.),(70.,26.),(70.,-25.),(66.,-32.),(58.,-37.),(-57.,-37.),(-66.,-35.),(-70.,-33.)]:
                p.append(origin+x*xaxis[j]+y*tangent[j])
            g.tube(np.stack(p),8.,GUN*.72,'metal',m=7)
            g.tube(np.array([origin-65.*xaxis[j],origin+65.*xaxis[j]]),6.,GUN,'metal',m=7)

if __name__=='__main__':
    g=Garment()
    body(g);shell=coat(g);straps(g,shell)
    g.finish(Surface())
