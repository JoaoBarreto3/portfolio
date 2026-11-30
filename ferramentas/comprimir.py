# Comprime as malhas de esculpir.mjs para o formato lido por mao.js:  python3 ferramentas/comprimir.py
import array, gzip, pathlib, struct
pasta = pathlib.Path(__file__).resolve().parent.parent / 'modelos'
hl = lambda a: (lambda b: b[0::2] + b[1::2])(a.tobytes())
def delta(v, m, t):
    o, ant = array.array(t), 0
    for x in v: o.append((x - ant) & m); ant = x
    return o
for f in pasta.glob('mao-*.bin'):
    d = f.read_bytes(); N, I = struct.unpack('<II', d[:8]); P = array.array('H', d[20:20 + N * 8]); r = d[20 + N * 8:20 + N * 16]
    out = d[:20] + b''.join(hl(delta(P[a::4], 65535, 'H')) for a in range(3))
    for ini, c in ((0, 3), (N * 3, 3), (N * 6, 2)):
        for a in range(c): out += delta(r[ini:ini + N * c][a::c], 255, 'B').tobytes()
    out += hl(delta(array.array('H', d[20 + N * 16:20 + N * 16 + I * 2]), 65535, 'H'))
    f.with_suffix('.bin.gz').write_bytes(gzip.compress(out, 9, mtime=0)); print(f.name, len(d))
