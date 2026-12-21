"""Bind the approved GLB head and its jacket to a walking maintenance worker.
Millimetres, +Y up, +Z forward. His right side is negative X. See pose.mjs.
All meshes including the pack, gloves and lamp share a single skinned draw.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'survivor'))
import tailor
from tailor import *

tailor.TMP=ROOT/'.work/avatar/raw'
tailor.TMP.mkdir(parents=True,exist_ok=True)
face_at=np.array([0,1624,42])
class WalkerSuit(Suit):
    def __init__(self):
        super().__init__()
        self.regions=[]
        self.section='body'
        self.side=-1
    def piece(self,*a,**kw):
        super().piece(*a,**kw)
        self.regions.append((self.section,self.side))
    def weights(self):
        # Skeleton pairs in each blend zone share one physical pivot.
        # Hard surfaces retain a single transform even at the elbow and knee.
        result=[]
        for (section,s),(p,*_) in zip(self.regions,self.pieces):
            x,y,z=p.T
            j=3 if s<0 else 6
            a=j+6
            w=np.zeros((len(y),4))
            def bind(first,last=None,t=0,region=0,mask=slice(None)):
                w[mask,0]=first
                w[mask,1]=first if last is None else last
                w[mask,2]=np.broadcast_to(t,len(y))[mask]*255.
                w[mask,3]=region
            if section=='body':
                bind(0,1,smooth(934,1287,y),1)
            elif section=='pack':
                bind(2,region=2)
            elif section=='leg':
                bind(0,j,smooth(937,818,y),3)
                bind(j,j+1,smooth(599,442,y),3,y<810)
                bind(j+1,j+2,smooth(316,198,y),3,y<326)
            elif section=='boot':bind(j+2,region=4)
            elif section=='sleeve':
                cap=smooth(.0,1.,(abs(x)-122)/148+(1410-y)/223)
                bind(1,a,cap,5)
                bind(a,a+1,smooth(1162,997,y),5,y<1232)
                bind(a+1,a+2,smooth(866,799,y),5,y<950)
            elif section=='hand':bind(a+2,region=6)
            elif section=='lamp':bind(15,region=7)
            else:raise ValueError(section)
            result.append(w)
        return np.vstack(result)

def jacket(g,model):
    torso(g,model,pack=False)
    angle=rot(x=-.172)
    for part in g.pieces:
        q=(part[0]-[0,1258,163])@angle+face_at
        # Lower the jacket to cover the belt through flexion at the hips.
        band=smooth(1310,964,q[:,1])
        q[:,1]-=51*band
        q[:,2]-=22*band
        # Cover the two thigh caps even at full stride. The back hem
        # extends farther than the front and is shaped around the hips.
        back=smooth(76,-96,q[:,2])
        q[:,0]*=1.+band*(.072+.12*back)
        q[:,2]-=back*band*31
        q[:,1]+=band*6.
        part[0]=q
        part[1]=part[1]@angle
    # Connected gusset under the hem. Protects the crotch at long strides.
    g.sweep([[0,1012,-6,137,85],[0,960,-5,171,112],[0,921,-6,176,118],
             [0,864,-8,164,110],[0,826,-7,126,76],[0,811,-5,78,46],[0,809,-8,6,10]],
             fatigue*.69,24,36,fold=4.,oval=.82)

def sleeve_at_rest(g,s):
    g.section='sleeve'
    a=np.array([[142,1417,3,21,42],[171,1411,1,42,61],[194,1397,1,56,77],
      [207,1377,-1,68,83],[220,1346,-3,72,80],[231,1304,-7,72,76],
      [244,1246,-11,68,73],[256,1194,-14,65,70],[265,1136,-17,65,69],
      [273,1081,-18,69,66],[276,1047,-12,66,65],[279,993,1,65,62],
      [283,937,13,59,56],[287,884,24,53,49],[289,857,30,47,44],
      [290,830,35,43,42],[290,818,37,40,38],[290,813,38,34,33]],float)
    a[:,0]*=s
    p,n=g.sweep(a,navy,80,44,fold=5.7,phase=.72+3*s,
        ref=lambda t,u:.23+.91*np.exp(-((t-.56)/.153)**2)+.57*np.exp(-((t-.8)/.12)**2))
    for i in [11,35,61]:g.seam(p[i],n[i],1.38,navy*1.58)
    for j in [7,27]:g.seam(p[9:67,j],n[9:67,j],1.41,navy*1.65)
    if s>0:
        g.band(p,n,16,29,rust,3.)
        g.band(p,n,21,22,cream,5.2)
        g.band(p,n,24,25,cream,5.2)
    else:
        q=g.box([-310,1283,-3],[91,105,24],11,navy,rot(-1.51,-.16,.045))
        g.tube(q[-2],1.22,ash)
        g.box([-317,1315,-4],[94,33,12],5,navy*1.26,rot(-1.51,-.16,.045))
        g.button([-325,1308,-4],[-1,0,0],5,3.)
        g.box([-326,1273,-9],[50,14,6],2,web*1.4,rot(-1.54,-.16,.045))
    g.band(p,n,66,75,black*1.6,3.4)
    g.band(p,n,68,73,web,5.)
    i=0 if s>0 else 22
    g.button(p[70,i],n[70,i],7.,12.)
    return np.array([290*s,822,36])

def relaxed(g,s,wrist):
    g.section='hand'
    start=len(g.pieces)
    glove(g,s,np.zeros(3))
    a=rot(s*pi/2,pi/2)
    for part in g.pieces[start:]:
        p=part[0]
        # Let the fingers hang instead of closing the palm against the patella.
        m=smooth(58,112,-p[:,1])
        p[:,2]+=m*44
        p[:,1]+=m*25
        part[0]=p@a+wrist+[s*18,0,0]
        part[1]=part[1]@a

def grip(g,at):
    # Barrel follows the forearm. In the relaxed pose the beam points down.
    g.section='hand'
    def local(knots):
        a=np.array(knots,float)
        a[:,:3]+=at
        return a
    p,n=g.sweep(local([[0,43,-1,29,26],[-4,15,-1,34,29],[-9,-5,0,38,33],
        [-16,-20,-2,32,43],[-22,-45,-2,25,47],[-24,-73,-3,24,46],
        [-21,-93,-2,20,42],[-13,-105,-1,14,34],[-9,-111,-1,6,14]]),
        leather,28,28,kind=2,fold=.82,oval=.8)
    g.band(p,n,4,9,black*1.36,1.66,2)
    g.band(p,n,12,21,leather*1.15,1.2,2)
    for j in [9,13,17]:g.seam(p[9:22,j],n[9:22,j],1.,edge,2)
    for i in range(4):
        y=-92+21*i
        r=10.6-.34*i
        def twist(d):return y+d*(1.3-i)*.23
        p,n=g.sweep(local([[-29,y+2,-22,r],[-18,y,-32,r*1.07],[-7,y,-35,r],
            [9,y,-32,r],[20,twist(4),-27,r*1.04],[32,twist(5),-16,r*.93],
            [37,twist(7),-2,r*.93],[35,twist(8),10,r*.95],
            [29,twist(10),21,r*.82],[21,twist(12),27,r*.74],[16,twist(12),29,r*.24]]),
            leather*(1.08-.05*i),24,12,axis=(0,1,0),kind=2,fold=.49,phase=i)
        g.band(p,n,8,10,black*1.55,.79,2,False)
        g.band(p,n,17,23,black*1.41,.81,2,False)
        g.sweep(local([[-28,y+3,-13,7],[-37,y,-9,9],[-43,y,9,9],[-39,y+4,24,7],[-32,y+6,29,4]]),
            leather*.62,11,10,axis=(0,1,0),kind=2)
    p,n=g.sweep(local([[-17,1,9,16],[0,-6,21,20],[12,-19,30,17],[17,-38,35,15],
        [15,-57,36,13],[10,-71,35,12],[10,-80,32,9],[9,-86,30,3]]),leather,22,14,kind=2,fold=.61)
    g.band(p,n,13,21,black*1.6,1.3,2,False)
    g.section='lamp'
    # Machined end cap, grip, lanyard, heat fins, reflector and lens.
    def barrel(knots,col,kind=3):
        return g.sweep(local([[5,y,0,r] for y,r in knots]),col,len(knots)*2,32,kind=kind)
    barrel([(42,1),(41,18),(39,22),(27,22),(22,19),(-94,19),(-113,23),
        (-126,27),(-160,28),(-174,26),(-175,20)],black*1.85)
    barrel([(33,22),(30,23),(27,23),(25,22)],steel*.69)
    barrel([(-103,20),(-106,24),(-113,24),(-114,22)],rust*1.19)
    for k in range(5):
        y=-119-5*k
        barrel([(y,24),(y-1.5,29),(y-3,29),(y-4,24)],black*2.1)
    barrel([(-144,27),(-145,29),(-149,29),(-150,27)],steel*.92)
    barrel([(-167,27),(-168,28),(-175,28),(-177,25),(-176,20)],black*2.3)
    barrel([(-175,23),(-171,19),(-161,8),(-160,1)],steel*1.8)
    barrel([(-175,21),(-175.5,19),(-176,1),(-176,0.1)],np.array([.17,.19,.16]),6)
    g.cord(at+[[12,32,19],[32,48,30],[53,12,28],[39,-17,28],[23,5,31],[11,29,18]],2.4,black,1)

def trousers(g,s):
    g.section='leg'
    a=np.array([[79,981,-3,62,74],[82,951,-4,81,96],[87,908,-3,90,103],
        [93,846,1,94,110],[101,787,5,97,111],[103,718,11,93,107],
        [102,663,16,88,93],[104,601,20,84,85],[105,550,24,79,78],
        [105,515,25,79,73],[105,479,21,78,72],[106,434,13,73,71],
        [107,389,4,76,74],[110,329,1,75,71],[112,283,1,69,68],
        [114,244,0,66,64],[114,215,0,63,62],[114,184,0,57,58],
        [114,154,0,46,47],[114,118,0,42,42]],float)
    a[:,0]*=s
    p,n=g.sweep(a,fatigue,98,40,fold=5.25,phase=s*2.3,
        ref=lambda t,u:.23+.62*smooth(.29,.48,t)+.21*sin(u*2)+.46*np.exp(-((t-.52)/.08)**2))
    for i in [22,37,60,80]:g.seam(p[i],n[i],1.65,fatigue*.67)
    for j in [0,1,20,21]:g.seam(p[12:86,j],n[12:86,j],1.39,fatigue*1.29)
    g.band(p,n,78,86,ash*.83,2.12)
    g.band(p,n,81,84,web,4.2)
    q=p[38:61,4:17]+n[38:61,4:17]*2.7
    nn=n[38:61,4:17]
    g.grid(q,fatigue*.72,normals=nn)
    for k in [0,-1]:
        g.seam(q[k],nn[k],1.19,fatigue*1.22)
        g.seam(q[:,k],nn[:,k],1.19,fatigue*1.22)
    q=p[43:56,6:15]+n[43:56,6:15]*5.5
    g.grid(q,ash*.62,normals=n[43:56,6:15])
    for i in [2,6,10]:g.seam(q[i],n[43+i,6:15],1.45,black*2.1)
    angle=rot(1.4*s,-.04,-.07*s)
    label=np.array([s*195,743,8])
    q=g.box(label,[145,144,35],16,fatigue*.85,angle)
    g.tube(q[4],1.49,ash)
    g.box(label+[s*15,45,2],[151,43,19],8,fatigue*1.18,angle)
    for k in [-1,1]:g.button(label+np.array([k*47,43,25])@angle,angle[2],5,5)
    g.section='boot'
    boot(g,s,[s*114,0,0])

def rescue_pack(g):
    g.section='pack'
    back=rot(pi)
    cotton=np.array([.094,.083,.057])
    rope=np.array([.161,.138,.087])
    ink=np.array([.018,.022,.021])
    # The main compartment narrows above the shoulders. Separate side pleats,
    # sewn-on pockets and stays keep the silhouette readable in a rear view.
    p,n=g.sweep([[0,1467,-181,31,36],[0,1460,-185,95,60],[0,1447,-187,130,71],
        [0,1421,-190,149,79],[0,1377,-192,158,92],[0,1336,-197,161,96],
        [0,1262,-198,166,103],[0,1203,-200,165,103],[0,1159,-201,163,100],
        [0,1108,-203,160,99],[0,1059,-202,159,89],[0,1036,-194,148,83],
        [0,1017,-186,111,64],[0,1015,-179,11,7]],
        cotton,60,52,phase=1.4,fold=3.65,oval=.47)
    for i in [9,14,23,40,48,51]:
        g.seam(p[i],n[i],2.15,web*.58)
    for j in [1,10,16,25,31,47]:
        g.seam(p[5:53,j],n[5:53,j],2.64,web*.73)
    g.band(p,n,45,52,ink*1.45,2.71,2)
    g.band(p,n,10,12,black,2.4,1)
    # Curved shoulder loops and handle disappear into the canvas at both ends.
    g.cord([[-59,1452,-174],[-49,1482,-165],[-31,1490,-164],
        [42,1486,-162],[54,1476,-170],[59,1443,-180]],9.5,ink,1,29,10)
    g.cord([[-33,1489,-164],[-21,1490,-164],[27,1488,-163],[36,1487,-163]],12,leather,2,12,12)
    for s in [-1,1]:
        g.cord([[s*107,1339,-178],[s*116,1410,-118],[s*128,1459,-68],[s*136,1441,-8],
            [s*145,1414,27]],19,web*.88,0,22,12)
        g.cord([[s*109,1076,-161],[s*147,1051,-109],[s*182,1039,-37],[s*164,1053,14]],16,ink,0,16,10)
        q=g.box([s*154,1182,-195],[136,205,63],29,cotton*.83,rot(s*1.56,.012,s*.053))
        g.tube(q[4],2.65,ink)
        g.box([s*184,1160,-186],[137,27,10],4,web*.86,rot(1.57*s))
        g.box([s*189,1161,-178],[33,34,9],4,ink,rot(1.57*s),1)
    # Bottled water in an elasticated side sleeve, steel lid, scalloped neck.
    g.sweep([[155,1390,-203,8],[155,1386,-203,21],[156,1355,-203,22],
        [158,1346,-203,29],[158,1330,-203,35],[159,1296,-202,36],[153,1259,-202,32]],
        ash*1.83,26,24,kind=3)
    for y,r,h,col in [(1383,26,21,ink),(1362,25,4,steel),(1307,46,19,web)]:
        g.sweep([[156,y+h+2,-203,5],[156,y+h,-203,r-1],[156,y+h-2,-203,r],[156,y,-203,r],
            [156,y-2,-203,r-2],[156,y-4,-203,17]],col,10,24,kind=1)
    g.cord([[152,1373,-226],[186,1383,-237],[195,1354,-201],[191,1314,-183],[173,1287,-165]],3,black)
    # Coiled orange rescue cord at the other side, strapped to the frame.
    for k in range(7):
        a=np.linspace(0,2*pi,38)
        r=18+k*2.62
        q=np.stack([-161-5*cos(a*2)-k*2.9+4*sin(a+.3*k),1328+(63+k*2)*cos(a),
            -186+r*sin(a)+7*cos(a*2+k*.18)],-1)
        g.tube(q,4.28,rust*(.72+k*.061),0,8)
    g.box([-181,1320,-186],[99,26,32],9,ink,rot(-1.53,.03,.13))
    g.box([-199,1320,-189],[37,29,7],3,steel*.6,rot(-1.53,.03,.13),3)
    # Bellows pocket on the lower back with zipped edge and compression tape.
    q=g.box([0,1141,-308],[268,182,74],36,cotton*.94,back)
    for i in (2,3,4,5):g.tube(q[i],2.47,web*(.38 if i==3 else 1.18))
    for k in range(3):
        y=1090+37*k
        g.box([0,y,-347],[232,24,4],1.5,web*.75,back)
        for x in range(-105,114,35):
            g.box([x,y,-349],[5,25,3],1,cotton*.92,back)
    for s in [-1,1]:
        g.box([s*90,1162,-350],[28,194,6],2,web*.68,back)
        g.box([s*90,1223,-354],[41,56,10],4,ink,back,1)
        for y in [1203,1241]:
            g.box([s*90,y,-362],[35,6,7],3,ash*.7,back,1)
        g.box([s*90,1221,-360],[17,20,6],2,ash*.71,back,1)
        g.box([s*90,1133,-355],[29,68,5],2,web*1.45,rot(pi,.012,-s*.033))
        for k in (-1,1):
            g.tube([[s*90+k*11,1099,-358],[s*90+k*11,1163,-358]],.92,rope*.83)
    # Tapered flap, raised piping and the ID patch. Its lettering uses the
    # same Korean typeface as the station. UVs use bind position in the shader.
    q=g.box([0,1324,-296],[296,166,66],31,cotton*1.11,back)
    g.tube(q[4],2.7,ink*2)
    g.tube(q[5],1.23,rope)
    for s in [-1,1]:
        g.box([s*90,1291,-332],[27,101,5],2,web*.74,back)
        g.box([s*90,1255,-345],[27,20,23],6,ink*1.5,back)
        for k in (-1,1):g.tube([[s*90+k*11,1258,-335],[s*90+k*11,1340,-335]],.84,rope)
    g.box([0,1370,-332],[241,19,7],3,rust*.94,back)
    for y in [1367,1373]:g.box([0,y,-336],[234,3,3],1,cream,back)
    g.box([0,1307,-334],[137,69,7],3,ink,back)
    # Flat badge surface with stitched border and no seam down the middle.
    a=np.linspace(-65,65,10)
    q=np.stack([np.stack([a,np.full(len(a),y),-340+1.3*(a/65)**2],-1) for y in [1277,1292,1307,1322,1337]])
    g.grid(q,cream,5,centre=[0,1307,-200])
    for k in [0,-1]:
        g.tube(q[k],1.4,rope)
        g.tube(q[:,k],1.4,rope)
    # A stamped clip, webbing loop, double zipper pulls and a knot at one side.
    g.box([-134,1285,-316],[22,76,16],6,ink,back)
    g.cord([[-137,1288,-321],[-154,1273,-333],[-153,1229,-343],[-145,1222,-344],
        [-129,1226,-343],[-121,1244,-339],[-120,1283,-325],[-137,1288,-321]],3.6,steel*1.21,3,34,10)
    g.cord([[-120,1275,-327],[-120,1261,-332],[-121,1247,-338]],5.,rust*1.13,3)
    for k in range(2):
        x=38+24*k
        g.box([x,1232,-326],[11,12,19],4,steel,back,3)
        g.cord([[x,1237,-331],[x+1,1236,-350],[x+14,1188+k*16,-358],[x+4,1188+k*16,-359],[x-2,1232,-345]],
            2.25,ink*2.3,0,18,6)
        g.box([x+9,1196+k*16,-360],[12,15,6],2,rust*.72,back,1)

def main():
    model=source()
    g=WalkerSuit()
    jacket(g,model)
    rescue_pack(g)
    for s in [-1,1]:
        g.side=s
        trousers(g,s)
        wrist=sleeve_at_rest(g,s)
        if s<0:grip(g,wrist)
        else:relaxed(g,s,wrist)
    for part in g.pieces:
        assert np.all(np.abs(part[0][:,[0,2]])<405), 'part outside bind envelope'
    g.bake(model['Face'],face_at,{'weights':g.weights()})

if __name__=='__main__':main()
