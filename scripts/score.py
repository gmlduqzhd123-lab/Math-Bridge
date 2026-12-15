"""Render the original score '통통, 숲속 징검다리' with NumPy, SciPy and imageio-ffmpeg.
This is a studio tool. The web build uses the finished MP3, with no Python dependency.
"""
from pathlib import Path
import subprocess

import imageio_ffmpeg
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

RATE = 44100
EIGHTH = 60 / (72 * 3)  # 6/8, 72 dotted quarters per minute
BARS = 48
LENGTH = BARS * 6 * EIGHTH
N = round(RATE * LENGTH)
rng = np.random.default_rng(42907)
mix = np.zeros((N, 2), dtype=np.float32)
send = np.zeros_like(mix)
pi = np.pi


def filt(x, cutoff, kind='lowpass'):
    return sosfilt(butter(2, cutoff, btype=kind, output='sos', fs=RATE), x)


def midi(note):
    return 12 * (int(note[-1]) + 1) + 'C D EF G A B'.index(note[0]) + note.count('#') - note.count('b')


def add(buf, t, signal):
    start = round(t * RATE) % N
    k = min(len(signal), N-start)
    buf[start:start+k] += signal[:k]
    if k < len(signal):
        buf[:len(signal)-k] += signal[k:]


def play(ins, bar, tick, pitch, length, vol, pan=0):
    if pitch == '-' or not vol:
        return
    start = (bar * 6 + tick) * EIGHTH + rng.uniform(-.008, .008)
    f = 440 * 2**((midi(pitch) - 69 + rng.normal(0, .018)) / 12)
    wet = .27
    dur = length * EIGHTH
    tail = {'pad': .68, 'air': .13, 'wood': .5, 'bell': 1.32,
            'bass': .14, 'harp': .52, 'seed': .04, 'tap': .05}[ins]
    t = np.arange(round((dur + tail)*RATE)) / RATE
    p = 2 * pi * f * t
    x = np.zeros_like(t)
    if ins in ('wood', 'bell', 'harp', 'bass'):
        # Each partial rings independently. The wooden bars have short, inharmonic attacks.
        ratios, gains, decay, click, attack = {
            'wood': ([1, 2, 3.98, 9.4], [1, .11, .32, .09], [.29,.12,.055,.018], .1, .0035),
            'bell': ([1, 2.002, 2.99, 5.18, 7.04], [1,.36,.27,.24,.1], [.62,.42,.24,.09,.068], .03, .005),
            'harp': ([1,2.0004,3.001,4.003,5.005,6.01], [1,.44,.26,.09,.13,.043],
                     [.42,.21,.12,.13,.064,.068], .046, .004),
            'bass': ([1,2,3,4,5], [.79,.56,.29,.10,.10], [.43,.32,.16,.09,.05], .02,.012),
        }[ins]
        for r, g, d in zip(ratios, gains, decay):
            x += g*np.sin(p*r + rng.random()*pi) * np.exp(-t/d)
        x += click*filt(rng.normal(size=len(t)), 2600) * np.exp(-t/.01)
        x *= 1-np.exp(-t/attack)
        wet = {'bass':.035, 'bell':.40, 'harp':.21, 'wood':.28}[ins]
    elif ins == 'air':
        # Breath, very small upward scoop and delayed vibrato
        phase = p + .019*f/440*np.sin(2*pi*5.1*t)*np.minimum(1, t*3) + .85*np.exp(-t/.033)
        breath = filt(rng.normal(size=len(t)), [900, 3900], 'bandpass')
        x = (np.sin(phase)+.14*np.sin(2*phase)+.087*np.sin(3*phase)+.035*breath)
        x *= (1-np.exp(-t/.036)) * np.exp(-t*.53) * (.97+.03*np.sin(2*pi*4.8*t))
        wet = .39
    elif ins == 'pad':
        for drift in [-.0032, 0, .0025]:
            x += np.sin(p*(1+drift)+rng.uniform(-1,1))*.42
        x += .14*np.sin(2*p)
        x *= (1-np.exp(-t/.22)) * np.exp(-t*.55)
        wet = .42
    elif ins == 'seed':
        x = filt(rng.normal(size=len(t)), [3900,9200], 'bandpass')
        x *= (1-np.exp(-t/.009))*np.exp(-t/.046)
        wet = .12
    elif ins == 'tap':
        x = np.sin(p+.87*(1-np.exp(-t/.004)))*np.exp(-t/.035)
        x += .6*filt(rng.normal(size=len(t)),1700)*np.exp(-t/.023)
        x *= 1-np.exp(-t/.0025)
        wet = .18
    x *= np.cos(pi*.5*np.clip((t-dur)/tail,0,1))**2
    x *= vol*rng.uniform(.92,1.06)
    pan = np.clip(pan+rng.normal(0,.025),-.85,.85)
    for ch, level in enumerate([np.sqrt(1-pan), np.sqrt(1+pan)]):
        y = (x*level).astype('f')
        add(mix[:,ch], start, y)
        add(send[:,ch], start, y*wet)


# Bass note, inner voicing and top colour. The last chord turns back to the opening C6/9.
chords = {
    'C':'C3 G3 E4 G4 D5', 'E':'E2 B3 D4 G4 B4', 'F':'F2 C4 E4 A4 C5',
    'G':'G2 D4 F4 A4 B4', 'A':'A2 E3 C4 E4 G4', 'D':'D3 A3 C4 F4 A4',
    'B':'B2 G3 D4 G4 B4', 'C/E':'E2 C4 E4 G4 C5', 'F/G':'G2 C4 F4 A4 C5',
    'F6':'F2 A3 D4 F4 A4','A7':'A2 G3 C#4 E4 A4', 'E7':'E2 B3 D4 G#4 B4',
}
# One string per measure. Numbers after a slash specify duration in eighths.
score = [
    ('C','E5/2 G5 - D5 E5'), ('E','B4/3 - G4 B4'),
    ('F','C5/2 A4 - G4 A4'), ('G','D5/3 - G4 D5'),
    ('C','E5/2 G5 D5 E5/2'), ('B','B4/2 G4 - D5 B4'),
    ('A','C5/2 E5 G5/2 E5'), ('C/E','G4/4 - G4'),
    ('F','A4 C5/2 E5/2 C5'), ('C/E','G4/2 E4 G4/2 C5'),
    ('D','D5/2 C5 A4/2 C5'), ('G','B4/3 - G4 D5'),
    ('C','E5/2 G5 D5 E5/2'), ('E','B4 G4/2 - B4 D5'),
    ('A','E5/2 C5 A4/2 G4'), ('C/E','G4/3 - E4 G4'),
    ('F','A4/2 C5 E5 G5/2'), ('C/E','D5/2 E5 C5/2 G4'),
    ('D','A4/2 F4 D4 F4 A4'), ('G','G4/4 - B4'),
    ('A','C5/3 E5/2 G5'), ('E','B4/3 - D5 E5'),
    ('F','A5/2 G5 E5/2 C5'), ('C','G4/4 - G4'),
    ('D','F5/2 E5 D5/2 A4'), ('A','C5/2 A4 E4/2 G4'),
    ('F6','A4/2 C5 D5/2 F5'), ('G','E5 D5/2 - B4 D5'),
    ('C','E5/3 - - -'), ('E7','- B4/2 G#4/2 B4'),
    ('A','C5/2 A4 E5/3'), ('A7','G5/3 - E5 C#5'),
    ('D','D5/2 F5 E5 D5/2'), ('C/E','C5/2 G4 - G4 A4'),
    ('F','C5/3 A4/2 G4'), ('G','D5/3 - G4 D5'),
    ('C','E5/2 G5 D5 E5/2'), ('B','B4/2 G4 - D5 B4'),
    ('A','C5/2 E5 G5/2 E5'), ('C/E','G4/3 - E4 G4'),
    ('F','A4/2 C5 E5/2 C5'), ('C/E','G4/2 E4 G4/2 C5'),
    ('D','D5/2 C5 A4/2 F4'), ('G','G4/3 - B4 D5'),
    ('A','E5/2 C5 - A4 G4'), ('F','C5/3 - G4 A4'),
    ('F/G','D5/2 C5 A4/2 G4'), ('G','B4/3 - G4 D5')
]
assert len(score) == BARS
for i,(symbol, tune) in enumerate(score):
    root, *v = chords[symbol].split()
    light = i < 4 or 28 <= i <= 31 or i >= 44
    flute = 20 <= i < 28 or i in (30,31,32,33,34)
    b = .78 if light else 1.
    play('bass', i, 0, root, 2.35, .36*b)
    if not light:
        second = v[0][0]+'3' if i%4 == 2 else root
        play('bass', i, 3.025, second, 1.6, .23*b)
    arp = [0,2,1,3,2,1] if i%2 else [0,1,2,1,3,2]
    for k,idx in enumerate(arp):
        if (light and k in (2,3)) or (i%3 == 0 and k==5) or (k==4 and i%2==0):
            continue
        play('harp',i,k+.025,v[idx],1.7,[.17,.19,.11,.14,.14,.09][k],-.34)
    if 12<=i<36 or i%8 in (6,7):
        for j,n in enumerate(v[:3]):
            play('pad',i,0,n,4.94,.061,[-.36,.32,.13][j])
    if not light:
        for k in (1,2,4,5):
            play('seed',i,k-.025,'C4',.42,.048 if k in (2,5) else .023,.44)
        play('tap',i,3.018,'D4',.32,.088,.2)
        if i%4==3:
            play('tap',i,5.52,'A3',.24,.052,-.22)
    tick = 0
    for item in tune.split():
        key, _, steps = item.partition('/')
        n = int(steps or 1)
        gain = (1 if tick%3==0 else .82) * (.84 if light else 1)
        if flute:
            play('air',i,tick+.04,key,n-.29,.35*gain,.065)
            if tick==0:
                play('wood',i,tick,key,n,.19,-.17)
        else:
            play('wood',i,tick,key,n*.88,.52*gain,.075)
            if i in (0,4,8,12,16,28,36,40,44) and tick==0:
                play('bell',i,tick,key[0]+'6',1.8,.083,.31)
        tick+=n
    assert tick==6
    if i in (1,3,7,11,15,19,23,27,28,35,39,43,45):
        for tick, idx in [(3,1),(4,2),(5,3)]:
            play('bell',i,tick,v[idx],1,.12 if light else .095,.41)
    if i in (6,9,13,17,18,36,38,41,42):
        for k,idx in [(0,2),(3,1)]:
            play('air',i,k+.06,v[idx],2.42,.115,-.21)

# Diffuse stereo reflections. Fold tails instead of fading at the loop point.
for ch in range(2):
    x = send[:,ch]*.75 + send[:,1-ch]*.25
    t = np.arange(round(RATE*1.9))/RATE
    ir = filt(rng.normal(size=len(t)), [170,4800], 'bandpass')*np.exp(-t*4.3)
    ir[t<.027] = 0
    ir *= .83/np.linalg.norm(ir)
    for lag, amp in [(.037+.01*ch,.31),(.068-.017*ch,.26),(.126+.019*ch,.18),(.416+.004*ch,.28)]:
        ir[round(lag*RATE)] += amp
    rev = fftconvolve(x,ir.astype('f'))
    mix[:,ch] += rev[:N]
    mix[:len(rev)-N,ch] += rev[N:]
    y = np.r_[mix[-RATE:,ch],mix[:,ch]]
    mix[:,ch] = filt(filt(y,43,'highpass'),13000)[RATE:]
mix = np.tanh(mix*.98)
mix *= .79/np.max(abs(mix))
print('seconds',N/RATE,'RMS dB',20*np.log10(np.mean(mix**2)**.5),'peak',np.max(abs(mix)))
dst = Path(__file__).resolve().parents[1]/'src'/'otter-walk.mp3'
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-v','error','-f','f32le','-ar',str(RATE),'-ac','2',
                '-i','-','-c:a','libmp3lame','-b:a','128k','-metadata','title=통통, 숲속 징검다리',
                '-metadata','album=수다리','-write_xing','1',str(dst)], input=mix.astype('<f4').tobytes(),check=True)
