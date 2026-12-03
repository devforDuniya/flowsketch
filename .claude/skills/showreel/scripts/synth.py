"""Synthesises a showreel soundtrack. Standard library only.

    python3 synth.py out.wav --duration 20 --bpm 120 --chords "Am F C G" \
        --drums 3 16.5 --cuts 3 7 11 16.5 --clicks 12 12.4

One chord per bar (4 beats). Pad and plucked arpeggio play throughout; kick,
hats and bass only inside the --drums span; after it the tonic chord rings
out. Every cut gets a soft swell and tick, and every click a quiet tuned blip,
all on the same clock as the music.
"""
import argparse
import math
import random
import struct
import wave

SR = 44100
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def parse_chord(name):
    """'Am' -> (root midi in octave 3, triad), 'F#' -> major, 'Bbm' -> minor."""
    root = NOTE[name[0].upper()]
    rest = name[1:]
    if rest[:1] in ('#', 'b'):
        root += 1 if rest[0] == '#' else -1
        rest = rest[1:]
    minor = rest.startswith('m')
    base = 48 + root % 12
    return base, [base, base + (3 if minor else 4), base + 7]


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


class Mix:
    def __init__(self, seconds):
        self.n = int(SR * seconds)
        self.l = [0.0] * self.n
        self.r = [0.0] * self.n

    def add(self, t0, samples, gain=1.0, pan=0.0):
        i0 = int(t0 * SR)
        gl = gain * math.cos((pan + 1) * math.pi / 4)
        gr = gain * math.sin((pan + 1) * math.pi / 4)
        for k, s in enumerate(samples):
            i = i0 + k
            if 0 <= i < self.n:
                self.l[i] += s * gl
                self.r[i] += s * gr

    def write(self, path, fade_out=0.8):
        peak = max(max(map(abs, self.l)), max(map(abs, self.r))) or 1.0
        scale = 0.89 / peak
        out = bytearray()
        for i in range(self.n):
            fade = min(1.0, (self.n - i) / (fade_out * SR))
            for ch in (self.l, self.r):
                out += struct.pack('<h', int(math.tanh(ch[i] * scale * 1.1) * fade * 32767))
        with wave.open(path, 'wb') as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(bytes(out))


def shaped(length, fn):
    n = int(length * SR)
    return [fn(k / SR, k, n) for k in range(n)]


def release(k, n, attack, rel):
    a = min(1.0, k / (attack * SR)) if attack else 1.0
    return a * min(1.0, (n - k) / (rel * SR))


def kick():
    phase, out = 0.0, []
    for k in range(int(0.22 * SR)):
        x = k / SR
        phase += 2 * math.pi * (45 + 75 * math.exp(-x * 28)) / SR
        out.append(math.sin(phase) * math.exp(-x * 14))
    return out


def hat():
    prev, out = 0.0, []
    for k in range(int(0.05 * SR)):
        w = random.uniform(-1, 1)
        out.append((w - prev) * math.exp(-k / SR * 90))
        prev = w
    return out


def bass(midi, length):
    f = hz(midi - 12)
    return shaped(length, lambda x, k, n: (math.sin(2 * math.pi * f * x) + 0.25 * math.sin(4 * math.pi * f * x))
                  * release(k, n, 0.005, 0.12) * math.exp(-x * 2.5))


def pluck(midi):
    f = hz(midi)
    return shaped(0.45, lambda x, k, n: (math.sin(2 * math.pi * f * x)
                                         + 0.3 * math.sin(4 * math.pi * f * x) * math.exp(-x * 10))
                  * math.exp(-x * 7) * release(k, n, 0.003, 0.05))


def pad(notes, length):
    lp, out, n = 0.0, [], int(length * SR)
    for k in range(n):
        x = k / SR
        s = sum(2 * ((hz(m) * (1 + d) * x) % 1.0) - 1 for m in notes for d in (-0.0005, 0.0005))
        lp += 0.035 * (s - lp)
        out.append(lp * release(k, n, 0.6, 0.6) / (len(notes) * 2))
    return out


def tick(midi):
    f = hz(midi)
    return shaped(0.09, lambda x, k, n: math.sin(2 * math.pi * f * x) * math.exp(-x * 45))


def swell(length=0.45):
    lp, out, n = 0.0, [], int(length * SR)
    for k in range(n):
        x = k / n
        lp += (0.02 + 0.25 * x) * (random.uniform(-1, 1) - lp)
        out.append(lp * x * x * (1 - x) * 4)
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('out')
    ap.add_argument('--duration', type=float, default=20.0)
    ap.add_argument('--bpm', type=float, default=120.0)
    ap.add_argument('--chords', default='Am F C G')
    ap.add_argument('--drums', type=float, nargs=2, default=None, metavar=('IN', 'OUT'),
                    help='drums, bass play between these times (default: whole track minus outro)')
    ap.add_argument('--cuts', type=float, nargs='*', default=[])
    ap.add_argument('--clicks', type=float, nargs='*', default=[])
    ap.add_argument('--seed', type=int, default=7)
    a = ap.parse_args()
    random.seed(a.seed)

    beat = 60.0 / a.bpm
    bar = beat * 4
    chords = [parse_chord(c) for c in a.chords.split()]
    tonic_root, tonic = chords[0]
    drums_in, drums_out = a.drums or (0.0, a.duration - 3.5)
    chord_at = lambda t: chords[int(t // bar) % len(chords)]
    mix = Mix(a.duration)

    t = 0.0
    while t < drums_out:
        mix.add(t, pad([m + 12 for m in chord_at(t)[1]], min(bar + 0.25, drums_out - t + 0.2)), 0.32)
        t += bar
    mix.add(drums_out, pad([m + 24 for m in tonic] + [tonic_root + 36], a.duration - drums_out), 0.36)

    b = 0
    while b * beat < a.duration:
        t = b * beat
        root, triad = chord_at(t)
        if drums_in <= t < drums_out:
            mix.add(t, kick(), 0.55)
            mix.add(t + beat / 2, hat(), 0.07, 0.25)
            if b % 2:
                mix.add(t, hat(), 0.035, 0.25)
            mix.add(t, bass(root, beat * 0.84), 0.22)
        if t < drums_out:
            for e in range(2):
                note = triad[(b * 2 + e) % 3] + 24
                mix.add(t + e * beat / 2, pluck(note), 0.10 if t < drums_in else 0.075, -0.3 if e else 0.3)
        b += 1

    # Ending: low tonic, a rising tonic triad, one high answer.
    mix.add(drums_out, bass(tonic_root + 12, min(2.5, a.duration - drums_out)), 0.22)
    for i, m in enumerate(tonic):
        mix.add(drums_out + i * beat / 2, pluck(m + 36), 0.11, (-0.2, 0.0, 0.2)[i])
    mix.add(drums_out + 3 * beat, pluck(tonic[0] + 48), 0.06)

    for cut in a.cuts:
        mix.add(cut - 0.45, swell(), 0.10)
        mix.add(cut, tick(tonic_root + 36), 0.08)
    for c in a.clicks:
        mix.add(c, tick(tonic_root + 43), 0.07, -0.15)

    mix.write(a.out)
    print(f'{a.out}: {a.duration}s at {a.bpm:g} BPM, chords {a.chords}')


if __name__ == '__main__':
    main()
