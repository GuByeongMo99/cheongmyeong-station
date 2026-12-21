"""Build and register the 3D quad cage. Coordinates are in front / profile registration units."""
from pathlib import Path
import numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
import json
from collections import Counter, defaultdict
ROOT=Path(__file__).resolve().parents[2]
REF=ROOT/'tools/face/ref'
TMP=ROOT/'.work/face'
TMP.mkdir(parents=True,exist_ok=True)

def load_cage():
    points,uv,faces,tex,groups=[],[],[],[],defaultdict(set)
    group='-'
    for line in (REF/'base.obj').read_text().splitlines():
        args=line.split()
        if not args: continue
        if args[0]=='v': points.append(list(map(float,args[1:4])))
        if args[0]=='vt': uv.append(list(map(float,args[1:3])))
        if args[0]=='g': group=args[1]
        if args[0]=='f':
            v,t=zip(*(map(int,arg.split('/')[:2]) for arg in args[1:]))
            if group=='body':
                faces.append(v)
                tex.append(t)
            else: groups[group].update(i-1 for i in v)
    P=np.array(points)
    for name,factor in [('asian-male-young',.88),('caucasian-male-young',.12)]:
        change=np.loadtxt(REF/(name+'.target'))
        P[change[:,0].astype(int)]+=change[:,1:]*factor
    return P,np.array(faces)-1,np.array(uv),np.array(tex)-1,groups

def gather(q):
    edge=np.sort(np.stack([q,np.roll(q,-1,1)],axis=-1),axis=-1).reshape(-1,2)
    return np.unique(edge,axis=0,return_counts=True)

if __name__=='__main__':
    p,q,uv,t,g=load_cage()
    print(p.shape,q.shape,q.max(),uv.shape)
    for name in ('joint-l-eye','joint-r-eye','joint-head'):
        print(name,p[list(g[name])].mean(0))
    a=p[:q.max()+1]
    print(a.min(0),a.max(0))
    for j in range(0,3):
        ids=np.where(a[:,1]>5.5)[0]
        for fun in [np.argmin,np.argmax]:
            i=ids[fun(a[ids,j])]
            print(i,a[i])
    edge,c=gather(q)
    print(Counter(c),edge[c==1][:10])

def raw():
    p,q,uv,t,g=load_cage()
    return np.stack((p[:,0]*467,570+(7.164-p[:,1])*465,50+(1.568-p[:,2])*445),axis=-1),q,uv,t,g

def normals(p,q):
    n=np.zeros_like(p)
    v=np.cross(p[q[:,2]]-p[q[:,0]],p[q[:,3]]-p[q[:,1]])
    np.add.at(n,q,np.tile(v[:,None,:],(1,q.shape[1],1)))
    return n/np.maximum(1e-12,np.linalg.norm(n,axis=-1,keepdims=True))

def plot(name,p,q,crop,scale=1,angle=0,limit=.0,vertex=True):
    from math import radians,sin,cos
    x,y,w,h=crop
    a=radians(angle)
    X=p[:,0]*cos(a)+p[:,2]*sin(a)
    Z=-p[:,0]*sin(a)+p[:,2]*cos(a)
    xy=np.column_stack((X-x,p[:,1]-y))*scale+18.
    inside=(X>=x)&(X<=x+w)&(p[:,1]>=y)&(p[:,1]<=y+h)
    Xn=normals(p,q)
    show=(Xn[:,0]*sin(a)-Xn[:,2]*cos(a))>limit
    svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*scale+36}" height="{h*scale+36}"><rect width="100%" height="100%" fill="#26282b"/><g stroke="#a8a29a" stroke-width=".9">']
    indices=set()
    zbuf=np.full((int(h*scale+38),int(w*scale+38)),1e5)
    for f in q[np.argsort(Z[q].mean(axis=1))[::-1]]:
        if not inside[f].any(): continue
        pts=xy[f]
        if np.linalg.det(np.stack([pts[2]-pts[0],pts[3]-pts[1]]))>0: continue
        shade=int(np.clip(93-.078*Z[f].mean(),15,92))
        rgb=f'rgb({shade},{shade+3},{shade+5})'
        ps=' '.join('%.2f,%.2f'%tuple(k) for k in pts)
        svg.append(f'<polygon points="{ps}" fill="{rgb}"/>')
        for i in f:
            if inside[i] and show[i]: indices.add(i)
    svg.append('</g><g font-size="11" font-family="Consolas" text-anchor="middle" fill="#fffab4" stroke="#25242c" stroke-width="1.8" paint-order="stroke">')
    if vertex:
        for j in sorted(indices,key=lambda i:Z[i],reverse=True):
            xp,yp=xy[j]
            if angle==0 and Z[j]>540:continue
            if angle>=80 and p[j,0]<-2:continue
            svg.append(f'<circle cx="{xp:.1f}" cy="{yp:.1f}" r="2" fill="#f66"/><text x="{xp:.1f}" y="{yp-3:.1f}">{j}</text>')
    svg.append('</g></svg>')
    (TMP/(name+'.svg')).write_text(''.join(svg),encoding='utf8')
