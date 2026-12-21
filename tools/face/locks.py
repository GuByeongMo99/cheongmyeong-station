"""Swept centre part. A mixture of clumps, layered ribbon strips, flyaway strands and short temples."""
from groom import *
def guide(nodes,k):
    a=np.asarray(nodes,dtype=float)
    t=np.linspace(0,1,k)
    u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(a,axis=0),axis=1)**.78)]
    return CubicSpline(u/u[-1],a,axis=0,bc_type='natural')(t)
def unitvec(p):
    return unit((p-np.array([0.,531.,567.]))/[350.,463.,505.])
class Hair:
    def __init__(self):
        self.strips=[]
        self.singles=[]
    def put(self,nodes,width,mult=1.,fly=0,variance=6,norm=None,count=1):
        for j in range(count):
            nodes=np.asarray(nodes,dtype=float)
            off=randn(0.,variance,(1,3))
            k=15 if width>14 else 17
            p=guide(nodes+off+randn(0,variance*.7,nodes.shape),k)
            t=np.linspace(0,1,k)[:,None]
            # Clear the concha, gently tuck the tips above and behind the ear.
            ax=np.abs(p[:,0]); yy=p[:,1]; zz=p[:,2]
            clip=s(265.,321.,ax)*s(497.,623.,yy)*s(783.,690.,yy)*s(471.,573.,zz)*s(806.,688.,zz)
            p[:,0]-=np.sign(p[:,0])*clip*84.
            p[:,2]+=clip*46.
            n=unitvec(p) if norm is None else unit(np.repeat([norm],k,axis=0)+unitvec(p)*.67)
            wave=np.sin(t*uniform(5.,13.)+uniform(0.,np.pi))*np.sin(t*np.pi)
            p+=wave*randn(0,6.8,(1,3))
            d=unit(np.gradient(p,axis=0))
            side=unit(np.cross(n,d))
            roll=uniform(-.48,.48)+uniform(-1.1,1.1)*t
            n=unit(n*np.cos(roll)+side*np.sin(roll))
            f=uniform(.67,1.4)*mult
            w=width*uniform(.67,1.2)*(.48+.52*(np.sin((.1+.84*t)*np.pi)**.68))*(1.-s(.48,1.07,t)*.76)
            if width>=3:
                self.strips.append((p,n,w[:,0],f))
            for l in range(fly):
                kk=13
                v=guide(p,kk)
                u=np.linspace(0,1,kk)[:,None]
                basis=unitvec(v)
                direction=unit(np.gradient(v,axis=0))
                across=unit(np.cross(basis,direction))
                size=width*.47+2
                amp=uniform(.09,.67)*size
                vv=v+basis*uniform(-1.,5.)+across*uniform(-size,size)
                vv+=np.sin(u*np.pi)*((amp*np.sin(u*uniform(4.,9.)+l))*across+uniform(.9,1.6)*amp*basis)
                vv+=u**1.65*randn(0,np.clip(width*.30,3.5,16.),(1,3))
                self.singles.append((vv,basis,uniform(.80,1.49)*(1.-.78*u[:,0]**2),uniform(.59,1.53)*mult))
    def scatter(self,parts):
        # Compute radial normals and strand colour gradients; retain separate high-frequency geometry.
        for source,name in [(self.strips,'lock'),(self.singles,'strand')]:
            for length in sorted({len(x[0]) for x in source}):
                bag=[x for x in source if len(x[0])==length]
                p,n,w,f=[np.asarray(z) for z in zip(*bag)]
                m=len(f)
                t=np.linspace(0,1,length)[None,:,None]
                base=np.array([.022,.0155,.013])
                if name=='strand':base*=.75
                c=base*f[:,None,None]*(.67+.4*np.sin(t*2.36)+.19*t)
                c*=uniform(.92,1.06,(m,1,3))
                if name=='lock':
                    parts.ribbons(name,p,n,w,c,across=2,bulge=.067,st=rng.integers(0,4,m))
                else:parts.ribbons(name,p,n,w,c)

# Manual guide locks on the exposed forehead and at the offset parting.
# Each path may produce somewhat different, tapered smaller clumps.
LEFT=[
[(49,201,238),(20,130,170),(-74,103,151),(-171,161,156),(-228,235,214),(-284,286,276)],
[(61,175,264),(16,99,202),(-105,88,171),(-187,174,160),(-233,260,159),(-262,334,212)],
[(56,151,295),(-6,73,227),(-109,78,198),(-236,167,244),(-315,261,289),(-353,371,327)],
[(50,150,320),(-18,96,205),(-91,101,157),(-168,188,146),(-184,275,133),(-248,356,173)],
[(53,175,230),(25,154,178),(-45,153,141),(-123,214,134),(-173,271,136),(-239,294,200)],
[(67,175,232),(32,163,207),(-14,161,144),(-76,211,123),(-82,305,121),(-39,385,108)],
[(43,158,269),(-2,103,183),(-78,139,134),(-117,212,126),(-128,319,133),(-191,389,155)],
[(-6,117,288),(-93,84,215),(-225,152,279),(-260,252,246),(-306,362,234),(-292,455,243)],
[(-69,126,324),(-193,103,287),(-286,186,285),(-355,240,312),(-363,335,402),(-405,418,464)],
[(-118,130,315),(-215,138,269),(-281,208,216),(-312,293,236),(-306,415,247),(-267,531,208)],
[(-158,169,285),(-242,185,245),(-287,260,219),(-276,361,201),(-309,467,244),(-300,566,311)],
[(-180,205,347),(-281,198,300),(-352,286,310),(-369,394,365),(-358,526,392),(-328,612,412)]
]
RIGHT=[
[(34,186,227),(84,103,178),(150,138,154),(190,246,132),(235,317,168),(295,340,234)],
[(49,179,265),(119,98,211),(196,133,178),(253,207,190),(267,315,216),(295,417,253)],
[(19,186,242),(51,133,170),(98,158,141),(143,246,124),(152,312,144),(199,370,160)],
[(32,172,231),(92,137,165),(152,153,166),(210,239,150),(209,343,151),(245,435,154)],
[(30,158,282),(63,102,233),(163,95,207),(246,161,227),(308,250,235),(361,320,322)],
[(31,150,345),(106,67,267),(229,130,235),(291,219,285),(362,297,309),(384,383,386)],
[(27,152,341),(96,73,268),(202,90,239),(270,180,226),(297,310,216),(271,456,202)],
[(124,156,332),(220,116,264),(301,196,278),(348,265,305),(384,296,383),(383,428,476)],
[(124,120,340),(224,115,312),(299,204,277),(300,337,255),(323,437,255),(301,558,302)],
[(225,191,339),(282,226,260),(305,319,219),(287,411,217),(297,485,244),(281,567,240)],
[(213,192,366),(310,224,312),(364,302,305),(377,426,368),(353,534,417),(325,611,434)]
]
FRINGE=[
[(-99,137,173),(-129,230,108),(-134,306,121),(-109,371,114),(-73,424,117),(-26,450,126)],
[(-69,151,159),(-96,220,128),(-101,295,116),(-90,367,105),(-55,412,115)],
[(-173,177,194),(-173,280,133),(-189,363,130),(-235,404,141),(-282,414,175)],
[(-277,262,241),(-263,339,183),(-254,430,161),(-234,521,188),(-252,603,207)],
[(-256,340,277),(-273,393,202),(-265,503,210),(-301,598,274)],
[(7,152,176),(-5,224,116),(12,301,104),(14,375,107),(-2,447,115),(-25,496,122)],
[(68,154,183),(78,223,132),(67,315,103),(35,374,109),(-9,406,109)],
[(52,188,171),(55,259,121),(43,348,111),(42,426,110),(65,486,121)],
[(129,175,166),(178,237,128),(193,317,137),(176,369,126),(186,430,137),(222,476,150)],
[(191,199,172),(231,282,152),(237,374,133),(215,451,145),(232,514,165),(258,550,183)],
[(198,239,184),(254,316,143),(255,425,140),(267,516,183),(244,584,207)],
[(246,281,213),(265,380,165),(279,470,190),(294,558,233),(283,631,284)]
]
def haircut(parts,surface):
    hair=Hair()
    # Cranial flow field. Sweep the hair laterally, following the head to the occipital bone.
    for side in [-1,1]:
        for j in range(205):
            end=uniform(.57,np.pi+.64)
            maxtheta=np.interp(end,[.4,.72,1.,1.25,1.5,1.78,1.93,2.13,2.47,np.pi],[.99,1.21,1.38,1.63,1.73,1.68,1.77,1.99,2.18,2.32])
            finish=uniform(.54,maxtheta)
            start=max(-.12,finish-uniform(.58,1.11))
            t=np.linspace(0,1,7)
            theta=start+(finish-start)*t
            phi=end-uniform(.24,.71)*(1.-t)
            g=randn(0.,.035)
            phi+=np.sin(t*np.pi*2.7+end*2.)*g
            raised=uniform(.0,36.)
            spread=(np.sin(t*np.pi)**.8)*uniform(26.,49.)+t*uniform(-7.,10.)+raised
            spread[0]-=75.
            spread+=randn(0.,4.7,7)
            r=np.sin(theta)
            x=side*((353.+spread)*np.sin(phi)*r)+35*(1.-r)**2
            y=526.-(451.+spread)*np.cos(theta)
            z=564.-(441.+spread)*np.cos(phi)*r
            # Keep surface back hair in front of the nape as it tapers to the tips.
            if end>2.28:z+=np.maximum(0.,theta-1.68)*35
            mult=uniform(.60,1.16)
            z[0]+=(557.-z[0])*.22
            x[0]*=.77;y[0]+=(517-y[0])*.25
            hair.put(np.column_stack((x,y,z)),uniform(32.,70.),mult,fly=1 if j%4 else 2,variance=4.7)
        # Temples and sideburns to the top of the ear.
        for j in range(45):
            u=uniform(0,1)
            z=337.+u*246.
            W=np.interp(u,[0,.6,1],[319,368,368])
            length=uniform(547.,648.)-103*u
            nodes=[(222,205,z-152),(W-20,231,z-124),(W+uniform(6.,36.),342,z-64),(W+uniform(10.,29.),433,z-45),(W+uniform(4.,24.),483,z),(W-7,length+12,z+26.)]
            hair.put(np.array(nodes)*[side,1,1],uniform(28.,64.),.83,fly=1,variance=6.)
        for j in range(23):
            z=uniform(371.,463.)
            xx=uniform(310,340)
            tip=uniform(641.,786.)
            nodes=[(311,406,z-40),(xx+22,455,z-10),(xx+19,535,z+13),(xx+3,627,z+7),(xx-16,tip,z-21)]
            hair.put(np.array(nodes)*[side,1,1],uniform(13.,37.),.72,fly=2,variance=4.)
        for j in range(54):
            a=uniform(.02,1.39)
            yend=uniform(900.,1033.)-a*53.
            nodes=[]
            for i,(w,y,d) in enumerate([(307,458,384),(375,543,469),(365,659,458),(344,771,411),(311,861,340),(267,yend,279)]):
                aa=a+.076*np.sin(i*1.4+a)+.08-i*.026
                nodes.append((side*w*np.sin(aa),y,585+d*np.cos(aa)))
            hair.put(nodes,uniform(37.,76.),.81,fly=1,variance=7.)
    for idx,group in enumerate([LEFT,RIGHT]):
        for j,nodes in enumerate(group):
            lead=j in ([5,6,9,10] if idx==0 else [2,3,6,9])
            hair.put(nodes,uniform(30.,51.) if lead else uniform(44.,81.),mult=.95,fly=2,variance=11,count=4 if lead else 7)
            hair.put(nodes,uniform(8.,26.),mult=.85,fly=2,variance=17,count=4)
    for j,nodes in enumerate(FRINGE):
        hair.put(nodes,uniform(3.4,8.3),.95,fly=4,variance=4.5,count=1 if j in [0,5,7] else 2)
    # Nested low-lying layers define the side part under the looser surface locks.
    for side in [-1.,1.]:
        for j in range(40):
            z=uniform(422.,787.)
            r=350.-.00068*(z-550)**2
            tip=uniform(552.,617.)
            arr=np.array([(155,124,z-233),(r-71,163,z-178),(r+9,266,z-105),(r+37,384,z-52),(r+20,460,z),(r-5,tip,z+88)])
            hair.put(arr*[side,1,1],uniform(42.,74.),.72,fly=0,variance=8.,count=1)
        for j in range(32):
            x=uniform(0.,238.)
            depth=948.-.0017*x*x
            arr=np.array([(x*.6,362,depth-64),(x*.94,490,depth+48),(x,663,depth+18),(x*1.03,794,depth-28),(x,917,depth-64),(x*.93,uniform(958,1072),depth-82)])
            hair.put(arr*[side,1,1],uniform(36,61),.77,fly=1,variance=6.)
    for j,nodes in enumerate(FRINGE):
        if j not in (1,2,4,6,7,9,10): continue
        hair.put(nodes,1.7,.95,fly=3,variance=13.,count=1)
    hair.scatter(parts)
