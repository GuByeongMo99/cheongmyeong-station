"""Portrait registration, orbital construction and expression keys. No runtime face tracking."""
from sculpt import *
def curve(x,*knots):
    xp,fp=np.array(knots).T
    return np.interp(x,xp,fp)
def s(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)

# Pairs are landmarks on the cage, absolute offset from front centre,
# scanline on front, and profile distance from the left. Positive z points backwards.
LANDMARKS = [
 (881,0,76,536),(882,0,99,425),(879,0,94,686),(5368,0,160,838),
 (1013,0,143,339),(5554,0,177,291),(1015,0,216,251),(983,0,256,219),(5243,0,293,197),
 (251,0,315,182),(244,0,361,166),(3750,0,385,156),(5320,0,415,149),
 (237,0,445,141),(234,0,477,134),(227,0,508,134),(220,0,533,143),(169,0,550,149),
 (136,0,563,151),(132,0,579,149),(133,0,595,141),(134,0,612,128),(135,0,630,114),
 (131,0,647,102),(5063,0,669,88),(164,0,687,77),(201,0,702,67),(291,0,715,58),
 (5134,0,729,51),(294,0,740,49),(5054,0,753,50),(297,0,762,55),
 (302,0,774,62),(307,0,784,79),(312,0,789,91),(317,0,796,103),
 (343,0,803,105),(5072,0,812,103),(5342,0,830,96),
 (362,0,846,89),(455,0,854,86),(466,0,864,84),(467,0,874,85),
 (509,0,880,90),(468,0,885,99),(474,0,889,110),(520,0,891,118),
 (540,0,891,118),(493,0,893,112),(494,0,897,105),(513,0,907,98),
 (495,0,918,95),(496,0,928,96),(492,0,938,105),(5337,0,952,118),
 (491,0,968,125),(724,0,985,121),(733,0,1010,112),(5162,0,1034,111),
 (5211,0,1056,117),(5171,0,1075,128),(5225,0,1086,141),(5296,0,1096,159),
 (732,0,1102,188),(747,0,1104,212),(780,0,1104,241),(991,0,1102,278),
 (783,0,1106,310),(787,0,1126,333),(791,0,1180,347),
 (797,0,1250,376),(803,0,1317,397),(809,0,1372,420),
 (969,0,240,910),(5379,0,320,953),(962,0,412,977),(5389,0,484,985),
 (955,0,551,980),(948,0,618,959),(941,0,680,932),(5544,0,730,908),
 (5266,0,771,886),(5284,0,809,866),(934,0,850,842),
 (853,0,909,825),(854,0,966,824),(855,0,1030,842),(856,0,1090,867),
 (857,0,1163,897),(858,0,1257,926),(1496,0,1306,944),
 # supraorbital ridge and temples
 (970,187,124,546),(971,249,165,544),(974,297,228,551),(975,330,290,550),
 (987,343,350,556),(5395,349,409,552),(979,350,468,573),
 (273,311,391,407),(271,319,463,417),
 (236,73,445,144),(230,120,442,145),(231,196,456,174),
 (233,75,476,137),(222,155,477,150),(224,192,483,165),(225,218,494,185),
 (262,252,494,229),(208,75,505,141),(205,115,498,145),
 (204,152,499,155),(206,188,504,169),(207,215,514,190),(209,48,525,147),
 (113,55,556,166),(97,60,584,181),(107,56,605,175),(182,54,659,153),
 (171,133,525,172),(176,155,514,165),(153,184,533,190),(175,84,532,169),
 (160,226,544,213),(211,253,541,239),(215,267,569,264),
 (193,253,567,249),(195,253,596,243),(218,254,642,219),(906,228,645,197),
 (183,198,637,184),(191,175,643,174),(140,140,627,167),(143,66,611,178),
 (192,192,679,173),(219,237,689,194),(213,220,673,184),
 # nose alae and columella
 (125,16,648,106),(162,25,687,88),(198,38,701,93),(202,48,701,108),
 (197,66,715,133),(184,93,721,163),(279,42,716,84),(278,46,731,77),
 (277,46,739,75),(280,59,731,94),(276,43,757,77),(275,39,764,81),
 (274,41,766,89),(292,32,739,63),(295,28,758,65),(300,23,768,69),
 (298,29,773,88),(302,0,774,62),(303,21,779,99),(313,31,786,116),
 (287,68,767,106),(336,80,761,120),(337,82,773,135),(284,82,745,135),
 (282,76,734,121),(286,66,783,129),(288,82,784,145),(319,74,772,112),
 (322,60,771,98),(344,53,777,112),(351,33,778,107),
 # lips and chin
 (356,25,841,91),(460,28,856,90),(462,29,885,100),
 (452,54,870,99),(410,80,864,114),(411,93,872,125),
 (417,83,888,131),(449,75,885,124),(416,90,891,138),(440,94,917,137),
 (441,105,912,142),(422,114,899,146),(403,117,905,149),
 (378,124,880,141),(376,127,850,141),(372,108,830,141),
 (900,151,839,156),(484,58,925,111),(478,84,921,125),
 (486,29,940,106),
 # jawline, neck and mastoid
 (270,307,780,420),(738,296,838,572),(5242,297,846,423),(736,287,866,361),
 (5241,288,894,402),(735,273,910,323),(5240,275,943,378),(737,255,976,341),
 (739,268,931,490),(997,264,940,557),(998,260,966,530),(999,226,1007,466),
 (762,263,999,553),(761,246,1020,512),(763,240,1063,525),(764,256,1044,554),
 (765,239,1116,532),(766,255,1095,554),(767,257,1172,553),
 (777,267,1236,527),(827,265,1167,769),(1037,118,1167,376),
 (1038,87,1175,360),(1036,192,1134,458),
 # ears
 (865,336,547,657),(5402,314,591,511),(5411,314,649,517),
 (5438,392,599,665),(5444,402,611,691),(5441,396,672,721),(5440,390,696,712),
 (5454,364,783,636),(5451,349,809,616),(5450,338,821,591),(5428,324,828,581),
 (5414,318,810,554),(5436,317,795,562),(5434,320,728,552),(5424,322,665,561),
 (5426,332,622,592),(5416,360,587,654),(5412,315,725,538),(5410,290,801,636)
]
# The aperture loop follows the lid edge, clockwise, from upper centre on the right eye.
RIM=[1,54,57,60,102,63,66,69,72,53,5080,50,47,44,41,36,33,30,5078,27,24,21,18,15,12,9,6,0]
RIMXY=np.array([(141,553),(121,554),(103,558),(91,568),(84,578),(81,584),
    (78,587),(79,588),(82,586),(89,583),(98,584),(106,585),(122,586),(141,587),
    (162,586),(177,584),(189,581),(198,578),(204,576),(208,576),(211,576),
    (211,574),(206,572),(201,569),(194,564),(184,559),(165,555),(154,553)],float)
def cornea(x,y):
    # Sclera and anterior corneal bulge, including naturally recessed temporal corners.
    d=x-139.
    return 180.8 + d*.267 + d*d*.0059 + (y-570.)**2*.0065-3.3*np.exp(-((d/28.)**2+((y-568)/24.)**2))

def curve_closed(x):
    return 585.4+6.0*np.exp(-((x-144)/45)**2)-5.3*s(163,220,x)-2*np.exp(-((x-97)/14)**2)
def buckle(x,y,side=1):
    return .85*np.sin(.008*x+.005*y)*side
def get_mirror(p):
    return cKDTree(p).query(p*[-1,1,1])[1]

def fit_shape(rawp,quad):
    p=rawp.copy()
    mirror=get_mirror(p)
    # Set landmark constraints and their bilateral counterparts.
    controls={}
    for j,x,y,z in LANDMARKS:
        controls[j]=np.array([-x,y,z],float)
    for j,(x,y) in zip(RIM,RIMXY):
        controls[j]=np.array([-x,y,cornea(x,y)-2.2])
    for j,target in list(controls.items()):
        if target[0]!=0: controls[mirror[j]]=target*[-1,1,1]
    ix=list(controls.keys())
    src=p[ix]
    offsets=np.array(list(controls.values()))-src
    warp=RBFInterpolator(src,offsets,kernel='thin_plate_spline',smoothing=90)
    region=np.where(p[:,1]<1700)[0]
    p[region]+=warp(p[region])*s(1650,1260,p[region,1])[:,None]
    # Small natural asymmetry, independent of UVs.
    x,y,z=p.T
    m=s(500,120,z)*s(1085,700,y)*s(230,460,y)
    p[:,1]+=m*(1.45*np.sin(x*.012+y*.015)-1.3*np.tanh(x/60))
    p[:,0]+=m*(1.7*np.sin(y*.021))
    p[:,2]+=m*(1.2*np.sin(x*.013+y*.009))
    # Let the cropped body recede inside the shirt below the neckline.
    r=s(1200.,1460.,p[:,1])
    p[:,0]*=1.-r*.56*s(215.,582.,abs(p[:,0]))
    p[:,2]=661.+(p[:,2]-661.)*(1.-r*.22*s(595.,897.,p[:,2]))
    return p,mirror

INNER=[6756,6763,6775,6773,6768,6767,6769,6764,6765,6766,6782,6771,6772,6774,6776,6777,6778,6770,6783,6779,6780,6781,6758,6759,6760,6761,6762,6757]

def orbital_loops(q):
    e,_=gather(q)
    adj=defaultdict(set)
    for i,j in e:
        adj[i].add(j);adj[j].add(i)
    rings=[INNER,RIM]
    for i in range(7):
        rings.append([int(next(iter(adj[j]-set(rings[-1])-set(rings[-2])))) for j in rings[-1]])
    return np.asarray(rings)

def eyelids(p,q,mirror):
    # Each orbit has nine continuous rings surrounding living eye geometry.
    # Interpolate the eyelid *over* the globe instead of scaling a painted eye.
    rings=orbital_loops(q)
    orbital=np.zeros((len(p),4))
    shut=p.copy()
    upper=np.array([not (6<i<=20) for i in range(28)])
    for side,all_rings in [(-1,rings),(1,mirror[rings])]:
        x0,y0,z0=p[all_rings[1]].T
        rx=np.abs(x0)
        # Slightly different creases and lid openings.
        span=s(76,116,rx)*s(219,170,rx)
        open_limit=np.where(upper,-.65,1.2)
        for k,ring in enumerate(all_rings):
            x,y,z=p[ring].T
            if k==0:
                x=x0.copy()
                y=y0.copy()+np.where(upper,1.0,-1.0)*span
            if k<=2:
                z=cornea(abs(x),y)+[5.0,-2.8,-7.5][k]
            if k in (3,4,5,6):
                z=np.minimum(z,cornea(abs(x),y)-np.where(upper,[9.2,7.2,4.5,4.5][k-3],6.0))
            p[ring]=np.column_stack((x,y,z))
            # Close along a gentle arch. The inner edge intersects the ball but never the other lid at rest.
            f=[1.,1.,.94,.81,.60,.45,.31,.14,0][k]
            close=curve_closed(rx)+(-side*.85)
            if k==0:
                close+=np.where(upper,2.1,-2.1)
            elif k==1:
                close+=np.where(upper,.85,-.85)
            y1=y+(close-y0)*np.where(upper,f,[1.,1.,.93,.69,.53,.35,.25,.12,0][k])
            z1=z+np.minimum(1.,f*1.9)*(cornea(abs(x),y1)-cornea(abs(x),y))
            z1+=np.where(upper,-1.45*np.sin(np.pi*f)*span,0)
            shut[ring]=np.column_stack((x,y1,z1))
            orbital[ring,0]=np.where(upper,1,-1)
            orbital[ring,1]=[1.,1.,.82,.55,.34,.19,.10,.03,0][k]
            orbital[ring,2]=close
            orbital[ring,3]=k
    return shut-p,orbital,rings

def expressions(p):
    x,y,z=p.T
    ax=abs(x)
    region=s(350,180,z)
    def falloff(cx,cy,w,h):
        return region*np.exp(-((ax-cx)/w)**2-((y-cy)/h)**2)
    focus=np.zeros_like(p)
    brow=falloff(75,504,95,40)
    focus[:,0]=-np.tanh(x/41)*12*brow
    focus[:,1]=12*brow-5*falloff(208,496,70,61)-5*falloff(175,648,120,55)
    focus[:,2]=-5*brow+2*falloff(95,476,74,29)
    focus[:,1]+=6*falloff(100,895,55,34)
    focus[:,2]+=3.8*falloff(60,891,96,73)
    calm=np.zeros_like(p)
    cheek=falloff(202,711,91,102)
    lip=falloff(122,893,60,56)
    calm[:,1]=-17*lip-12*cheek-9*falloff(87,496,130,54)
    calm[:,2]=4*lip-8*cheek
    calm[:,0]=np.sign(x)*(12*lip+4*cheek)
    return focus,calm

def cut(p,q,uv,t,mirror):
    # Separate at authored UV charts. Omit the eye socket sacks, tongue and the lower body.
    u,v=uv[t].mean(1).T
    top=(p[q].mean(1)[:,1]<1500)&(p[q].mean(1)[:,1]>-500)
    skin=top&(u>.62)&(v>.14)
    neck=top&(u>.20)&(u<.57)&(v>.815)
    # Exclude the two redundant inner rings behind the new eye surface.
    ix=np.r_[INNER,mirror[INNER]]
    trim=(np.isin(q,ix).any(1))&(~np.isin(q,np.r_[RIM,mirror[RIM]]).any(1))
    skin &= ~trim
    e,c=gather(q[skin])
    # Remove islands isolated within the eye.
    from scipy.sparse.csgraph import connected_components
    _,lab=connected_components(coo_matrix((np.ones(len(e)),e.T),(len(p),len(p))),directed=False)
    skin &= lab[q[:,0]]==lab[294]
    keep=skin|neck
    # Atlas 3072 square. Face and ear chart above, neck chart below it.
    uvh=uv.copy()
    faceid=np.unique(t[skin])
    neckid=np.unique(t[neck])
    uvh[faceid]=np.column_stack((.5+(uv[faceid,1]-.4832)*1.46,.015+(uv[faceid,0]-.64)*1.82))
    uvh[neckid]=np.column_stack((.5+(uv[neckid,0]-.3805)*2.68,.711+(uv[neckid,1]-.82)*1.79))
    return q[keep],t[keep],uvh

def sculpt():
    original,q,uv,t,group=raw()
    p,mirror=fit_shape(original,q)
    blink,orb,rings=eyelids(p,q,mirror)
    focus,calm=expressions(p)
    ear=np.zeros(len(p))
    idx=np.r_[5412:5544,5564:5771]
    ear[np.r_[idx,mirror[idx]]]=1.
    # Mark the actual earlobe, concha and pinna separately from the hairline.
    data=np.column_stack((p,blink,focus,calm,orb,ear))
    face,tex,st=cut(p,q,uv,t,mirror)
    return data,face,tex,st,rings,mirror
