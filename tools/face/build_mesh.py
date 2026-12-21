"""Catmull-Clark refinement, lighting occlusion queries and packed stream for the viewer."""
from fit import *
from scipy.sparse import csr_matrix
from time import perf_counter
import sys
sys.path.insert(0,str(TMP/'deps'))

def compact(a,q):
    ix,idx=np.unique(q.reshape(-1),return_inverse=True)
    return a[ix],idx.reshape(-1,4),ix

def cc(points,faces):
    n=len(points)
    m=len(faces)
    orig_edges=np.stack((faces,np.roll(faces,-1,axis=1)),axis=-1).reshape(-1,2)
    edge,rev,counts=np.unique(np.sort(orig_edges,axis=1),axis=0,return_counts=True,return_inverse=True)
    rev=rev.flatten()
    face_centres=points[faces].mean(axis=1)
    edge_centres=points[edge].mean(axis=1)
    adj_face=csr_matrix((np.ones(4*m),(rev,np.repeat(np.arange(m),4))),shape=(len(edge),m))
    new_edge=(2*edge_centres+adj_face@face_centres)/(2+counts[:,None])
    new_edge[counts==1]=edge_centres[counts==1]
    ve=csr_matrix((np.ones(len(edge)*2),(edge.ravel(),np.repeat(np.arange(len(edge)),2))),shape=(n,len(edge)))
    vf=csr_matrix((np.ones(m*4),(faces.ravel(),np.repeat(np.arange(m),4))),shape=(n,m))
    deg=np.maximum(1.,np.asarray(ve.sum(axis=1)))
    refined=(vf@face_centres+2*(ve@edge_centres))/(deg**2)+(1.-3./deg)*points
    boundary=edge[counts==1]
    marked=np.unique(boundary)
    refined[marked]=.75*points[marked]
    np.add.at(refined,boundary.ravel(),.125*points[boundary[:,::-1].ravel()])
    xx=rev.reshape(-1,4)+n
    child=np.stack([faces,xx,np.tile((np.arange(m)+len(edge)+n)[:,None],(1,4)),np.roll(xx,1,axis=1)],axis=2)
    return np.vstack([refined,new_edge,face_centres]),child.reshape(-1,4)

def triangles(q):
    return q[:,[0,1,2,0,2,3]].reshape(-1,3).astype('i')
def normalize(a):
    return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-8)
def occlude(p,q,n,samples):
    from embreex.rtcore_scene import EmbreeScene
    from embreex.mesh_construction import TriangleMesh
    sc=EmbreeScene()
    mesh=TriangleMesh(sc,p.astype('f'),triangles(q))
    rng=np.random.default_rng(731)
    a=normalize(np.cross(n,np.where((abs(n[:,1])<.9)[:,None],[0.,1.,0.],[0.,0.,1.])))
    b=np.cross(n,a)
    o=(p+n*.60).astype('f')
    phi=rng.uniform(-np.pi,np.pi,(len(n),1))
    jitter=rng.random((len(n),1))
    ao=np.zeros(len(o))
    for i in range(samples):
        r2=(i+jitter)/samples
        angle=phi+i*2.3999632
        ray=np.sqrt(1.-r2)*n+np.sqrt(r2)*(np.cos(angle)*a+np.sin(angle)*b)
        dist=sc.run(o,ray.astype('f'),np.full(len(o),400,'f'),query='DISTANCE')
        ao+=(1.-np.sqrt(np.clip(dist,0,400)/400.))**1.2
    ao/=samples
    e,_=gather(q)
    weights=csr_matrix((np.ones(len(e)),e.T),shape=(len(p),len(p)))
    weights=weights+weights.T
    denom=np.maximum(1,np.asarray(weights.sum(1)).ravel())
    for _ in range(3):
        ao=.65*ao+.35*(weights@ao)/denom
    return np.clip(1.-.91*ao,.15,1.)

def process(lod=2,samples=48):
    a,f,t,uv,rings,mirror=sculpt()
    a,f,original_id=compact(a,f)
    uv,t,_=compact(uv,t)
    for _ in range(lod):
        a,f=cc(a,f)
        uv,t=cc(uv,t)
    p=a[:,:3]
    n=normals(p,f)
    ao=occlude(p,f,n,samples) if samples else np.ones(len(p))
    # glTF seams duplicate points only at UV island boundaries. Normals agree across them.
    vid,tid=np.column_stack([f.ravel(),t.ravel()]).T
    pairs,percorner=np.unique(np.column_stack([vid,tid]),axis=0,return_inverse=True)
    i,j=pairs.T
    out=TMP/'sculpt'
    out.mkdir(parents=True,exist_ok=True)
    slots={}
    def dump(name,array,kind='f'):
        v=np.ascontiguousarray(array,dtype=kind)
        assert np.isfinite(v).all()
        v.tofile(out/(name+'.bin'))
        slots[name]=[len(v),v.size//len(v),v.dtype.name]
    dump('loc',p[i])
    dump('normal',n[i])
    dump('tex',uv[j])
    dump('orbit',a[i,12:16])
    dump('details',np.column_stack([ao[i],a[i,16]]))
    for k,name in enumerate(['blink','focus','calm'],start=1):
        d=a[:,3*k:3*k+3]
        dump(name,d[i])
        dump('n'+name,normals(p+d,f)[i]-n[i])
    faces=triangles(percorner.reshape(-1,4))
    dump('tri',faces,'I')
    print('surface',len(i),'vertices',len(faces),'triangles', 'AO percentiles',np.percentile(ao,[1,10,50,95]).round(3))
    (out/'config.json').write_text(json.dumps(slots))
    np.savez(TMP/'face-geometry.npz',p=p,n=n,f=triangles(f),features=a[:,12:],changes=a[:,3:12],ao=ao,original=original_id)
    return a,f
if __name__=='__main__':
    start=perf_counter()
    a,f=process(*[int(v) for v in sys.argv[1:]])
    print('time',round(perf_counter()-start,2))
