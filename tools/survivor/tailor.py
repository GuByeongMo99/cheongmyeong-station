"""Extend the approved portrait into a seated person. Units here are millimetres.
The avatar faces +Z, Y is up, origin on the platform under the third chair.
All the rigid pieces are fitted in the seated pose before baking occlusion.
"""
from pathlib import Path
import json, sys, struct
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.spatial.transform import Rotation

ROOT=Path(__file__).resolve().parents[2]
TMP=ROOT/'.work/survivor/raw'
TMP.mkdir(parents=True, exist_ok=True)
sys.path.insert(0,str(ROOT/'.work/face/deps'))
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

pi=np.pi
sin,cos=np.sin,np.cos
rng=np.random.default_rng(4107)
navy=np.array([.029,.037,.044])
rust=np.array([.315,.064,.022])
cream=np.array([.37,.328,.248])
web=np.array([.063,.057,.041])
leather=np.array([.053,.033,.021])
ash=np.array([.067,.070,.064])
fatigue=np.array([.083,.082,.057])
black=np.array([.016,.016,.014])
edge=np.array([.121,.11,.084])
steel=np.array([.157,.136,.108])
def smooth(a,b,p):
    f=np.clip((p-a)/(b-a),0,1)
    return f*f*(3-2*f)
def unit(x):
    return x / np.maximum(.0000001,np.linalg.norm(x,axis=-1,keepdims=True))
def path(knots,count):
    p=np.asarray(knots,float)
    s=np.r_[0,np.cumsum(np.maximum(.001,np.linalg.norm(np.diff(p[:,:3],axis=0),axis=1))**.67)]
    return CubicSpline(s/s[-1],p,axis=0,bc_type='natural')(np.linspace(0,1,count))
def interp(knots,count):
    p=np.asarray(knots,float)
    return PchipInterpolator(np.arange(len(p)),p,axis=0)(np.linspace(0,len(p)-1,count))
def length(x,axis=0):
    a=np.linalg.norm(np.diff(x,axis=axis),axis=-1)
    return np.concatenate([np.zeros_like(np.take(a,[0],axis)),np.cumsum(a,axis=axis)],axis=axis)
def rot(y=0,x=0,z=0):
    return Rotation.from_euler('YXZ',[y,x,z]).as_matrix().T
def join(shape,p):
    return np.broadcast_to(p,shape).copy()
def source():
    raw=(ROOT/'review/face/Cheongmyeong.glb').read_bytes()
    n=struct.unpack_from('<I',raw,12)[0]
    gl=json.loads(raw[20:20+n])
    def get(i):
        a=gl['accessors'][i]
        v=gl['bufferViews'][a['bufferView']]
        type_={5126:'f',5123:'H',5125:'I'}[a['componentType']]
        return np.frombuffer(raw,type_,offset=28+n+v['byteOffset'],count=v['byteLength']//np.dtype(type_).itemsize).copy().reshape(a['count'],-1)
    return {m['name']:{'p':get(a['POSITION'])*1000,'n':get(a['NORMAL']),
            'c':get(a['COLOR_0']) if 'COLOR_0' in a else None,'tri':get(o['indices']).reshape(-1,3).astype('i')}
        for m in gl['meshes'] for o in m['primitives'] for a in [o['attributes']]}

class Suit:
    # material codes: twill, rubber, leather, buckle, thread
    def __init__(self):
        self.pieces=[]
    def piece(self,p,n,col,tri,kind=0):
        pos=p.reshape(-1,3)
        n=unit(n.reshape(-1,3))
        c=join(p.shape,col).reshape(-1,3)
        self.pieces.append([pos,n,c,tri.reshape(-1,3),np.full(len(pos),kind)])
    def grid(self,p,col,kind=0,centre=None,normals=None,closed=False):
        nv,nu=p.shape[:2]
        ids=np.arange(nv*nu).reshape(nv,nu)[:-1,:-1].ravel()[:,None]
        tri=ids+np.array([0,nu,1,1,nu,nu+1])
        n=unit(np.cross(np.gradient(p,axis=0),np.gradient(p,axis=1)))
        if normals is not None:
            if np.sum(normals*n)<0:tri=tri[:,::-1]
            n=normals
        elif centre is not None and np.sum(n*(p-centre))<0:
            n=-n;tri=tri[:,::-1]
        if closed:n[:,0]=n[:,-1]=unit(n[:,0]+n[:,-1])
        self.piece(p,n,col,tri,kind)
        return n
    def sweep(self,knots,col,count=22,m=16,axis=(1,0,0),kind=0,fold=0,phase=0,ref=None,oval=1):
        # Parallel transport keeps the cloth seam running up the arm through a bent joint.
        a=path(knots,count)
        c=a[:,:3]
        d=unit(np.gradient(c,axis=0))
        axes=[];b=np.array(axis,float)
        for t in d:
            b=unit(b-(b@t)*t);axes.append(b)
        b=np.asarray(axes)
        second=np.cross(d,b)
        u=np.linspace(0,2*pi,m+1)[None,:,None]
        r=a[:,3,None,None];h=a[:,-1,None,None]
        f=length(c)[:,None,None]
        t=f/f[-1]
        wav=0.
        if fold:
            # Tension folds run along the limb, compression folds wrap around joints.
            k=phase
            tension=.75*cos(5*u+.031*f+k)+.57*sin(8*u+.018*f+k)+.25*cos(17*u+.043*f+k)
            w=.79*sin(.123*f+2.41*sin(2*u+.043*f)+k)+.37*cos(.173*f-2.5*sin(3*u)+k)
            strength=1 if ref is None else ref(t,u)
            wav=fold*(.77*tension+strength*w)*smooth(.04,.23,t)*(1.-smooth(.91,.99,t))
        cs=np.sign(cos(u))*abs(cos(u))**oval
        sn=np.sign(sin(u))*abs(sin(u))**oval
        p=c[:,None,:]+b[:,None,:]*cs*(r+wav)+second[:,None,:]*sn*(h+wav)
        color=join(p.shape,col)
        if fold:color*=np.maximum(.35,1.+.034*wav+.085*sin(f*.086+u*3))
        n=self.grid(p,color,kind,c[:,None,:],closed=True)
        return p,n
    def tube(self,points,r,col,kind=0,m=6):
        p=np.asarray(points,float)
        d=unit(np.gradient(p,axis=0))
        axis=np.eye(3)[np.argmin(abs(d[0]))]
        return self.sweep(np.column_stack((p,np.broadcast_to(r,len(p)))),col,len(p),m,axis,kind)
    def cord(self,pts,r,col,kind=0,k=18,m=6):
        return self.tube(path(pts,k),r,col,kind,m)
    def seam(self,pts,n,r=1.13,col=edge,kind=0):
        self.tube(pts+n*.36*r,r,col,kind,m=5)
    def button(self,center,axis,r,h,color=steel):
        a=unit(np.asarray(axis,float))
        b=np.array(center)+a*np.array([-.45,.18,.42,.5,.57])[:,None]*h
        rr=np.array([1,1,.96,.84,.07])*r
        self.sweep(np.column_stack((b,rr)),color,5,10,np.eye(3)[np.argmin(abs(a))],3)
    def band(self,p,n,start,end,color,offset=2.,kind=0,stitch=True):
        q=p[start:end+1]+n[start:end+1]*offset
        self.grid(q,color,kind,normals=n[start:end+1],closed=True)
        if stitch:
            for k in [0,-1]:self.seam(q[k],n[start+k if k==0 else end],.94,color*.66,kind)
    def box(self,center,size,r,col,axis=None,kind=0):
        # Tailored pouch with a rolled edge, dimensions measured across the seams.
        w,h,d=np.array(size)*.5
        r=min(r,w*.98,h*.98,d*.98)
        u=np.linspace(0,pi/2,5)
        lo=(-w+r,-h+r);hi=(w-r,h-r)
        perimeter=np.concatenate([np.array([x,y])+np.column_stack([cos(u+a),sin(u+a)])*r
           for x,y,a in [(hi[0],hi[1],0),(lo[0],hi[1],pi/2),(lo[0],lo[1],pi),(hi[0],lo[1],3*pi/2)]])
        perimeter=np.vstack((perimeter,perimeter[0]))
        k=np.array([.01,.95,1,1,.979,.925,.01])
        q=np.zeros((7,len(perimeter),3));q[:,:,:2]=k[:,None,None]*perimeter[None,:,:]
        q[:,:,2]=np.array([-d,-d,-d+r,d-r,d-.25*r,d,d+1.35])[:,None]
        if axis is not None:q=q@axis
        q+=np.array(center)
        self.grid(q,col,kind,centre=np.asarray(center),closed=True)
        return q
    def bake(self,face,standing=None,attributes=None):
        p,n,c,tri,k=[],[],[],[],[]
        start=0
        for x,y,z,f,m in self.pieces:
            ok=np.linalg.norm(np.cross(x[f[:,1]]-x[f[:,0]],x[f[:,2]]-x[f[:,0]]),axis=1)>.00001
            tri.append(f[ok]+start);start+=len(x)
            p.append(x);n.append(y);c.append(z);k.append(m)
        p,n,c,tri,k=np.vstack(p),np.vstack(n),np.vstack(c),np.vstack(tri),np.hstack(k)
        # Occlusion includes the lower jaw, seat and floor, but no direction-dependent shading.
        extra=np.array([[-400,488,-112],[400,488,-112],[-400,511,328],[400,511,328],
             [-500,0,-250],[500,0,-250],[-500,0,950],[500,0,950],
             [-400,522,-191],[400,522,-191],[-400,1080,-330],[400,1080,-330]])
        blockers=np.array([[0,1,2],[2,1,3],[4,5,6],[5,6,7],[8,9,10],[10,9,11]])
        if standing is not None:
            blockers=blockers[2:4]
        pts=np.vstack([p,extra,face['p']+([0,1258,163] if standing is None else standing)]).astype('f')
        ix=np.vstack([tri,blockers+len(p),face['tri']+len(p)+len(extra)]).astype('i')
        scene=EmbreeScene()
        mesh=TriangleMesh(scene,pts,ix)
        ao=np.zeros(len(p))
        samples=8 if '--test' in sys.argv else 64
        org=(p+n*1.45).astype('f')
        side=unit(np.cross(n,np.where((abs(n[:,0])>.7)[:,None],[0,1,0],[1,0,0])))
        up=np.cross(n,side)
        t=rng.uniform(0,2*pi,(len(p),1))
        jitter=rng.random((len(p),1))
        for i in range(samples):
            r=(i+jitter)/samples
            a=t+2.39996323*i
            ray=(np.sqrt(1.-r)*n+np.sqrt(r)*(side*cos(a)+up*sin(a))).astype('f')
            d=scene.run(org,ray,np.full(len(p),244,'f'),query='DISTANCE')
            ao+=(1.-np.sqrt(np.clip(d/244.,0,1)))**1.18
        opacity=np.clip(1.-ao/samples,.12,1.)**1.37
        # Keep the dark woven trim distinct even after quantisation.
        c=np.maximum(.0004,c*opacity[:,None])
        values={'position':p*.001,'normal':n,'tint':np.column_stack((c,k)),'tri':tri}
        if attributes:values.update(attributes)
        header={}
        for key,v in values.items():
            x=np.ascontiguousarray(v,dtype='I' if key=='tri' else 'f')
            assert np.isfinite(x).all()
            x.tofile(TMP/(key+'.bin'));header[key]=list(x.shape)
        (TMP/'suit.json').write_text(json.dumps(header))
        print('Tailored uniform',header,'bounds',p.min(0).round(1),p.max(0).round(1))

def torso(g,model,pack=True):
    # Ease the wide portrait shoulder into two sleeves and lean from the hip.
    # All zip teeth, webbing, buckles and stitch rows undergo the same deformation.
    for part,kind in [('Jacket_Collar_Webbing',0),('Fasteners',3),('Lockstitches',4)]:
        m=model[part];p=m['p'].astype(float)
        x,y,z=p.T
        s=smooth(143,352,-y)
        side=smooth(105,240,abs(x))
        p[:,0]*=1.-.28*s*side
        p[:,2]*=1.-.125*s
        # The portrait originally ended at the chest. Tuck its cut edge into the waist.
        tuck=smooth(312,374,-y)
        p[:,0]*=1.-.154*side*tuck
        p[:,2]*=1.-.075*tuck
        q=p@rot(x=.172)+[0,1258,163]
        n=unit(m['n']@rot(x=.172))
        weight=smooth(0.,.013,m['c'][:,2]-m['c'][:,0])
        c=m['c']*(1.+weight[:,None]*[.05,-.02,-.165])
        g.piece(q,n,c,m['tri'],kind)
    # Outer shell extending up under the old hem. The folds close at the belt.
    nodes=[
       [965,171,100,106,125],[926,180,100,119,131],[900,184,99,122,130],
       [881,186,98,131,131],[858,183,95,131,128],[825,178,87,124,126],
       [776,175,78,125,124],[741,180,69,132,130],[728,184,66,139,128],
       [707,182,58,133,131],[684,184,52,138,136],[672,191,46,147,143],
       [642,192,36,145,144],[626,193,31,143,147],[619,189,34,140,138],[615,164,34,125,121]]
    y,r,z,d,e=interp(nodes,41).T[:,:,None]
    a=np.linspace(-pi,pi,81)[None,:]
    wr=(3*sin(9*a+y*.041)+2*sin(18*a-.03*y)+1.5*sin(26*a+.057*y)+2*cos(13*a+y*.02))
    w=smooth(961,866,y)*(1-smooth(.82,1,cos(a))*.62)
    z=z+(np.where(cos(a)>0,d,e)+wr*w)*cos(a)
    x=(r+wr*w)*sin(a)
    y=y+sin(3*a+y*.036)*4.+2.5*sin(a*5.+y*.061)+6*sin(a)
    shell=np.stack([x,y,z],-1)
    color=navy*(.84+.12*cos(4*a+y*.069)+.05*wr)[...,None]
    n=g.grid(shell,color,centre=np.mean(shell,axis=1,keepdims=True),closed=True)
    for j in [13,34,36]:g.seam(shell[j],n[j],1.9,navy*1.9)
    g.tube(shell[:,40]+[0,0,1.3],6,black)
    g.tube(shell[:,40]+[0,0,6.5],2,steel,3)
    g.box([0,869,238],[17,27,7],3.3,steel,rot(x=.15),3)
    g.cord([[0,874,243],[10,861,247],[4,839,246],[-6,852,247],[0,869,243]],1.55,edge,3)
    for s in [-1,1]:
        # Webbing returning around the rib cage.
        strap=np.array([[s*98,949,206],[s*103,912,215],[s*111,876,213],[s*123,822,188],
                  [s*140,768,165],[s*158,732,138],[s*177,707,83],[s*178,695,3],[s*147,715,-81]])
        c=path(strap,25)
        side=unit(np.cross(np.gradient(c,axis=0),unit(c-[0,780,70])))
        q=c[:,None,:]+side[:,None,:]*np.array([-20,-18,-14,0,14,18,20])[None,:,None]
        nn=g.grid(q,web,centre=np.array([0,780,70]))
        g.grid(q-nn*3.,black,centre=np.array([0,780,70]))
        for j in [0,-1]:g.seam(q[:,j],nn[:,j],1.71,web*1.79)
        g.box([s*109,905,221],[47,20,9],3,web*1.23,rot(.23*s,.05,.07*s))
        corner=[s*87,769,202]
        axis=rot(s*.33,.024,-s*.065)
        g.box(corner,[110,108,44],16,navy*.88,axis)
        q=g.box(np.array(corner)+[s*4,32,22],[113,37,11],5,navy*1.1,axis)
        g.tube(q[-2],1.,ash)
        g.button(np.array(corner)+[s*8,28,30],axis[2],5,3)
    # Backpack, bellows pocket, zipper piping and rolled top.
    if not pack:return
    g.box([0,831,-97],[324,382,153],54,web*.86,rot(x=.18))
    for s in [-1,1]:
        a=rot(s*1.41,.05)
        q=g.box([s*152,833,-92],[99,211,49],23,web,a)
        g.tube(q[4],2.45,black)
        g.box([s*170,893,-93],[102,41,17],7,web*1.12,a)
        g.cord([[s*112,894,-154],[s*116,971,-116],[s*125,1035,-44],[s*130,1090,18]],18,web)

def sleeve(g,s):
    # Shoulder cap, flexed elbow, forearm and fitted cuff. Relaxed, unequal poses.
    shift=(1-s)*.5
    knots=[[133,1012,123,54,74],[166,1009,126,71,86],[192,995,132,76,84],
      [207,969,145,72,81],[215,935,161,71,77],[222,892,181,69,74],
      [232,833,201,67,67],[233,786,218,67,67],[228,761,244,71,66],
      [214,739,274,64,63],[204,720,308,62,60],[193,701,354,57,53],
      [185,686,391,48,46],[181,672,417,45,44],[180,666,434,42,42],
      [180,664,441,39,38],[180,662,446,31,33]]
    a=np.array(knots,float);a[:,0]*=s
    k=smooth(1010,680,a[:,1]);a[:,2]-=shift*k*41.;a[:,1]+=shift*7*k
    a[:,0]+=shift*smooth(787,662,a[:,1])*22
    a[:,0]-=s*7*smooth(863,996,a[:,1])
    p,n=g.sweep(a,navy,71,40,fold=5.4,phase=.72+3*s,ref=lambda t,u:.29+.84*np.exp(-((t-.49)/.213)**2)+.54*np.exp(-((t-.74)/.12)**2))
    for i in [6,22,53]:g.seam(p[i],n[i],1.36,navy*1.53)
    for j in [7,23]:g.seam(p[6:55,j],n[6:55,j],1.46,navy*1.55)
    if s>0:
        g.band(p,n,8,20,rust,3.)
        g.band(p,n,12,13,cream,5.2)
        g.band(p,n,15,16,cream,5.2)
    else:
        # Small pass pocket on the other upper sleeve
        q=g.box([-285,921,170],[91,102,25],12,navy,rot(-1.47,-.15,.12))
        g.tube(q[-2],1.16,ash)
        g.box([-297,950,162],[96,32,10],4,navy*1.26,rot(-1.47,-.15,.12))
        g.button([-303,945,162],[-1,0,0],5,3.)
    g.band(p,n,58,66,black*1.6,3.27)
    g.band(p,n,60,64,web,5.)
    g.button(p[62,0 if s>0 else 20],n[62,0 if s>0 else 20],7.,12.)
    return a[-1,:3]

def glove(g,s,wrist):
    # Articulated leather work glove. Digits curl separately over the patella.
    center=wrist+np.array([-5*s,-10.,14.])
    def hand(nodes):
        a=np.array(nodes,float);a[:,0]*=s
        a[:,:3]=a[:,:3]@rot((.21 if s<0 else -.05),-.065,-s*.145)+center
        return a
    palm=hand([[2,32,-59,34,29],[4,22,-33,35,28],[2,12,-11,37,27],
             [1,3,4,42,26],[-1,-6,27,47,25],[-3,-14,46,47,24],
             [-4,-22,58,42,20],[-4,-26,63,38,10],[-4,-30,65,29,3]])
    p,n=g.sweep(palm,leather*.84,22,24,kind=2,fold=.72,oval=.8)
    g.band(p,n,2,6,black,1.4,2)
    g.band(p,n,8,16,leather*1.15,1.63,2)
    for k in (-27,-8,11,29):
        y=12.-abs(k)*.13
        a=hand([[k,y+6,2,3,6],[k,y+5,10,6,6],[k,y,28,7,7],[k,y-7,41,7,7],
                [k,y-13,52,7,5],[k,y-18,55,5,3]])
        g.sweep(a,leather*.78,13,8,kind=2)
    for j in [5,8,17,20]:g.seam(p[6:17,j],n[6:17,j],.88,leather*.66)
    for i,(x,sz,bend) in enumerate([(-36,1.,1.),(-14,1.06,1.),(8,.96,.93),(29,.78,.84)]):
        start=-19.+(i-1)*1.75;z=51.-max(0,i-1)*3.
        r=11.65-i*.44
        nodes=[]
        for off,depth,side,rad in [(7,-8,0,.86),(0,2,0,1.),(-12,16,1,.97),(-28,24,2,.9),(-39,26,3,.94),(-49,25,4,.83),(-60,21,3,.83),(-69,16,2,.79),(-74,13,1,.56),(-76,11,0,.17)]:
            nodes.append([x+(i-1.9)*side,start+sz*off,z+bend*depth,r*rad*1.045,r*rad*1.09])
        q,nn=g.sweep(hand(nodes),leather*(.87+i*.027),18,10,kind=2,fold=.43,phase=i)
        g.band(q,nn,6,8,black*1.45,.79,2,False)
        g.band(q,nn,13,17,black*1.31,.79,2,False)
        g.seam(q[2:16,0],nn[2:16,0],.58,leather*1.6)
    thumb=hand([[-14,2,-8,17],[-30,-7,3,20],[-42,-12,12,19],
                [-55,-23,24,14],[-58,-36,35,13.4],[-58,-48,38,11.8],[-55,-56,38,8],[-53,-59,37,2]])
    p,n=g.sweep(thumb,leather,16,12,kind=2,axis=(0,0,1),fold=.57)
    g.band(p,n,9,14,black*1.48,.75,2,False)

def leg(g,s):
    offset=(s+1)*.5
    # One continuous leg, with wider pleats above the knee and across the instep.
    a=np.array([
      [80,596,-116,61,48],[85,599,-84,98,94],[88,603,-20,109,114],
      [96,608,48,110,119],[108,610,132,101,112],[124,606,218,98,107],
      [144,594,287,92,94],[158,581,353,87,84],[170,573,417,84,73],
      [174,561,453,82,71],[179,541,482,81,75],[182,514,493,76,76],
      [185,478,492,73,71],[184,431,485,72,72],[182,393,478,74,76],
      [181,342,470,77,75],[181,293,466,73,70],[182,238,462,66,62],
      [183,188,461,67,61],[184,157,461,60,59],[184,141,461,53,48],
      [184,119,461,39,40]],float)
    a[:,0]*=s
    k=smooth(210,460,a[:,2])
    a[:,2]+=k*(offset-1)*28.+smooth(520,134,a[:,1])*(offset-.5)*110.
    a[:,0]+=s*13*smooth(444,215,a[:,1])*offset
    p,n=g.sweep(a,fatigue,86,34,fold=5.4,phase=s*2.,ref=lambda t,u:.25+.49*smooth(.29,.49,t)+.25*sin(u*2))
    # Compress the back of the thigh onto the sloping sling rather than leaving an air gap.
    y0=np.clip(488+(p[:,:,2]+70.)*(22./380),488,509)
    p[:,:,1]=np.where((p[:,:,2]<330.)&(p[:,:,1]<540.),np.maximum(p[:,:,1],y0-1.),p[:,:,1])
    for i in [17,27,49,66,72]:g.seam(p[i],n[i],1.73,fatigue*.6)
    for j in [0,1,17,18]:g.seam(p[14:75,j],n[14:75,j],1.42,fatigue*1.19)
    g.band(p,n,70,76,ash*.88,2.1)
    g.band(p,n,72,74,web,3.9)
    # Reinforced knee patch is cut from the very same bent grid.
    j=np.arange(5,13)
    q=p[31:48,j]+n[31:48,j]*2.6
    nn=n[31:48,j]
    g.grid(q,fatigue*.78,normals=nn)
    for k in [0,-1]:
        g.seam(q[k],nn[k],1.,fatigue*1.24)
        g.seam(q[:,k],nn[:,k],1.,fatigue*1.24)
    angle=rot(s*1.31,-.13,-s*.09)
    label=[s*214,595,222]
    q=g.box(label,[147,119,32],15,fatigue*.81,angle)
    g.tube(q[4],1.44,ash)
    g.box(np.array(label)+[s*12,37,-4],[144,44,16],7,fatigue*1.16,angle)
    for z in [-41,41]:
        g.button(np.array(label)+[s*(31-z*.22),31,z+6],angle[2],6,5)
    return a[-1,:3]

def boot(g,s,ankle):
    # Sculpted last, rounded toe cap with a separate rand and heel counter.
    angle=rot(.19*s-.029)
    at=np.array([ankle[0],0.,ankle[2]])
    def local(x):return np.asarray(x)@angle+at
    u=np.linspace(-pi,pi,45)
    c=np.sign(cos(u))*abs(cos(u))**.77
    b=np.sign(sin(u))*abs(sin(u))**.83
    def form(r,y,front,back,shift=0):
        x=shift+r*b*(.925+.095*c-.059*cos(2*u+.2))
        z=(back+front)*.5+(front-back)*.5*c
        x+=smooth(34.,224.,z)*s*8.
        return np.stack([x,y+4.25*smooth(108,217,z),z],-1)
    sole=np.stack([form(*row) for row in [
        [4,5,108,94],[58,6,206,-77],[64,7,215,-84],[67,14,217,-86],
        [67,22,216,-85],[65,23,215,-84],[65,33,213,-83],[62,38,209,-81],[46,39,193,-68]]])
    n=g.grid(local(sole),black,1,centre=local([0,19,55]),closed=True)
    g.band(local(sole),n,5,6,ash*.66,1.2,1)
    g.seam(local(sole[7]),n[7],1.4,web,2)
    for k in range(11):
        z=-66+25*k
        for d in [-1,1]:
            g.box(local([d*29,6+4*smooth(108,218,z),z]),[52,11,17],4,black*.82,rot(-.23*d)@angle,1)
    rows=np.array([[54,31,195,-79],[62,36,208,-79],[62,47,207,-80],
        [60,61,200,-77],[58,74,185,-74],[56,84,154,-72],[53,88,124,-72],
        [53,94,103,-68],[54,112,82,-68],[56,132,68,-65],[56,154,59,-63],
        [59,176,59,-62],[61,194,62,-63],[57,212,58,-57],[44,216,46,-48],[39,172,39,-42]],float)
    outer=np.stack([form(*a) for a in interp(rows,38)])
    y=outer[...,1]
    wr=sin(.28*y+u*4.)*2.1*smooth(43.,93.,y)
    outer[...,0]+=b*wr;outer[...,2]+=c*wr
    worn=.74+.24*smooth(40,88,y)+.14*sin(7*u+y*.114)
    shell=local(outer)
    n=g.grid(shell,worn[...,None]*leather,2,centre=local([0,65,11]),closed=True)
    g.band(shell,n,0,5,black*1.4,1.75,1)
    g.band(shell,n,28,33,black*1.86,2.05,2)
    for j in [6,12,27]:g.seam(shell[j],n[j],1.15,leather*1.72,2)
    # Tongue beneath each individually crossed pair of waxed laces.
    y0=np.array([80,85,91,100,117,136,152,170,187])
    z0=np.array([165,146,124,102,85,72,66,64,65])
    ramp=np.column_stack([np.full(len(y0),s*3),y0,z0])
    surf=ramp[:,None,:]+np.array([-34,-30,-18,0,18,30,34])[None,:,None]*np.array([1.,0.,0.])
    surf[:,:,2]+=np.array([-16,-7,1,3,1,-7,-16])
    g.grid(local(surf),leather*1.17,2,centre=at)
    for d in [-1,1]:
        g.tube(local(ramp+[d*31,3,-4]),3.2,leather*1.93,2)
        for i in range(1,8):
            q=ramp[i]+[d*24,4,-3]
            g.button(local(q),np.array([0,.64,.78])@angle,5.3,3,steel*.78)
            if i==7:continue
            q2=ramp[i+1]+[-d*24,5,-3]
            mid=(q+q2)*.5+np.array([0,6,9])+[0,1.17*d,1.14*d]
            g.cord(local([q,mid,q2]),2.4,edge*.79,0,8,6)
    for d in [-1,1]:
        g.cord(local([[0,141,80],[14*d,156,79],[46*d,168,61],
              [52*d,157,60],[35*d,150,73],[7*d,152,80],[42*d,124,78]]),2.37,edge*.77)

def main():
    model=source()
    g=Suit()
    torso(g,model)
    for s in [-1,1]:
        boot(g,s,leg(g,s))
        glove(g,s,sleeve(g,s))
    g.bake(model['Face'])
if __name__=='__main__':main()
