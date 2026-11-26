#!/usr/bin/env python3
"""Cria imagens de teste sintéticas para o benchmark de CHD (em ./data).

dvd_mixed.iso  ~61 MiB  mistura realista (executáveis, texto, áudio PCM, texturas, zeros, "vídeo")
dvd_video.iso  ~48 MiB  72% incompressível (imita jogos cheios de vídeo)
s16.iso / v12.iso  recortes de 16 MiB / 12 MiB dos dois acima (mais rápidos de medir)
cd_raw.bin/.cue  CD de dados com setores brutos de 2352 bytes (com sincronismo)
cd_mixed.iso/.cue  CD de dados MODE1/2048
cd_audio.bin/.cue  CD de áudio (PCM sintético)
"""
import os
os.makedirs('data', exist_ok=True)
os.chdir('data')
import glob, random
import numpy as np
random.seed(7); rng = np.random.default_rng(7)
SEC = 2048
def collect(paths, limit):
    out = bytearray()
    for p in paths:
        try:
            if os.path.isfile(p) and not os.path.islink(p):
                with open(p,'rb') as f: out += f.read(2_000_000)
        except Exception: pass
        if len(out) >= limit: break
    return bytes(out[:limit])
bins = sorted(glob.glob('/usr/lib/x86_64-linux-gnu/*.so*') + glob.glob('/usr/bin/*') + glob.glob('/usr/lib/gcc/**/*', recursive=True))
texts = sorted(glob.glob('/usr/lib/python3*/**/*.py', recursive=True) + glob.glob('/usr/share/**/*.txt', recursive=True) + glob.glob('/usr/include/**/*.h', recursive=True))
random.shuffle(bins); random.shuffle(texts)
def audio(n):  # ~n bytes de "audio" 16-bit estéreo: senóides + ruído
    t = np.arange(n//4)
    l = (6000*np.sin(t*0.031) + 3000*np.sin(t*0.0071) + rng.normal(0, 250, t.size)).astype('<i2')
    r = (5000*np.sin(t*0.029) + 2500*np.sin(t*0.0113) + rng.normal(0, 250, t.size)).astype('<i2')
    return np.stack([l, r], 1).tobytes()
def texture(n):   # gradientes + ruído leve (como texturas)
    w = 1024; rows = n // (w*4) + 1
    base = (np.linspace(0, 255, w)[None, :, None] + np.linspace(0, 80, rows)[:, None, None]) % 256
    img = np.repeat(base, 4, axis=2) + rng.integers(0, 6, (rows, w, 4))
    return img.astype('u1').tobytes()[:n]
def build(total, mix, name):
    pools = {
      'exe': collect(bins, int(total*mix['exe'])), 'txt': collect(texts, int(total*mix['txt'])),
      'vid': os.urandom(int(total*mix['vid'])), 'zero': bytes(int(total*mix['zero'])),
      'aud': audio(int(total*mix['aud'])), 'tex': texture(int(total*mix['tex'])) }
    ext = []
    for k, b in pools.items():
        pos = 0
        while pos < len(b):
            n = random.choice([256, 512, 1024, 2048, 4096]) * 1024
            ext.append(b[pos:pos+n]); pos += n
    random.shuffle(ext)
    with open(name, 'wb') as f:
        for e in ext:
            f.write(e); pad = (-len(e)) % SEC
            if pad: f.write(bytes(pad))
    print(name, os.path.getsize(name)//SEC*SEC == os.path.getsize(name), os.path.getsize(name)/1048576, 'MiB')
build(64*1024*1024, dict(exe=.35, txt=.12, vid=.15, zero=.08, aud=.15, tex=.10), 'dvd_mixed.iso')
build(48*1024*1024, dict(exe=.08, txt=.02, vid=.72, zero=.03, aud=.10, tex=.05), 'dvd_video.iso')
# CD: faixa de dados MODE1/2048 (primeiros 32 MiB do mixed) + cue
with open('dvd_mixed.iso','rb') as f, open('cd_mixed.iso','wb') as g: g.write(f.read(32*1024*1024))
open('cd_mixed.cue','w').write('FILE "cd_mixed.iso" BINARY\n  TRACK 01 MODE1/2048\n    INDEX 01 00:00:00\n')
# CD só áudio (2352 B/setor) ~ 16 MiB
a = audio(16*1024*1024//2352*2352); open('cd_audio.bin','wb').write(a)
open('cd_audio.cue','w').write('FILE "cd_audio.bin" BINARY\n  TRACK 01 AUDIO\n    INDEX 01 00:00:00\n')

# recortes e CD com setores brutos
def head(src, dst, n):
    with open(src, 'rb') as f, open(dst, 'wb') as g: g.write(f.read(n))
head('dvd_mixed.iso', 's16.iso', 16*1024*1024)
head('dvd_video.iso', 'v12.iso', 12*1024*1024)
sync = bytes([0x00]+[0xff]*10+[0x00])
def bcd(n): return ((n//10)<<4)|(n%10)
src = open('cd_mixed.iso','rb').read(16*1024*1024)
out = bytearray()
for i in range(len(src)//2048):
    f = i + 150
    out += sync + bytes([bcd(f//4500), bcd((f//75)%60), bcd(f%75), 1]) + src[i*2048:(i+1)*2048] + bytes(288)
open('cd_raw.bin','wb').write(out)
open('cd_raw.cue','w').write('FILE "cd_raw.bin" BINARY\n  TRACK 01 MODE1/2352\n    INDEX 01 00:00:00\n')
