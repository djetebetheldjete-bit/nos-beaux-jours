# Compose et enregistre les musiques originales du site (droits libres : elles sont écrites ici).
# Besoin : fluidsynth, fluid-soundfont-gm, ffmpeg, pip install mido. Lancer : python3 outils/musiques.py
import mido, random, subprocess, os, tempfile
SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'; OUT=os.path.join(os.path.dirname(__file__),'../public/musiques')
T=480; S=T//4  # une double croche
class Morceau:
    def __init__(s,nom,bpm,mes,instr,vol,swing=0):
        s.nom,s.bpm,s.mes,s.instr,s.vol,s.swing=nom,bpm,mes,instr,vol,swing; s.n=[]; s.r=random.Random(nom)
    def note(s,c,pas,dur,h,v):
        t=pas*S+(s.swing if int(pas)%2 else 0); s.n.append((c,t,dur*S*.96,h,v))
    def rend(s):
        L=s.mes*16*S; ev=[]
        for tour in (0,1):
            for c,t,d,h,v in s.n:
                a=max(0,int(t+tour*L+s.r.randint(-5,5))); vv=max(1,min(127,v+s.r.randint(-6,6)))
                ev+= [(a,1,mido.Message('note_on',channel=c,note=h,velocity=vv)),(a+int(d),0,mido.Message('note_off',channel=c,note=h))]
        # fin répétée pour que la boucle se referme sans trou
        for c,t,d,h,v in s.n:
            if t<16*S: ev+=[(int(t+2*L),1,mido.Message('note_on',channel=c,note=h,velocity=v)),(int(t+2*L+d),0,mido.Message('note_off',channel=c,note=h))]
        f=mido.MidiFile(ticks_per_beat=T); tr=mido.MidiTrack(); f.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))
        for c,p in s.instr.items():
            tr.append(mido.Message('program_change',channel=c,program=p)); 
        for c,(v,pan,rev) in s.vol.items():
            for cc,x in ((7,v),(10,pan),(91,rev),(93,20)): tr.append(mido.Message('control_change',channel=c,control=cc,value=x))
        ev.sort(key=lambda e:(e[0],e[1])); t0=0
        for t,_,m in ev: tr.append(m.copy(time=t-t0)); t0=t
        d=tempfile.mkdtemp(); mid,wav=d+'/a.mid',d+'/a.wav'; f.save(mid)
        subprocess.run(['fluidsynth','-ni','-q','-g','0.55','-r','44100','-o','synth.reverb.room-size=0.7','-o','synth.reverb.level=0.7','-F',wav,SF,mid],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        sec=s.mes*4*60/s.bpm
        subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',f'{sec:.5f}','-t',f'{sec+.4:.5f}','-i',wav,'-af','highpass=f=32,bass=g=3:f=90,treble=g=1.5:f=7000,acompressor=threshold=-18dB:ratio=2.5:attack=12:release=160:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=44100','-c:a','libmp3lame','-b:a','112k',f'{OUT}/{s.nom}.mp3'],check=True)
        print(s.nom,s.bpm,'bpm',round(sec,4),'s',os.path.getsize(f'{OUT}/{s.nom}.mp3')//1024,'Ko')
D=9; KICK,RIM,SN,CLAP,HH,OH,SHK,CNG,CNGB=36,37,38,39,42,46,70,63,64
def accord(m,c,b,pas,dur,notes,v):
    for i,h in enumerate(notes): m.note(c,b*16+pas+i*.06,dur,h,v-i*2)

# 1. Afro love : guitare en contretemps, basse ronde, log de percussions
m=Morceau('afro',103,16,{0:4,1:27,2:33,3:108,4:89,5:73},{0:(82,58,60),1:(70,92,45),2:(108,64,5),3:(66,38,80),4:(46,64,90),5:(64,70,90),9:(98,64,18)},swing=14)
ac=[([62,66,69,73],38),([64,68,71,74],40),([61,64,68,71],37),([57,61,64,68],42)]
for b in range(16):
    n,ba=ac[b%4]; plein=b>=4
    accord(m,0,b,0,5,n,62); accord(m,0,b,6,3,n,52); accord(m,0,b,11,4,n,56)
    accord(m,4,b,0,16,[x+12 for x in n[1:3]],50)
    for p,k in ((2,0),(3,2),(5,1),(8,3),(10,2),(13,1),(14,3)):
        if b>=2: m.note(1,b*16+p,1.4,n[k]+(12 if p in(8,14) else 0),64)
    for p,d,o in ((0,2.5,0),(3,2.5,0),(6,1.5,12),(8,2,0),(11,2,7),(14,1.6,0)): m.note(2,b*16+p,d,ba+o-(12 if o==7 and ba+o>45 else 0),92)
    for p in (0,4,8,12): m.note(D,b*16+p,1,KICK,96 if plein else 74)
    for p in (3,6,11,14): m.note(D,b*16+p,1,RIM,80)
    if plein:
        for p in (4,12): m.note(D,b*16+p,1,CLAP,46)
    for p in range(16): m.note(D,b*16+p,1,SHK,58 if p%4==2 else 34)
    if plein:
        for p,h in ((2,CNG),(5,CNGB),(7,CNG),(10,CNGB),(13,CNG),(15,CNGB)): m.note(D,b*16+p,1,h,50)
mel=[(0,3,81),(3,3,78),(6,2,76),(8,5,78),(16,3,80),(19,3,76),(22,6,71),(32,3,76),(35,3,80),(38,2,83),(40,5,80),(48,3,81),(51,2,80),(53,2,76),(56,7,73)]
for b0,c,o in ((4,3,0),(8,3,0),(8,5,0),(12,3,0),(12,5,0)):
    for p,d,h in mel: m.note(c,b0*16+p,d,h+o,66 if c==3 else 54)
m.rend()

# 2. Amapiano doux : log drum, shaker, accords de piano
m=Morceau('amapiano',112,16,{0:0,1:4,2:38,3:11,4:48,5:89},{0:(70,60,55),1:(64,72,60),2:(118,64,10),3:(56,44,85),4:(44,80,90),5:(50,64,80),9:(92,64,16)},swing=22)
ac=[([60,63,67,70,74],36),([58,62,65,68,72],34),([56,60,63,67,70],32),([55,58,62,65,70],31)]
for b in range(16):
    n,ba=ac[b%4]
    accord(m,0,b,0,3,n,58); accord(m,0,b,6,2,n[1:],50); accord(m,0,b,10,5,n[1:],54); accord(m,5,b,0,16,n[1:4],48)
    if b>=2: accord(m,1,b,3,2,n[2:],42); accord(m,1,b,14,2,n[2:],42)
    if b>=4:
        for p,d,o,v in ((0,2,0,98),(3,1.2,12,84),(6,2,0,104),(7.5,1,3,70),(10,1.5,0,102),(12,1,12,86),(13,2.6,7 if b%2 else 0,98)): m.note(2,b*16+p,d,ba+o,v)
    else: m.note(2,b*16,8,ba,70)
    for p in (0,4,8,12): m.note(D,b*16+p,1,KICK,78)
    for p in range(16): m.note(D,b*16+p,1,82,64 if p%4 in(2,3) else 40)
    if b>=4:
        for p in (3,7,10,14): m.note(D,b*16+p,1,RIM,72)
        for p in (4,12): m.note(D,b*16+p,1,SN,36)
        for p in (2,6,10,14): m.note(D,b*16+p,.6,OH,34)
for b0 in (4,8,12):
    for p,d,h in ((2,2,79),(4,2,82),(6,4,86),(12,3,84),(18,2,82),(20,3,80),(26,5,77),(34,2,79),(36,2,80),(38,4,84),(44,3,82),(50,2,79),(52,3,77),(56,6,74)):
        m.note(3,b0*16+p,d,h,60)
        if b0==12: m.note(4,b0*16+p,d+1,h-12,52)
m.rend()

# 3. Zouk love : temps chaloupé 3-3-2, guitare claire
m=Morceau('zouk',88,16,{0:5,1:25,2:33,3:80,4:89,5:71},{0:(80,54,60),1:(66,94,50),2:(108,64,5),3:(34,50,90),4:(58,64,90),5:(64,60,85),9:(96,64,22)})
ac=[([65,69,72,76],41),([64,67,71,74],40),([62,65,69,72],38),([60,64,67,70],36)]
for b in range(16):
    n,ba=ac[b%4]
    accord(m,0,b,0,6,n,62); accord(m,0,b,6,4,n,52); accord(m,0,b,12,4,n,54); accord(m,4,b,0,16,n[:3],52)
    for k,p in enumerate((0,2,3,6,8,10,11,14)):
        if b>=2: m.note(1,b*16+p,2,n[(k*2+b)%4]+(12 if k%3==2 else 0),58)
    for p,d,o in ((0,3,0),(3,3,7),(6,2,12),(8,3,0),(11,3,7),(14,2,0)): m.note(2,b*16+p,d,ba+o-(12 if ba+o>50 else 0),90)
    for p in (0,8): m.note(D,b*16+p,1,KICK,92)
    for p in (3,6,11,14): m.note(D,b*16+p,1,RIM,88)
    if b>=4:
        for p in (6,14): m.note(D,b*16+p,1,SN,44)
    for p in range(0,16): m.note(D,b*16+p,1,HH,48 if p%2==0 else 26)
mel=[(0,5,84),(6,2,81),(8,6,79),(16,4,83),(20,2,79),(22,6,76),(32,4,81),(36,3,77),(40,6,74),(48,3,76),(51,3,79),(54,2,82),(56,7,79)]
for b0,c in ((4,5),(8,5),(8,3),(12,5),(12,3)):
    for p,d,h in mel: m.note(c,b0*16+p,d,h-(0 if c==3 else 12),62)
m.rend()

# 4. Slow R&B : accords de neuvième, basse profonde, charley moderne
m=Morceau('rnb',70,12,{0:4,1:26,2:39,3:88,4:53},{0:(88,56,60),1:(60,90,60),2:(112,64,4),3:(48,64,90),4:(50,64,95),9:(94,64,20)})
ac=[([65,68,72,75,79],41),([63,67,70,74,77],39),([61,65,68,72,75],37),([60,64,67,70,75],36)]
for b in range(12):
    n,ba=ac[b%4]
    accord(m,0,b,0,9,n,60); accord(m,0,b,10,5,n[1:],48); accord(m,3,b,0,16,n[1:4],46)
    for p,k in ((2,1),(4,3),(7,2),(11,4),(14,3)): m.note(1,b*16+p,2.5,n[k],52)
    for p,d,o in ((0,5,0),(7,2,0),(10,4,0),(15,1,12)): m.note(2,b*16+p,d,ba+o,92)
    if b>=2:
        for p in (0,7,10): m.note(D,b*16+p,1,KICK,96)
        for p in (4,12): m.note(D,b*16+p,1,CLAP,84); m.note(D,b*16+p,1,SN,48)
        for p in range(0,16): m.note(D,b*16+p,1,HH,56 if p%2==0 else 30)
        if b%2:
            for k in range(6): m.note(D,b*16+14+k/3,.3,HH,34+k*5)
for b0 in (4,8):
    for p,d,h in ((0,4,80),(4,2,79),(6,6,75),(16,4,79),(20,3,77),(24,6,74),(32,4,77),(36,2,75),(38,6,72),(48,3,75),(51,3,76),(54,8,79)): m.note(4,b0*16+p,d,h,62)
m.rend()

# 5. Piano : seul, pour les voix et les mots
m=Morceau('piano',76,12,{0:0,1:48,2:42},{0:(100,60,75),1:(40,64,95),2:(60,64,80)})
ac=[([60,64,67,71],36),([59,62,67,74],43),([57,60,64,67],45),([57,60,65,69],41)]
for b in range(12):
    n,ba=ac[b%4]; m.note(0,b*16,15,ba,60); m.note(0,b*16+8,7,ba+12,46)
    for k,p in enumerate(range(0,16,2)): m.note(0,b*16+p,3,n[(0,2,1,3,2,1,3,2)[k]],50+(6 if k%4==0 else 0))
    if b>=4:
        for h in n[:3]: m.note(1,b*16,16,h,50)
for b0 in (0,4,8):
    for p,d,h in ((0,6,79),(6,2,76),(8,7,83),(16,6,81),(22,2,79),(24,7,74),(32,4,76),(36,4,79),(40,7,84),(48,4,81),(52,4,79),(56,8,77 if b0<8 else 76)):
        m.note(0,b0*16+p,d,h,70)
        if b0==8: m.note(2,b0*16+p,d,h-24,46)
m.rend()
