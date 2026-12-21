"""Original score and sound design for the 100 second Cheongmyeong film.
No sample library. Both the score and the room response are deterministic.
Run from the project directory after capture.mjs --audio.
"""
from pathlib import Path
import json, math, subprocess, sys
import numpy as np
from scipy import signal, ndimage
import soundfile as sf

WORK = Path('.work/film')
events = json.loads((WORK/'events.json').read_text('utf-8'))
SR = events['report']['rate']
N = events['seconds'] * SR
assert (SR,N) == (48000,4800000)
BEAT = 25/30
rng = np.random.default_rng(20261220)
rnd = rng.uniform
pi2 = 2*np.pi
room = np.fromfile(WORK/'station.pcm',dtype='<i2').reshape(-1,2).astype('f')/32768
assert len(room) == N
clock = np.arange(N,dtype='f')/SR
def grid(length): return np.arange(round(SR*length),dtype='f')/SR
def sig(t): return np.sin(t*pi2)
def rise(t):
    x = np.clip(t,0,1)
    return x*x*(3-2*x)
def blank(): return np.zeros((N,2),dtype='f')
def curve(keys,scale=1):
    keys=np.array(keys,float)
    return np.interp(clock,keys[:,0]*scale,keys[:,1]).astype('f')[:,None]
def db(x): return 20*np.log10(max(1.e-12,x))
def rms(x): return np.sqrt(np.mean(x*x))
def clean(x,lo,hi,order=2):
    kind = 'bandpass' if lo and hi else ('highpass' if lo else 'lowpass')
    sos=signal.butter(order,[lo,hi] if lo and hi else lo or hi,btype=kind,fs=SR,output='sos')
    return signal.sosfilt(sos,x,axis=0).astype('f')
def dust(t,lo,hi):
    x = clean(rng.standard_normal(len(t),dtype='f'),lo,hi)
    return x/max(1.e-6,rms(x))
def panput(channel,at,x,pan=0,level=1):
    start = round(at*SR)
    if start < 0:
        x=x[-start:]
        start=0
    if start>=N:return
    stop=min(start+len(x),N)
    lr = ((1.-pan)**.5,(1.+pan)**.5)
    for k in range(2):
        channel[start:stop,k]+=x[:stop-start]*(level*lr[k])
def note(n):
    if not isinstance(n,str):return n
    return 12*(int(n[-1])+1)+'C D EF G A B'.index(n[0])+n.count('#')-n.count('b')
def hz(n): return 440*2**((note(n)-69)/12)

keys,strings,air,foley = (blank() for i in range(4))

# A felted piano. Each struck string has a different decay, unison and
# inharmonicity. The impulse is brightest during the first 20 milliseconds.
def key(beat,n,v=.6,hold=2.9,pan=None,celeste=0):
    m=note(n)
    f=hz(n)
    sustain=hold*BEAT
    t=grid(sustain+1.52)
    release=np.exp(-np.maximum(t-sustain,0)*(3.9+f/540))
    y=np.zeros_like(t)
    pan=np.clip((m-62)*.016+rnd(-.12,.12),-.45,.45) if pan is None else pan
    base=1.89*(220/f)**.36
    hardness=.49+.56*v
    B=.000065+((m-48)/36)**2*.000171
    if celeste:
        spec=[(1,.77,1.38),(2.0008,.27,.65),(3.014,.093,.39),(4.126,.085,.41),
              (5.39,.032,.29),(6.69,.023,.22),(9.027,.012,.155)]
    else:
        spec=[(i+1,amt,1/(1+.242*i+.033*i*i)) for i,amt in
              enumerate([.77,.47,.318,.171,.136,.069,.051,.044,.015,.012,.016,.006])]
    cents0=rnd(-.85,.85)
    for k,(ratio,a,life) in enumerate(spec):
        freq=f*ratio*math.sqrt(1+B*ratio*ratio)/(1.+.5*B)*2**(cents0/1200)
        if freq>13500:continue
        d=base*life*rnd(.92,1.05)
        time=t[:round(d*6*SR)]
        phase=rnd(-.045,.045)
        y0=time*freq+.0044*ratio*(1-np.exp(-time*23))+phase
        beatfreq=.19+freq*.00068*rnd(.76,1.22)
        if k<4:
            wave=.64*sig(y0)+.36*sig(y0-time*beatfreq+.036)
        else:
            wave=sig(y0)
        tone=a*rnd(.93,1.05)*(hardness**(.71*k))*(.71+.29*np.exp(-time*10))
        y[:len(time)] += wave*tone*np.exp(-time/d)
    y*=rise(t/(.0038 if celeste else .0065))*release
    tail=t[:round(SR*.19)]
    wood=dust(tail,220,1730)*.055+dust(tail,2300,5500)*.012
    y[:len(tail)]+=rise(tail/.002)*np.exp(-tail*36)*(wood+.097*sig(tail*min(f*.51,163)))
    level=.111*(260/f)**.15*v*(1-.145*rise((f-435)/180))
    panput(keys,beat*BEAT,y,pan,level)
    # Shallow soundboard vibration under the note and acoustic key return.
    panput(keys,beat*BEAT+.014,y,-.7*pan,.116*level)
    z=grid(.113)
    off=rise(z/.004)*np.exp(-z*46)*(dust(z,329,1530)+.67*sig(z*159))
    panput(keys,(beat+hold)*BEAT,off,pan,level*.026)

# A slow ensemble with two bowed strings per part. Persisting common notes
# overlap changes of harmony. Vibrato has a finite attack and varied phase.
def bow(beat,end,n,level=.025,pan=0,attack=1.35,tail=1.88,shine=.55):
    at=beat*BEAT
    dur=(end-beat)*BEAT
    t=grid(dur+tail)
    f=hz(n)
    valley=.86+.11*sig(rnd(.11,.237)*t+rnd())+.032*sig(.73*t+rnd())
    contour=rise(t/attack)*rise((dur+tail-t)/tail)*valley
    for side in (-1,1):
        drift=(rnd(.17,.23)*t+rnd())
        vibrato=(rnd(4.13,5.6)*t+rnd())+.091*sig(.67*t+rnd())
        freq=f*2**((side*rnd(2.7,6.8)+rnd(-1.4,.8))/1200)
        phase=t*freq+rnd()+f*(.000095*sig(vibrato)*rise(t/.82)+.00072*sig(drift))
        y=np.zeros_like(t)
        for k,amp in enumerate([1,.58,.344,.128,.099,.067,.051,.028,.013],1):
            if f*k>6800:break
            amplitude=amp*(.49+.82*shine)**(k-1)
            y+=amplitude*sig(phase*k+rnd())
        if f>154:
            y+=dust(t,1060,4830)*.024*shine
        panput(strings,at+rnd(-.018,.018),y*contour,pan+side*rnd(.12,.31),level*.56)
def bass(beat,end,n,v=.038,soft=1):
    t=grid((end-beat)*BEAT+1.63)
    f=hz(n)
    phase=t*f+.013*sig(t*.398)+.067*(1-np.exp(-3*t))
    envelope=rise(t/(soft*.79))*rise((t[-1]-t)/1.63)
    y=sig(phase)+.273*sig(phase*2+.137)+.117*sig(phase*3+.34)+.038*sig(phase*4+.187)
    panput(strings,beat*BEAT,y*envelope,0,v)
def chord(a,b,notes,levels=1.,attack=1.28,tail=1.86,shine=.59):
    for i,n in enumerate(notes.split()):
        bow(a+rnd(-.146,.146),b+rnd(-.09,.09),n,
            level=levels*[.024,.018,.0145,.0118,.0098,.006][i],
            pan=[-.22,.23,-.41,.43,-.13,.05][i],
            attack=attack*rnd(.84,1.25),tail=tail*rnd(.85,1.14),shine=shine)
def slow_breath(beat,n,length,amp,pan,reverse=False):
    t=grid(length)
    f=hz(n)
    p=rnd()+f*t+sig(t*3.41)*.016
    airy=.64*sig(p)+.184*sig(p*2.002)+.113*sig(p*3.011)+.033*sig(p*4.012)
    jet=dust(t,1020,4610)*.041+dust(t,320,670)*.039
    y=(airy+jet)*rise(t/.092)*np.exp(-6*t/length)
    if reverse:y=y[::-1]
    panput(air,beat*BEAT-length*reverse,y,pan,amp)
def wake(at,f,v,length=2.4):
    t=grid(length)
    env=(1-np.exp(-16*t))*np.exp(-5.9*t/length)
    phase=t*f+.37*(1-np.exp(-t*10))
    sound=sig(phase)+.264*sig(phase*2.005)+.121*sig(phase*3.013)
    panput(air,at,sound*env,0,v)
def breeze(at,length,volume=.009,tint=420,pan=0):
    t=grid(length)
    envelope=rise(t/(length*.63))*rise((length-t)/(length*.37))
    sound=dust(t,tint*.38,tint*1.54)
    sound+=.27*dust(t,tint*1.87,tint*4.23)
    panput(air,at-length*.623,sound*envelope,pan,volume)

# The first drops are left unscored. A metallic E and A open into the motif
# at the skylight. The first platform view is on beat 9, the final on 111.
def compose():
    slow_breath(5,'A4',3.02,.026,-.36,True)
    bow(2.4,8.6,'D3',.013,-.2,2.2,2.53,.28)
    bow(3.6,8.5,'A3',.011,.37,2.54,1.76,.27)
    bass(4.5,8.83,'D2',.021,1.84)
    key(5,'E5',.48,3.35,.27,1)
    key(6.46,'A4',.39,3.1,-.19,1)
    key(7.12,'B4',.36,2.93,.11,1)
    slow_breath(9,'D5',2.1,.026,.47,True)
    breeze(7.49,3.4,.0062,800,-.35)
    wake(7.51,55,.097,4.25)
    # Open ninths under the daylight. Lower voices move independently.
    for a,b,n,level in [
        (8.58,12.4,'D2',.049),(12.76,16.2,'B1',.042),(16.95,20.4,'G1',.039),
        (20.86,24.21,'A1',.036),(24.9,28.3,'B1',.039),(28.87,33.25,'G1',.038),
        (33.8,37.2,'D2',.031),(37.08,39.88,'A1',.031),(39.97,43.2,'D2',.038),
        (47.64,51.44,'B1',.041),(51.82,54.88,'G1',.043),(55,60.2,'D2',.035),
        (60.72,64.25,'A1',.038),(64.8,68.28,'B1',.041),(68.74,72.55,'G1',.043),
        (72.9,76.23,'E2',.035),(76.69,80.51,'D2',.051),(80.83,84.11,'A1',.043),
        (84.86,88,'B1',.04),(88.61,91.22,'E2',.026),
        (99.73,103.1,'A1',.039),(103.7,105.56,'B1',.038),
        (105.91,110.21,'G1',.049),(110.74,116,'D2',.042)]:
        bass(a,b,n,level)
    for a,b,notes,v in [
        (7.45,12.1,'A2 D3 F#3 A3 E4',.94),
        (12.43,16.1,'F#2 A2 D3 F#3 B3',.91),
        (16.43,20.25,'G2 D3 B3 E4',.92),
        (20.65,24.23,'A2 E3 B3 D4',.79),
        (24.6,28.26,'F#2 D3 A3 C#4',.75),
        (28.4,33.3,'D3 G3 B3 D4 A4',.84),
        (33.6,36.42,'A2 D3 E4',.68),
        (36.71,39.36,'E3 A3 B3',.81),
        (39.28,42.28,'D3 F#3 A3 D4 E4',.99),
        (46.66,51.33,'F#2 D3 B3 F#4',.83),
        (51.68,54.85,'G2 D3 G3 A3 B3',.9),
        (54.9,60,'A2 D3 A3 E4 F#4',.87),
        (60.25,64.22,'A2 E3 A3 D4 E4',.71),
        (64.28,68.34,'F#2 B2 D3 F#3 E4',.86),
        (68.35,72.43,'D3 G3 B3 D4',1.01),
        (72.52,76.33,'B2 E3 G3 B3 F#4',.96),
        (76.31,80.33,'D3 F#3 A3 D4 E4',1.23),
        (80.59,84.3,'E3 A3 B3 E4',.95),
        (84.3,88.58,'F#2 B2 D3 F#3',.84),
        (88.52,91.21,'B2 E3 F#3',.55),
        (98.03,102.73,'A2 E3 A3 B3 E4',.85),
        (102.93,105.6,'F#2 D3 A3 F#4',.98),
        (105.13,110.37,'D3 G3 B3 E4 A4',1.17),
        (109.83,116.71,'A2 D3 F#3 B3 E4',1.01)]:
        chord(a,b,notes,v)
    for a,b,n,v,p in [
        (9,15.61,'D4',.009,-.22),(16.2,20.35,'A4',.008,.34),
        (29.4,33.72,'E4',.008,.41),(51.17,56.06,'D5',.006,.22),
        (56.02,59.61,'A4',.008,-.3),(74.3,77,'B4',.008,.35),
        (76.5,81.33,'A4',.009,-.28),(99.14,104.1,'E4',.009,.33),
        (105.43,110.71,'D5',.009,.34),(110.69,115.62,'A4',.007,-.28)
    ]: bow(a,b,n,v,p,1.47,2.39,.36)
    # Main theme. Slight offsets are played, not quantized in the mix.
    melody = [
        (9,'D3',.71,3.52),(9.057,'A3',.59,4.05),(9.118,'D5',.84,3.49),
        (10.5,'A4',.6,2.49),(11.18,'E5',.691,2.7),(12.01,'F#4',.51,2.44),
        (13.025,'B2',.7,3.34),(13.09,'D4',.67,2.8),(14.57,'A3',.49,2.56),
        (15.93,'C#4',.38,1.37),(16.98,'G3',.64,2.83),(17.07,'B3',.51,2.95),
        (17.14,'D4',.48,3.54),(18.47,'F#4',.43,1.92),(19.33,'E4',.41,3.16),
        (21,'A2',.6,3.27),(21.02,'E3',.41,3.19),(22.11,'D4',.61,2.72),
        (23.65,'B3',.49,2.68),(25.02,'F#3',.63,3.03),(25.57,'A3',.41,2.38),
        (26.18,'C#4',.52,2.31),(27.72,'E4',.55,2.64),(29.02,'G2',.62,3.6),
        (29.08,'D3',.51,2.35),(29.22,'B4',.74,3.68),(30.79,'F#4',.46,1.92),
        (31.17,'A4',.42,1.8),(32.13,'D4',.51,2.77),
        (34.01,'D3',.52,2.76),(34.08,'A3',.47,2.89),
        (36.95,'E3',.55,2.89),(37.08,'B3',.48,2.98),(38.5,'E4',.44,2.32),
        (40.03,'D3',.59,2.14),(40.11,'A3',.54,2.85),(40.2,'F#4',.58,3.61),
        (41.54,'E4',.38,2.38),(42.04,'A4',.35,2.35),
        (47.98,'B2',.68,2.98),(48.07,'F#3',.54,3.05),(48.137,'D4',.56,2.6),
        (49.5,'A3',.41,2.29),(50.12,'E4',.47,1.84),(51.05,'F#4',.63,3.11),
        (52,'G2',.57,2.89),(52.06,'D3',.49,3.4),(52.66,'B3',.41,2.61),
        (53.5,'A3',.39,2.46),(55.26,'D3',.61,3.18),(55.33,'F#4',.63,2.49),
        (56.82,'A4',.49,3.45),(58.08,'E4',.43,2.9),(59.1,'D4',.38,2.98),
        (61.07,'A3',.47,3.13),(63.07,'E4',.4,2.6),(65.15,'B3',.44,2.75),
        (66.12,'D4',.51,2.77),(68.44,'A3',.4,1.91),
        (69.07,'G2',.57,2.99),(69.23,'G3',.49,2.92),(70.6,'D4',.4,2.93),
        (71.18,'B3',.45,2.38),(72.06,'A3',.34,2.26),
        (73.08,'E3',.59,3.14),(73.62,'B3',.41,2.89),(74.11,'G4',.48,2.33),
        (75.73,'F#4',.45,2.14),(76.29,'E4',.34,1.68),
        (77.06,'D3',.75,3.34),(77.12,'A3',.61,3),(77.17,'D5',.77,3.17),
        (78.77,'A4',.51,2.22),(79.26,'E5',.59,2.46),(80.07,'F#4',.52,2.34),
        (81.01,'A2',.64,3.19),(81.12,'B3',.49,2.83),(82.24,'E4',.43,2.31),
        (83.18,'A3',.48,3.13),(85.04,'B2',.64,3.1),(85.101,'F#3',.52,3.03),
        (86.64,'D4',.41,2.64),(88.84,'E3',.54,2.65),(89.07,'B3',.41,2.12),
        (100.07,'A3',.45,3.01),(101.68,'E4',.41,2.94),(102.25,'B4',.42,2.78),
        (104.06,'B2',.67,2),(104.22,'F#4',.57,2.23),(105.36,'E4',.4,1.74),
        (106.01,'G2',.73,3.25),(106.12,'D3',.61,3.09),(106.17,'B4',.69,3.1),
        (107.57,'A4',.56,2.55),(108.03,'F#4',.62,2.58),(109.11,'E4',.5,2.16),
        (111,'D3',.76,4.15),(111.079,'A3',.51,3.92),(111.19,'D5',.74,3.42),
        (112.57,'A4',.5,2.97),(113.12,'E5',.5,2.79),(114.06,'F#4',.38,2.7),
        (115.03,'D4',.51,3.11),(115.12,'A3',.39,2.99)]
    for item in melody:key(*item)
    for b,n,v,p in [
        (9.059,'D6',.17,.15),(13.1,'D5',.23,-.2),(17.05,'G4',.3,.33),
        (29.18,'D5',.29,-.22),(34,'A4',.37,.14),(37.14,'B4',.34,-.19),
        (40.12,'E5',.39,.19),(55.25,'D5',.39,.41),
        (61.03,'E5',.45,-.36),(62.51,'A4',.35,.22),(63.16,'B4',.31,-.15),
        (65.14,'F#5',.3,.22),(67.09,'C#5',.28,.27),(77.2,'A5',.18,.19),
        (83.25,'E5',.26,-.34),(87.17,'C#5',.21,.4),
        (100.02,'E5',.26,-.35),(103.08,'A4',.3,.21),(106.06,'D5',.42,-.21),
        (111.22,'D6',.15,.28),(115.13,'D5',.24,-.19)]:
        key(b,n,v,3.34,p,1)
    # A soft intake of air leads every change of finish and point of view.
    for bt,n,secs,vol,p in [(16.99,'D5',1.23,.009,.23),(29,'B4',1.7,.017,.28),
        (34,'A4',2.41,.019,-.31),(37.03,'B4',1.9,.018,.31),(40.06,'E5',1.92,.019,-.15),
        (48,'D4',2.3,.017,.32),(55.2,'F#4',2.87,.023,-.45),(61,'A4',2.52,.014,.33),
        (68.94,'D4',1.83,.021,-.42),(77,'D5',3.22,.026,.5),(83,'E4',1.83,.011,.21),
        (100,'E4',3.16,.016,.41),(106,'B4',2.88,.025,-.32),(111,'D5',2.93,.023,.42)]:
        slow_breath(bt,n,secs,vol,p,True)
    for b,n,v in [(17,'G1',.067),(29,'G1',.06),(34,'D2',.052),(40,'D2',.057),
                  (48,'B1',.069),(55.2,'D2',.064),(69,'G1',.071),(77,'D2',.083),
                  (83,'A1',.067),(88,'E2',.044),(100,'A1',.06),(106,'G1',.085),(111,'D2',.067)]:
        wake(b*BEAT,hz(n),v,3.07)
    for b in [34,36.78,39.84,55.2,77,100,106]:
        breeze(b*BEAT,1.66,.0038,1089,rnd(-.51,.53))

def impulse(duration,predelay,bass_tail=1):
    # A stereo tiled room: discrete nearby reflections, then a diffuse
    # broadband tail which loses its high frequencies first.
    t=grid(duration)
    out=[]
    for i in range(2):
        lead=predelay+rnd(-.003,.003)
        d=np.maximum(t-lead,0)/duration
        body=(dust(t,182,2070)*np.exp(-6.1*d)+
              dust(t,1700,7140)*np.exp(-10.74*d)*.75+
              dust(t,69,571)*np.exp(-5.62*d)*.51*bass_tail)
        body*=rise((t-lead)/.073)*rise((duration-t)/.175)
        body/=np.sqrt(np.sum(body*body))
        for position,amount in [(.004,.38),(.013,-.31),(.029,.297),(.041,.26),
                                 (.083,.18),(.117,-.17),(.138,.122),(.223,-.07)]:
            body[round((lead+position+rnd(-.003,.003))*SR)]+=amount
        out.append(body)
    return np.array(out,dtype='f').T
def space(source,ir,spread=.21):
    conv=blank()
    for i in range(2):
        side=source[:,i]*(1-spread)+source[:,1-i]*spread
        conv[:,i]=signal.oaconvolve(side,ir[:,i],mode='full')[:N]
    return conv
def latch(at):
    # Thumb travel, then contact and spring, all timed to the first lit frame.
    for dt,color,weight,life in [(-.093,760,.03,.038),(-.039,1330,.052,.012),
        (-.007,2580,.117,.009),(.003,1190,.153,.014),(.018,738,.068,.012),
        (.056,1890,.045,.009),(.069,1650,.029,.007)]:
        t=grid(.16)
        motion=rise(t/.00082)*np.exp(-t/life)
        blow=dust(t,color*.46,color*2.52)*.71
        blow+=.31*sig(t*color*.557)+.38*sig(t*color*.137)
        panput(foley,at+dt,motion*blow,.18,weight)
    t=grid(.525)
    panput(foley,at-.25,dust(t,287,1465)*rise(t/.23)*rise((.48-t)/.31),.22,.0053)
def mix():
    start=next(t['start'] for t in events['tracks'] if t['id']=='torch')
    latch((start+14)/30)
    # Leave air for drops, wet footsteps and the unscored switch-on.
    # Abrupt cuts are never applied to the station's continuous sound.
    room_eq=clean(room,43,9840)*.74+clean(room,185,1930)*.31
    tone=clean(room_eq,None,2600)
    room_eq=room_eq*.81+tone*.19
    # De-emphasize only the strongest narrow plinks. The snap, the bass
    # component of the heel and the steady ventilation retain their levels.
    bandpass=signal.butter(3,[600,2500],fs=SR,btype='bandpass',output='sos')
    clear=signal.sosfiltfilt(bandpass,room_eq,axis=0).astype('f')
    power=np.sqrt(np.mean(clear.reshape(-1,480,2)**2,axis=(1,2)))
    level=ndimage.maximum_filter1d(power,7,origin=1)
    reduce=np.minimum(.517,1-(.022/np.maximum(.022,level))**.63)
    rx=ndimage.uniform_filter1d(np.repeat(reduce,480),1277)
    room_eq-=clear*rx[:,None]
    bed_gain=curve([(0,1.12),(2.7,1.21),(5.3,.89),(7.5,.76),(16,.86),(17.78,1.21),
        (23.92,1.09),(24.26,.79),(27.5,.84),(35.3,.84),(35.95,1.19),(39.93,1.13),
        (40.66,.877),(49.44,.91),(56.7,.93),(57.68,1.11),(64.15,.98),(70,.92),
        (73,1),(76.86,1.13),(78.6,1.14),(82.78,1.19),(86,.91),(89,.77),(94,.78),
        (96.1,.73),(98.63,.6),(99.86,0)])
    room_eq*=bed_gain
    amb=room_eq+foley
    short=impulse(2.09,.014,.56)
    amb+=space(.36*foley+.103*room_eq,short)
    # Close and distant sound fields are summed before the final gain pass.
    kp=clean(keys,46,11200)
    orch=clean(strings,32,7030)
    shimmer=clean(air,31,9360)
    long=impulse(4.33,.024,.6)
    echo=space(kp*.43+orch*.31+shimmer*.36,long)
    v=kp+orch+shimmer+echo
    v*=curve([(0,1),(9,1),(20.4,.995),(22,.83),(27.4,.89),(29,.978),
        (40.29,1.02),(43,.76),(47,.82),(48,.94),(68,.98),(70,.89),(75.15,.89),
        (77.2,1.03),(82.2,.948),(87.5,.889),(91.74,.70),(93.36,.37),
        (97.5,.52),(100.1,.948),(106,1.03),(112,1),(115.45,.95),(119.9,0)],BEAT)
    # Constant-power release through the end card.
    edge=(rise(clock/.56)*rise((100-clock)/1.71))[:,None]
    master=clean((v+amb)*edge,28,None)
    print('Buses RMS / peak dBFS',flush=True)
    for label,track in [('Felt',kp),('Bows',orch),('Halo',echo),('Music',v),('Station',amb),('Sum',master)]:
        print('%10s %6.1f %6.1f'%(label,db(rms(track)),db(np.max(np.abs(track)))),flush=True)
    sf.write(WORK/'premix.wav',master,SR,subtype='FLOAT')
    sf.write(WORK/'score.wav',v*edge,SR,subtype='FLOAT')
    sf.write(WORK/'foley.wav',amb*edge,SR,subtype='FLOAT')
    return master

def loudness(filename):
    meter=subprocess.run(['ffmpeg','-v','info','-nostats','-i',str(filename),'-af',
        'loudnorm=I=-16:TP=-1.7:LRA=11:print_format=json','-f','null','-'],
        capture_output=True,check=True).stderr.decode('utf8',errors='replace')
    return json.loads(meter[meter.rindex('{'):meter.rindex('}')+1])

def finish(master):
    stats=loudness(WORK/'premix.wav')
    gain=-16.45-float(stats['input_i'])
    print('Initial',stats['input_i'],'LUFS,',stats['input_tp'],'dBTP, gain',round(gain,3),flush=True)
    x=master*(10**(gain/20))
    # Stereo-linked lookahead catches transients without distorting the rim
    # of the resonators or flattening the gaps between footfalls.
    window=round(.009*SR)
    future=ndimage.maximum_filter1d(np.max(abs(x),axis=1),size=window*3,origin=-window//2)
    g=np.minimum(1.,.779/(future+1.e-9))
    smooth=ndimage.uniform_filter1d(g,window)
    print('Limiter activity %.2f percent, maximum reduction %.2f dB'%
        (100*np.mean(smooth<.999),-db(np.min(smooth))),flush=True)
    x*=smooth[:,None]
    assert np.max(abs(x))<.82
    sf.write(WORK/'mix.wav',x,SR,subtype='PCM_24')
    stats=loudness(WORK/'mix.wav')
    print('Master',stats['input_i'],'LUFS,',stats['input_tp'],'dBTP,',stats['input_lra'],'LU LRA',flush=True)
    print('         Shot    music  station   mix peak',flush=True)
    v=sf.read(WORK/'score.wav',dtype='float32')[0]
    a=sf.read(WORK/'foley.wav',dtype='float32')[0]
    for shot in events['tracks']:
        s,e=shot['start']*1600,(shot['start']+shot['count'])*1600
        print('%13s %7.1f %7.1f %7.1f  %5.1f'%(shot['id'],db(rms(v[s:e]))+gain,
            db(rms(a[s:e]))+gain,db(rms(x[s:e])),db(np.max(abs(x[s:e])))))
    (WORK/'audio-check.json').write_text(json.dumps(dict(gain=gain,measurement=stats,
        tracks=[t['signature'] for t in events['tracks']]),indent=2)+'\n','utf-8')

if __name__=='__main__':
    if '--master' in sys.argv:
        premix=sf.read(WORK/'premix.wav',dtype='float32')[0]
    else:
        compose()
        premix=mix()
    finish(premix)
